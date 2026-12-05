// Einmalige Uebernahme der Daten von Val Town (Val Town ist ab 10.12.2026 schreibgeschuetzt, die Leseadressen laufen weiter).
// POST /import  mit Header X-Asche-Token (= ASCHE_TOKEN des Workers, derselbe Wert wie in Val Town)
// Arbeitet in Schritten (ein Worker darf je Aufruf nur begrenzt viele Abrufe machen) und merkt sich den Stand in KV
// ("import_stand"). So lange wiederholen, bis die Antwort "fertig": true meldet - z. B. auf dem Pi:
//   read -s T; until curl -fsS -X POST -H "X-Asche-Token: $T" https://<worker>/import | tee /dev/stderr | grep -q '"fertig":true'; do sleep 1; done
// ?neu=1 beginnt von vorn. Doppelt Uebernommenes schadet nicht (gleiche Schluessel, Pumpwerk mit UNIQUE).
//   Schritt 1: heizung.ts  -> KV asche_leerungen, schnitzel_daten, kessel_reinigungen, asche_prognose
//   Schritt 2: geraete.ts  -> KV geraete (Liste nur mit Token)
//   Schritt 3: prognose.ts -> KV pv_prognose_<datum> (alle gespeicherten Tage, je Aufruf hoechstens PROGNOSE_JE_AUFRUF)
//   Schritt 4: pumpwerk.ts -> D1 pumpwerk_ereignis (alle Ereignisse, je Aufruf hoechstens 5000)

import { blob, sqlite, env } from "./plattform.ts";
import pumpwerk from "./pumpwerk.ts";

export const VALTOWN = {
  heizung: "https://steffgrosjean--6a065972ca1011f18c2a1607ee4eb77e.web.val.run",
  geraete: "https://steffgrosjean--ae5b8286cb0111f1b6391607ee4eb77e.web.val.run",
  prognose: "https://steffgrosjean--23dbba40c0d911f1a70c1607ee4eb77e.web.val.run/",
  pumpwerk: "https://steffgrosjean--b64bf86edc6c11f186431607ee4eb77e.web.val.run",
};
const PROGNOSE_JE_AUFRUF = 30;
const KEY = "import_stand";
type Stand = { schritt: number; tage?: string[]; i?: number; seit?: number; bericht: string[] };

async function hole(url: string, kopf: Record<string, string> = {}): Promise<any> {
  const r = await fetch(url, { headers: kopf });
  if (!r.ok) throw new Error(`${url.split("?")[0]}: HTTP ${r.status}`);
  return r.json();
}

export async function importieren(req: Request): Promise<Response> {
  const antwort = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
  if (req.method !== "POST") return antwort(405, { fehler: "POST mit Header X-Asche-Token" });
  const token = env("ASCHE_TOKEN");
  if (!token || req.headers.get("X-Asche-Token") !== token) return antwort(401, { fehler: "Token falsch" });
  const neu = new URL(req.url).searchParams.get("neu") === "1";
  // Zum Testen andere Quellen (z. B. lokaler Nachbau): Body { quellen: { heizung, geraete, prognose, pumpwerk } }
  const body = (await req.json().catch(() => null)) as { quellen?: Partial<typeof VALTOWN> } | null;
  const Q = { ...VALTOWN, ...(body?.quellen ?? {}) };
  let s: Stand = (!neu && (await blob.getJSON(KEY))) || { schritt: 1, bericht: [] };
  try {
    if (s.schritt === 1) {
      const d = await hole(Q.heizung);
      await blob.setJSON("asche_leerungen", { leerungen: d.leerungen ?? [], anteile: d.anteile ?? {} });
      if (d.schnitzel) await blob.setJSON("schnitzel_daten", d.schnitzel);
      if (Array.isArray(d.reinigungen)) await blob.setJSON("kessel_reinigungen", { reinigungen: d.reinigungen });
      if (d.prognose) await blob.setJSON("asche_prognose", d.prognose);
      s.bericht.push(`Heizung: ${(d.leerungen ?? []).length} Leerungen, ${(d.schnitzel?.auffuellungen ?? []).length} Auffuellungen, ` +
        `${(d.schnitzel?.lager ?? []).length} Lager-Eintraege, ${Array.isArray(d.reinigungen) ? d.reinigungen.length : "keine"} Reinigungen`);
      s.schritt = 2;
    } else if (s.schritt === 2) {
      const d = await hole(Q.geraete, { "X-Asche-Token": token });
      const devices: Record<string, unknown> = {};
      for (const g of (d.geraete ?? []) as { id: string }[]) devices[g.id] = g;
      await blob.setJSON("geraete", { devices });
      s.bericht.push(`Geraete: ${Object.keys(devices).length}`);
      s.schritt = 3;
    } else if (s.schritt === 3) {
      if (!s.tage) { s.tage = ((await hole(Q.prognose + "?liste=366")).tage ?? []).map((t: { datum: string }) => t.datum); s.i = 0; }
      const bis = Math.min(s.tage.length, (s.i ?? 0) + PROGNOSE_JE_AUFRUF);
      for (let i = s.i ?? 0; i < bis; i++) {
        const p = await hole(Q.prognose + "?datum=" + s.tage[i]);
        await blob.setJSON(`pv_prognose_${p.datum}`, p, { kwh: p.tagesKwh, erstellt: p.erstellt });
      }
      s.i = bis;
      if (bis >= s.tage.length) { s.bericht.push(`Prognosen: ${s.tage.length} Tage`); s.schritt = 4; s.seit = 0; delete s.tage; }
    } else if (s.schritt === 4) {
      await pumpwerk(new Request("https://intern/pumpwerk"));   // legt die Tabelle an, falls noch nicht geschehen
      const d = await hole(`${Q.pumpwerk}?seit=${s.seit ?? 0}&bis=${Math.floor(Date.now() / 1000) + 86400}&limit=5000`);
      const ev = (d.ereignisse ?? []) as { t: number; typ: string; dauer_s: number | null; t_geschaetzt: boolean }[];
      let neuZ = 0;
      for (let k = 0; k < ev.length; k += 500) {
        const rs = await sqlite.batch(ev.slice(k, k + 500).map((e) => ({
          sql: "INSERT OR IGNORE INTO pumpwerk_ereignis (t, typ, dauer_ms, t_geschaetzt, empfangen) VALUES (?, ?, ?, ?, ?)",
          args: [e.t, e.typ, e.dauer_s === null ? -1 : Math.round(e.dauer_s * 1000), e.t_geschaetzt ? 1 : 0, e.t],
        })));
        neuZ += rs.reduce((a, r) => a + r.rowsAffected, 0);
      }
      s.bericht.push(`Pumpwerk: ${ev.length} Ereignisse ab ${new Date((s.seit ?? 0) * 1000).toISOString().slice(0, 16)}, davon ${neuZ} neu`);
      // volle Seite: ab der letzten Sekunde weiter (gleiche Sekunde kann doppelt kommen, UNIQUE verhindert Doppelte)
      if (ev.length >= 5000) s.seit = ev[ev.length - 1].t; else s.schritt = 5;
    }
  } catch (e) {
    await blob.setJSON(KEY, s);
    return antwort(502, { fertig: false, fehler: String(e), schritt: s.schritt, bericht: s.bericht });
  }
  await blob.setJSON(KEY, s);
  return antwort(200, { fertig: s.schritt >= 5, schritt: s.schritt, bericht: s.bericht });
}
