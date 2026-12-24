// Von Hand eingetragene Werte der Holzschnitzelheizung (Cloudflare Worker "zuhause", Pfad /heizung; bis 12/2026 Val Town,
// Datei heizung.ts, frueher asche.ts): Asche-Leerungen sowie Auffuellen des Schnitzel-Bunkers und Lager.
// Einrichtung: README, Abschnitte "Asche-Prognose (Cloudflare)" und "Schnitzel-Prognose (Cloudflare)".
//
// Das Dashboard schaetzt aus der Brennzeit, wann die Aschebox voll ist. Dazu muss es wissen, wann sie
// zuletzt geleert wurde und wie voll sie dabei war (man leert nicht immer bei 100 %) - das traegt man
// mit dem Knopf "Asche geleert" ein, hier wird es gespeichert.
//
// Speicher: Blob "asche_leerungen" = { leerungen: ["2026-10-17T10:00:00.000Z", ...],   (UTC, aufsteigend)
//                                       anteile:   { "2026-10-17T10:00:00.000Z": 90 } }   (Fuellstand beim Leeren in %)
// GET                           -> { leerungen: [...], anteile: {...}, geloescht: [{ zeit, pct, am }] }   (oeffentlich, nur Lesen)
//                                  geloescht = die zuletzt geloeschten Leerungen (zum Wiederherstellen: POST mit zeit und pct)
//                                  papierkorb = zuletzt geloeschte Auffuellungen, Lager-Eintraege und Reinigungen (siehe unten)
// POST   { zeit?: ISO, pct?: n } -> Leerung eintragen (Standard: jetzt, 100 %); pct 10-100        } Header X-Asche-Token
// DELETE { zeit: ISO }          -> diese Leerung entfernen (Rueckgaengig)                          } = Umgebungsvariable ASCHE_TOKEN
// Fehlt ein Anteil (alte Eintraege), gilt 100 %.
//
// Schnitzel (gleicher Token, eigener Blob "schnitzel_daten"; die Asche bleibt davon unberuehrt):
//   { auffuellungen: [ISO, ...], rest: { ISO: Rest im 20-m3-Bunker vor dem Auffuellen in %, danach voll },
//     lager: [ISO, ...], bestand: { ISO: Bestand im 80-m3-Lager nach dem Fuellen in m3 } }
// GET liefert sie unter "schnitzel" mit (fehlt das Feld, laeuft noch die alte asche.ts ohne Schnitzel).
//
// Prognose der Aschebox (schreibt der Waechter, Blob "asche_prognose"): GET liefert sie unter "prognose" mit, fuer den HausBroker
//   { erstellt: ISO, prozent: 0-999, tageBisVoll: 0-999 (0 = jetzt/heute, 999 = ueber 120 Tage), quelle: "n Leerungen" }
// Ausserhalb der Heizsaison oder ohne Leerung in dieser Saison ist "prognose" null.
// Sofort-Anzeige: Wird eine Leerung eingetragen (POST, Zeit juenger als 1 h), setzt heizung.ts die Prognose gleich auf
//   { prozent: 0, tageBisVoll: 999, quelle: "leerung" }, damit die Steuerung nicht bis zum naechsten Waechter-Lauf
//   (30 min) noch "Aschebox voll" zeigt. Rueckgaengig (DELETE) entfernt diesen Sofortwert wieder; der Waechter rechnet neu.
// POST   { art: "schnitzel", zeit?: ISO, rest: 0-90 }   -> Auffuellen des Bunkers eintragen
// POST   { art: "lager",     zeit?: ISO, m3: 1-200 }    -> Lager gefuellt (Bestand danach)
// DELETE { art: "schnitzel" | "lager", zeit: ISO }      -> diesen Eintrag entfernen
//
// Kessel-Reinigung (gleicher Token, Blob "kessel_reinigungen" = { reinigungen: [ISO, ...] }, aufsteigend):
//   GET liefert sie unter "reinigungen" mit (fehlt das Feld, laeuft noch eine aeltere heizung.ts - das Dashboard schickt dann
//   nichts, damit eine Reinigung nicht als Asche-Leerung gespeichert wird).
// POST   { art: "reinigung", zeit?: ISO }  -> Reinigung eintragen (Standard: jetzt)
// DELETE { art: "reinigung", zeit: ISO }   -> diese Reinigung entfernen
//
// Abgasfuehler gereinigt (gleicher Token, Blob "fuehler_reinigungen" = { reinigungen: [ISO, ...] }, aufsteigend): GET liefert sie
//   unter "fuehlerReinigungen"; das Dashboard zieht damit den Messsprung des sauberen Fuehlers in der Reinigungsanzeige ab.
// POST   { art: "fuehler", zeit?: ISO }  -> Fuehler-Reinigung eintragen (Standard: jetzt)
// DELETE { art: "fuehler", zeit: ISO }   -> diese Fuehler-Reinigung entfernen

import { blob, env } from "./plattform.ts";

const KEY = "asche_leerungen";
const KEY_SCHNITZEL = "schnitzel_daten";
const KEY_PROGNOSE = "asche_prognose";
const KEY_REINIGUNG = "kessel_reinigungen";
const KEY_FUEHLER = "fuehler_reinigungen";
const SOFORT_MAX_ALTER_MS = 3600_000;  // nur frische Leerungen setzen die Prognose sofort auf 0 %
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Asche-Token",
};

// geloescht: die zuletzt geloeschten Leerungen (hoechstens GELOESCHT_MAX), damit ein Fehlgriff mit einem Klick zurueckgeholt
// werden kann: { zeit, pct = Fuellstand beim Leeren, am = wann geloescht }. Wird die Leerung wieder eingetragen, faellt sie hier weg.
type Geloescht = { zeit: string; pct: number; am: string };
type Daten = { leerungen: string[]; anteile: Record<string, number>; geloescht: Geloescht[] };
const GELOESCHT_MAX = 10;

type Schnitzel = { auffuellungen: string[]; rest: Record<string, number>; lager: string[]; bestand: Record<string, number> };

async function lesenSchnitzel(): Promise<Schnitzel> {
  const d = (await blob.getJSON(KEY_SCHNITZEL).catch(() => null)) as Partial<Schnitzel> | null;
  const liste = (x: unknown) => (Array.isArray(x) ? (x as string[]) : []);
  const obj = (x: unknown) => (x && typeof x === "object" ? (x as Record<string, number>) : {});
  return { auffuellungen: liste(d?.auffuellungen), rest: obj(d?.rest), lager: liste(d?.lager), bestand: obj(d?.bestand) };
}

// Papierkorb fuer Bunker-Auffuellungen, Lager-Eintraege und Reinigungen (Asche-Leerungen: Feld "geloescht" oben):
// Blob "heizung_papierkorb" = [{ art: "schnitzel" | "lager" | "reinigung" | "fuehler", zeit, wert?, am }], hoechstens PAPIERKORB_MAX.
// wert = Rest vorher in % (schnitzel) bzw. Bestand in m3 (lager). Wird der Eintrag wieder eingetragen, faellt er hier weg.
const KEY_PAPIERKORB = "heizung_papierkorb", PAPIERKORB_MAX = 30;
type Abfall = { art: string; zeit: string; wert?: number; am: string };

async function lesenPapierkorb(): Promise<Abfall[]> {
  const d = (await blob.getJSON(KEY_PAPIERKORB).catch(() => null)) as unknown;
  return Array.isArray(d) ? (d as Abfall[]).filter((x) => x && typeof x.art === "string" && typeof x.zeit === "string" && typeof x.am === "string") : [];
}

// rein = true: Eintrag wurde geloescht (merken); false: wieder eingetragen (vergessen). Schreibt nur, wenn sich etwas aendert.
async function papierkorb(rein: boolean, art: string, zeit: string, wert?: number): Promise<void> {
  const alt = await lesenPapierkorb();
  let neu = alt.filter((x) => !(x.art === art && x.zeit === zeit));
  if (rein) neu.push({ art, zeit, ...(wert === undefined ? {} : { wert }), am: new Date().toISOString() });
  else if (neu.length === alt.length) return;
  neu = neu.slice(-PAPIERKORB_MAX);
  await blob.setJSON(KEY_PAPIERKORB, neu);
}

async function lesenReinigungen(key = KEY_REINIGUNG): Promise<string[]> {
  const d = (await blob.getJSON(key).catch(() => null)) as { reinigungen?: unknown } | null;
  return Array.isArray(d?.reinigungen) ? (d!.reinigungen as string[]) : [];
}

async function lesen(): Promise<Daten> {
  const d = (await blob.getJSON(KEY).catch(() => null)) as Partial<Daten> | null;
  return {
    leerungen: Array.isArray(d?.leerungen) ? (d!.leerungen as string[]) : [],
    anteile: d?.anteile && typeof d.anteile === "object" ? (d.anteile as Record<string, number>) : {},
    geloescht: Array.isArray(d?.geloescht)
      ? (d!.geloescht as Geloescht[]).filter((g) => g && typeof g.zeit === "string" && typeof g.am === "string" && isFinite(Number(g.pct)))
      : [],
  };
}

export default async function (req: Request): Promise<Response> {
  const antwort = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" } });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  try {
    if (req.method === "GET") {
      const prognose = (await blob.getJSON(KEY_PROGNOSE).catch(() => null)) ?? null;
      return antwort(200, { ...(await lesen()), schnitzel: await lesenSchnitzel(), prognose, reinigungen: await lesenReinigungen(),
        fuehlerReinigungen: await lesenReinigungen(KEY_FUEHLER), papierkorb: await lesenPapierkorb() });
    }
    if (req.method !== "POST" && req.method !== "DELETE") return antwort(405, { fehler: "Methode nicht erlaubt" });
    const token = env("ASCHE_TOKEN");
    if (!token) return antwort(500, { fehler: "Secret ASCHE_TOKEN fehlt im Worker" });
    if (req.headers.get("X-Asche-Token") !== token) return antwort(401, { fehler: "Token falsch" });
    const body = (await req.json().catch(() => ({}))) as { art?: unknown; zeit?: unknown; pct?: unknown; rest?: unknown; m3?: unknown };
    const ms = typeof body.zeit === "string" ? Date.parse(body.zeit) : Date.now();
    if (isNaN(ms) || ms > Date.now() + 60_000) return antwort(400, { fehler: "zeit ungültig (ISO-Zeit, nicht in der Zukunft)" });
    const zeit = new Date(ms).toISOString();
    if (body.art === "reinigung" || body.art === "fuehler") {
      const key = body.art === "fuehler" ? KEY_FUEHLER : KEY_REINIGUNG;
      let r = await lesenReinigungen(key);
      const war = r.includes(zeit);
      if (req.method === "POST") { if (!war) r.push(zeit); } else r = r.filter((z) => z !== zeit);
      r.sort();
      await blob.setJSON(key, { reinigungen: r });
      if (req.method === "POST") await papierkorb(false, body.art, zeit); else if (war) await papierkorb(true, body.art, zeit);
      console.log(`${req.method} ${body.art} ${zeit} -> ${r.length} Eintraege`);
      return antwort(200, { ...(await lesen()), schnitzel: await lesenSchnitzel(),
        reinigungen: await lesenReinigungen(), fuehlerReinigungen: await lesenReinigungen(KEY_FUEHLER) });
    }
    if (body.art === "schnitzel" || body.art === "lager") {
      const s = await lesenSchnitzel(), bunker = body.art === "schnitzel";
      const liste = bunker ? s.auffuellungen : s.lager, werte = bunker ? s.rest : s.bestand;
      let war = false, geloeschterWert: number | undefined;
      if (req.method === "POST") {
        const v = Number(bunker ? body.rest : body.m3);
        if (bunker && (!isFinite(v) || v < 0 || v > 90)) return antwort(400, { fehler: "rest ungültig (0 bis 90 %)" });
        if (!bunker && (!isFinite(v) || v < 1 || v > 200)) return antwort(400, { fehler: "m3 ungültig (1 bis 200)" });
        if (!liste.includes(zeit)) liste.push(zeit);
        werte[zeit] = Math.round(v * 10) / 10;
      } else {
        const i = liste.indexOf(zeit);
        if (i >= 0) { liste.splice(i, 1); geloeschterWert = werte[zeit] ?? (bunker ? 0 : undefined); war = true; }
        delete werte[zeit];
      }
      liste.sort();
      await blob.setJSON(KEY_SCHNITZEL, s);
      if (req.method === "POST") await papierkorb(false, body.art, zeit); else if (war) await papierkorb(true, body.art, zeit, geloeschterWert);
      console.log(`${req.method} ${body.art} ${zeit}${req.method === "POST" ? " " + werte[zeit] + (bunker ? " % Rest" : " m3") : ""}`);
      return antwort(200, { ...(await lesen()), schnitzel: s });
    }
    const d = await lesen();
    if (req.method === "POST") {
      const pct = body.pct === undefined ? 100 : Number(body.pct);
      if (!isFinite(pct) || pct < 10 || pct > 100) return antwort(400, { fehler: "pct ungültig (10 bis 100)" });
      if (!d.leerungen.includes(zeit)) d.leerungen.push(zeit);
      d.anteile[zeit] = Math.round(pct);
      d.geloescht = d.geloescht.filter((g) => g.zeit !== zeit);   // wieder eingetragen: nicht mehr "geloescht"
    } else {
      if (d.leerungen.includes(zeit)) {
        d.geloescht = d.geloescht.filter((g) => g.zeit !== zeit);
        d.geloescht.push({ zeit, pct: d.anteile[zeit] ?? 100, am: new Date().toISOString() });
        d.geloescht = d.geloescht.slice(-GELOESCHT_MAX);
      }
      d.leerungen = d.leerungen.filter((z) => z !== zeit);
      delete d.anteile[zeit];
    }
    d.leerungen.sort();
    await blob.setJSON(KEY, d);
    if (req.method === "POST" && Date.now() - ms < SOFORT_MAX_ALTER_MS) {
      // frisch geleert = 0 %, bis der Waechter neu rechnet
      await blob.setJSON(KEY_PROGNOSE, { erstellt: new Date().toISOString(), prozent: 0, tageBisVoll: 999, quelle: "leerung" });
    } else if (req.method === "DELETE") {
      // Rueckgaengig: ein Sofortwert "leerung" stimmt nicht mehr -> weg, der Waechter rechnet beim naechsten Lauf neu
      const p = (await blob.getJSON(KEY_PROGNOSE).catch(() => null)) as { quelle?: string } | null;
      if (p?.quelle === "leerung") await blob.delete(KEY_PROGNOSE).catch(() => {});
    }
    console.log(`${req.method} ${zeit}${req.method === "POST" ? " " + d.anteile[zeit] + " %" : ""} -> ${d.leerungen.length} Leerungen`);
    return antwort(200, { ...d, schnitzel: await lesenSchnitzel() });
  } catch (e) {
    console.error(e);
    return antwort(502, { fehler: String(e) });
  }
}
