// Reserveleistung der Wallbox per App (Cloudflare Worker "zuhause", Pfad /wallbox).
//
// Die Wallbox rechnet Ladeleistung = PV - Boiler - Reserve. Die Reserve kommt vom Poti an der Wallbox, oder (neu) aus dem
// Dashboard: Das Dashboard schreibt den Wunsch hierher (POST mit Token), die HausBroker-Bridge auf dem Raspberry Pi holt ihn
// alle paar Sekunden und setzt das MQTT-Topic haus/wallbox/reserve_soll (retained), das die Wallbox liest. So geht es auch von
// unterwegs, ohne dass das Handy den Pi erreichen muss. Aendert sich das Topic auf der Heimseite (Poti-Impuls an der Wallbox,
// Regler auf der Pi-Webseite), meldet die Bridge das zurueck, damit der Worker nie einen veralteten Wunsch behaelt.
//
// Speicher: SQLite-Tabelle "wallbox_reserve" (D1), genau eine Zeile:
//   soll = "poti" (es gilt das Poti der Wallbox, Standard) oder eine ganze Zahl in W (-11000 .. 11000)
//   rev  = Zaehler, steigt bei jeder Aenderung von soll (die Bridge merkt daran, dass es etwas Neues gibt)
//   geaendert / quelle = wann und von wem ("app" = Dashboard, "bridge" = Heimseite)
//   ist_* = was die Wallbox zuletzt gemeldet hat (wirksame Reserve in W, Quelle "poti" | "app", Stellung des Potis), ist_zeit
//
// GET   (oeffentlich, nur lesen)
//       -> { soll: "poti" | <W>, rev, geaendert, quelle, ist: { w, quelle, poti_w, zeit } | null, jetzt }
// POST  Header X-Asche-Token (= ASCHE_TOKEN, das Dashboard-Passwort):   { soll: "poti" | <W> }
//       Header X-Pumpwerk-Token (= PUMPWERK_TOKEN, nur die Bridge):      { soll?: "poti" | <W>, basisRev?: n,
//                                                                         ist?: { w, quelle, poti_w } }
//       basisRev: die Aenderung gilt nur, wenn rev noch so ist (sonst 409 mit dem aktuellen Stand): so ueberschreibt die Bridge
//       nie einen neueren Wunsch aus der App mit einem alten Wert vom Broker.
//       -> der Stand wie bei GET
//
// Vorrang Boiler/Auto (MQTT-Topic haus/prioritaet) laeuft ueber denselben Pfad, damit die Bridge mit einem einzigen Abruf
// auskommt. Eigene Tabelle "haus_vorrang" (eine Zeile): soll = "boiler" (Standard) | "auto", rev, geaendert, quelle,
// ist_boiler / ist_wallbox = womit Boiler und Wallbox zuletzt gerechnet haben ("boiler" | "auto"), ist_zeit.
//   GET   liefert zusaetzlich  vorrang: { soll, rev, geaendert, quelle, ist: { boiler, wallbox, zeit } | null }
//   POST  App:    { vorrang: "boiler" | "auto" }
//         Bridge: { vorrang?: ..., vorrangBasisRev?: n, vorrangIst?: { boiler?: ..., wallbox?: ... } }   (409 wie bei soll)
//
// Ladeziel an der Wallbox (MQTT-Topic haus/wallbox/ladeziel_soll), ebenfalls ueber diesen Pfad. Tabelle "wallbox_ladeziel"
// (eine Zeile): soll = "aus" (Standard) oder ganze Zahl 30..100 (%), rev, geaendert, quelle, ist_ziel / ist_status = womit die
// Wallbox zuletzt gerechnet hat ("aus" | %, "aus" | "offen" | "erreicht" | "kein_wert"), ist_zeit.
// Tabelle "wallbox_ladeziel_verlauf" (zeit, soll): jede Aenderung von soll, fuer die Linie in der Grafik des Dashboards.
//   GET   liefert zusaetzlich  ladeziel: { soll, rev, geaendert, quelle, ist: { ziel, status, zeit } | null,
//                                          verlauf: [{ zeit, soll }] (aelteste zuerst, hoechstens die letzten 100 Aenderungen) }
//   POST  App:    { ladeziel: "aus" | <%> }
//         Bridge: { ladeziel?: ..., ladezielBasisRev?: n, ladezielIst?: { ziel: "aus" | <%>, status: ... } }   (409 wie bei soll)

import { sqlite, env } from "./plattform.ts";

const MAX_W = 11000;   // wie Config::RESERVE_APP_MAX_W an der Wallbox
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Asche-Token, X-Pumpwerk-Token",
};

let schemaBereit: Promise<unknown> | null = null;
function schema() {
  schemaBereit ??= sqlite.batch([
    `CREATE TABLE IF NOT EXISTS wallbox_reserve (
       id INTEGER PRIMARY KEY CHECK (id = 1),
       soll TEXT NOT NULL DEFAULT 'poti',
       rev INTEGER NOT NULL DEFAULT 0,
       geaendert TEXT,
       quelle TEXT,
       ist_w REAL,
       ist_quelle TEXT,
       ist_poti_w REAL,
       ist_zeit TEXT
     )`,
    `INSERT OR IGNORE INTO wallbox_reserve (id) VALUES (1)`,
    `CREATE TABLE IF NOT EXISTS haus_vorrang (
       id INTEGER PRIMARY KEY CHECK (id = 1),
       soll TEXT NOT NULL DEFAULT 'boiler',
       rev INTEGER NOT NULL DEFAULT 0,
       geaendert TEXT,
       quelle TEXT,
       ist_boiler TEXT,
       ist_wallbox TEXT,
       ist_zeit TEXT
     )`,
    `INSERT OR IGNORE INTO haus_vorrang (id) VALUES (1)`,
    `CREATE TABLE IF NOT EXISTS wallbox_ladeziel (
       id INTEGER PRIMARY KEY CHECK (id = 1),
       soll TEXT NOT NULL DEFAULT 'aus',
       rev INTEGER NOT NULL DEFAULT 0,
       geaendert TEXT,
       quelle TEXT,
       ist_ziel TEXT,
       ist_status TEXT,
       ist_zeit TEXT
     )`,
    `INSERT OR IGNORE INTO wallbox_ladeziel (id) VALUES (1)`,
    `CREATE TABLE IF NOT EXISTS wallbox_ladeziel_verlauf (zeit TEXT NOT NULL, soll TEXT NOT NULL)`,
  ]);
  return schemaBereit;
}

type Zeile = {
  soll: string; rev: number; geaendert: string | null; quelle: string | null;
  ist_w: number | null; ist_quelle: string | null; ist_poti_w: number | null; ist_zeit: string | null;
};

async function lesen(): Promise<Zeile> {
  const r = await sqlite.execute("SELECT soll, rev, geaendert, quelle, ist_w, ist_quelle, ist_poti_w, ist_zeit FROM wallbox_reserve WHERE id = 1");
  return r.rows[0] as Zeile;
}

type VorrangZeile = {
  soll: string; rev: number; geaendert: string | null; quelle: string | null;
  ist_boiler: string | null; ist_wallbox: string | null; ist_zeit: string | null;
};

async function vorrangLesen(): Promise<VorrangZeile> {
  const r = await sqlite.execute("SELECT soll, rev, geaendert, quelle, ist_boiler, ist_wallbox, ist_zeit FROM haus_vorrang WHERE id = 1");
  return r.rows[0] as VorrangZeile;
}

// "boiler" | "auto" -> derselbe Text; alles andere null = ungueltig
export function vorrangText(v: unknown): string | null {
  return v === "boiler" || v === "auto" ? v : null;
}

type LadezielZeile = {
  soll: string; rev: number; geaendert: string | null; quelle: string | null;
  ist_ziel: string | null; ist_status: string | null; ist_zeit: string | null;
  verlauf: { zeit: string; soll: string }[];
};
const VERLAUF_MAX = 100;

async function ladezielLesen(): Promise<LadezielZeile> {
  const r = await sqlite.execute("SELECT soll, rev, geaendert, quelle, ist_ziel, ist_status, ist_zeit FROM wallbox_ladeziel WHERE id = 1");
  const v = await sqlite.execute(`SELECT zeit, soll FROM wallbox_ladeziel_verlauf ORDER BY zeit DESC LIMIT ${VERLAUF_MAX}`);
  return { ...(r.rows[0] as LadezielZeile), verlauf: (v.rows as { zeit: string; soll: string }[]).slice().reverse() };
}

const LADEZIEL_MIN = 30, LADEZIEL_MAX = 100;   // wie Config::LADEZIEL_MIN_PROZENT / LADEZIEL_MAX_PROZENT an der Wallbox
const LADEZIEL_STATUS = ["aus", "offen", "erreicht", "kein_wert"];

// "aus" oder ganze Zahl 30..100 -> gespeicherter Text; null = ungueltig
export function ladezielText(v: unknown): string | null {
  if (v === "aus") return "aus";
  if (typeof v === "number" && Number.isInteger(v) && v >= LADEZIEL_MIN && v <= LADEZIEL_MAX) return String(v);
  return null;
}
const ladezielWert = (t: string | null) => (t === null ? null : t === "aus" ? "aus" : Number(t));

function stand(z: Zeile, v: VorrangZeile, l: LadezielZeile) {
  return {
    soll: z.soll === "poti" ? "poti" : Number(z.soll),
    rev: z.rev,
    geaendert: z.geaendert,
    quelle: z.quelle,
    ist: z.ist_zeit === null ? null : { w: z.ist_w, quelle: z.ist_quelle, poti_w: z.ist_poti_w, zeit: z.ist_zeit },
    vorrang: {
      soll: v.soll === "auto" ? "auto" : "boiler",
      rev: v.rev,
      geaendert: v.geaendert,
      quelle: v.quelle,
      ist: v.ist_zeit === null ? null : { boiler: v.ist_boiler, wallbox: v.ist_wallbox, zeit: v.ist_zeit },
    },
    ladeziel: {
      soll: ladezielWert(l.soll),
      rev: l.rev,
      geaendert: l.geaendert,
      quelle: l.quelle,
      ist: l.ist_zeit === null ? null : { ziel: ladezielWert(l.ist_ziel), status: l.ist_status, zeit: l.ist_zeit },
      verlauf: l.verlauf.map((e) => ({ zeit: e.zeit, soll: ladezielWert(e.soll) })),
    },
    jetzt: new Date().toISOString(),
  };
}

// "poti" oder Zahl in W -> gespeicherter Text; null = ungueltig
export function sollText(v: unknown): string | null {
  if (v === "poti") return "poti";
  if (typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= MAX_W) return String(Math.round(v));
  return null;
}

const zahlOderNull = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= 100000 ? v : null);

export default async function (req: Request): Promise<Response> {
  const antwort = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...CORS, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  try {
    await schema();

    if (req.method === "GET") return antwort(200, stand(await lesen(), await vorrangLesen(), await ladezielLesen()));

    if (req.method === "POST") {
      const ascheToken = env("ASCHE_TOKEN"), bridgeToken = env("PUMPWERK_TOKEN");
      const alsApp = !!ascheToken && req.headers.get("X-Asche-Token") === ascheToken;
      const alsBridge = !!bridgeToken && req.headers.get("X-Pumpwerk-Token") === bridgeToken;
      if (!alsApp && !alsBridge) {
        const fehlt = !ascheToken && !bridgeToken;
        return antwort(fehlt ? 503 : 401, { fehler: fehlt ? "Secrets ASCHE_TOKEN/PUMPWERK_TOKEN fehlen im Worker" : "Token falsch" });
      }
      const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
      if (!b || typeof b !== "object") return antwort(400, { fehler: "erwartet ein JSON-Objekt" });

      let z = await lesen();
      let v = await vorrangLesen();
      let l = await ladezielLesen();
      const jetzt = new Date().toISOString();

      // Erst alles pruefen, dann schreiben: eine Anfrage mit einem ungueltigen Teil aendert nichts.
      const vorrangNeu = "vorrang" in b ? vorrangText(b.vorrang) : null;
      if ("vorrang" in b) {
        if (vorrangNeu === null) return antwort(400, { fehler: 'vorrang: "boiler" oder "auto"' });
        if (alsBridge && !alsApp && typeof b.vorrangBasisRev === "number" && b.vorrangBasisRev !== v.rev) {
          return antwort(409, { fehler: "vorrang: rev hat sich geaendert (neuerer Wunsch)", ...stand(z, v, l) });
        }
      }
      let vIst: { boiler: string | null; wallbox: string | null } | null = null;
      if ("vorrangIst" in b) {
        if (!alsBridge) return antwort(401, { fehler: "vorrangIst darf nur die Bridge melden" });
        const i = b.vorrangIst as Record<string, unknown> | null;
        vIst = i && typeof i === "object" ? { boiler: vorrangText(i.boiler), wallbox: vorrangText(i.wallbox) } : null;
        if (!vIst || (vIst.boiler === null && vIst.wallbox === null)) {
          return antwort(400, { fehler: 'vorrangIst: { boiler?: "boiler" | "auto", wallbox?: "boiler" | "auto" }' });
        }
      }

      const ladezielNeu = "ladeziel" in b ? ladezielText(b.ladeziel) : null;
      if ("ladeziel" in b) {
        if (ladezielNeu === null) return antwort(400, { fehler: `ladeziel: "aus" oder eine ganze Zahl von ${LADEZIEL_MIN} bis ${LADEZIEL_MAX} (%)` });
        if (alsBridge && !alsApp && typeof b.ladezielBasisRev === "number" && b.ladezielBasisRev !== l.rev) {
          return antwort(409, { fehler: "ladeziel: rev hat sich geaendert (neuerer Wunsch)", ...stand(z, v, l) });
        }
      }
      let lIst: { ziel: string; status: string } | null = null;
      if ("ladezielIst" in b) {
        if (!alsBridge) return antwort(401, { fehler: "ladezielIst darf nur die Bridge melden" });
        const i = b.ladezielIst as Record<string, unknown> | null;
        const ziel = i && typeof i === "object" ? ladezielText(i.ziel) : null;
        const st = i && typeof i === "object" && typeof i.status === "string" && LADEZIEL_STATUS.includes(i.status) ? i.status : null;
        if (ziel === null || st === null) {
          return antwort(400, { fehler: 'ladezielIst: { ziel: "aus" | Zahl, status: "aus" | "offen" | "erreicht" | "kein_wert" }' });
        }
        lIst = { ziel, status: st };
      }

      if ("soll" in b) {
        const neu = sollText(b.soll);
        if (neu === null) return antwort(400, { fehler: `soll: "poti" oder eine Zahl von -${MAX_W} bis ${MAX_W} (W)` });
        if (alsBridge && !alsApp && typeof b.basisRev === "number" && b.basisRev !== z.rev) {
          return antwort(409, { fehler: "rev hat sich geaendert (neuerer Wunsch)", ...stand(z, v, l) });
        }
        if (neu !== z.soll) {
          await sqlite.execute({
            sql: "UPDATE wallbox_reserve SET soll = ?, rev = rev + 1, geaendert = ?, quelle = ? WHERE id = 1",
            args: [neu, jetzt, alsApp ? "app" : "bridge"],
          });
          z = await lesen();
        }
      }

      if ("ist" in b) {
        if (!alsBridge) return antwort(401, { fehler: "ist darf nur die Bridge melden" });
        const i = b.ist as Record<string, unknown> | null;
        const w = zahlOderNull(i?.w);
        const q = i?.quelle === "app" || i?.quelle === "poti" ? i.quelle : null;
        if (!i || w === null || q === null) return antwort(400, { fehler: 'ist: { w: Zahl, quelle: "poti" | "app", poti_w?: Zahl }' });
        await sqlite.execute({
          sql: "UPDATE wallbox_reserve SET ist_w = ?, ist_quelle = ?, ist_poti_w = ?, ist_zeit = ? WHERE id = 1",
          args: [w, q, zahlOderNull(i.poti_w), jetzt],
        });
        z = await lesen();
      }

      if (vorrangNeu !== null && vorrangNeu !== v.soll) {
        await sqlite.execute({
          sql: "UPDATE haus_vorrang SET soll = ?, rev = rev + 1, geaendert = ?, quelle = ? WHERE id = 1",
          args: [vorrangNeu, jetzt, alsApp ? "app" : "bridge"],
        });
        v = await vorrangLesen();
      }
      if (vIst) {
        // nur gemeldete Geraete ueberschreiben (COALESCE): die Bridge kennt nach einem Neustart evtl. erst eines
        await sqlite.execute({
          sql: "UPDATE haus_vorrang SET ist_boiler = COALESCE(?, ist_boiler), ist_wallbox = COALESCE(?, ist_wallbox), ist_zeit = ? WHERE id = 1",
          args: [vIst.boiler, vIst.wallbox, jetzt],
        });
        v = await vorrangLesen();
      }

      if (ladezielNeu !== null && ladezielNeu !== l.soll) {
        await sqlite.execute({
          sql: "UPDATE wallbox_ladeziel SET soll = ?, rev = rev + 1, geaendert = ?, quelle = ? WHERE id = 1",
          args: [ladezielNeu, jetzt, alsApp ? "app" : "bridge"],
        });
        await sqlite.execute({ sql: "INSERT INTO wallbox_ladeziel_verlauf (zeit, soll) VALUES (?, ?)", args: [jetzt, ladezielNeu] });
        // alte Eintraege wegraeumen (die Grafik zeigt hoechstens einige Wochen)
        await sqlite.execute(`DELETE FROM wallbox_ladeziel_verlauf WHERE zeit NOT IN (SELECT zeit FROM wallbox_ladeziel_verlauf ORDER BY zeit DESC LIMIT ${VERLAUF_MAX})`);
        l = await ladezielLesen();
      }
      if (lIst) {
        await sqlite.execute({
          sql: "UPDATE wallbox_ladeziel SET ist_ziel = ?, ist_status = ?, ist_zeit = ? WHERE id = 1",
          args: [lIst.ziel, lIst.status, jetzt],
        });
        l = await ladezielLesen();
      }

      return antwort(200, stand(z, v, l));
    }

    return antwort(405, { fehler: "Methode nicht erlaubt" });
  } catch (e) {
    console.error(e);
    return antwort(502, { fehler: String(e) });
  }
}
