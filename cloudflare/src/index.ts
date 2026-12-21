// Cloudflare Worker "zuhause": Nachfolger der Val-Town-Dateien (Val Town ist ab 10.12.2026 schreibgeschuetzt).
// Ein Worker, je Aufgabe ein Pfad - die Schnittstellen sind dieselben wie bei Val Town, Dashboard und Bridge
// brauchen nur die neue Adresse:
//   /heizung   Asche-Leerungen, Schnitzel-Bunker/Lager, Kessel-Reinigungen, Asche-Prognose   (heizung.ts, KV)
//   /pumpwerk  Pumpwerk-Ereignisse der HausBroker-Bridge                                    (pumpwerk.ts, D1)
//   /geraete   Geraete-Zaehler des Dashboards                                                (geraete.ts, KV)
//   /wallbox   Reserveleistung der Wallbox per App (Dashboard <-> Bridge <-> MQTT)            (wallbox.ts, D1)
//   /prognose  PV-Morgenprognose                                                             (prognose.ts, KV)
//   /import    einmalige Uebernahme der Daten von Val Town                                    (import.ts)
//   /waechter  Probelauf und Mail-Test des Waechters (nur mit Token)                           (waechter_http.ts)
// Zeitplan (wrangler.toml [triggers]): 04-08 UTC stuendlich die Morgenprognose (morgens.ts);
// alle 30 min der Waechter (waechter.ts), nur solange die Variable WAECHTER_AN = "1" ist.
// Einrichtung: README, Abschnitt "Cloudflare Worker".

import { init, type Env } from "./plattform.ts";
import heizung from "./heizung.ts";
import pumpwerk from "./pumpwerk.ts";
import geraete from "./geraete.ts";
import wallbox from "./wallbox.ts";
import prognose from "./prognose.ts";
import morgens from "./morgens.ts";
import { importieren } from "./import.ts";
import { waechterHttp } from "./waechter_http.ts";
import { waechter } from "./waechter.ts";

const PFADE: Record<string, (req: Request) => Promise<Response>> = {
  "/heizung": heizung, "/pumpwerk": pumpwerk, "/geraete": geraete, "/wallbox": wallbox, "/prognose": prognose, "/import": importieren,
  "/waechter": waechterHttp,
};

const CRON_WAECHTER = "*/30 * * * *";

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    init(env);
    const pfad = new URL(req.url).pathname.replace(/\/+$/, "") || "/";
    const h = PFADE[pfad];
    if (h) return h(req);
    return new Response(JSON.stringify({ dienst: "zuhause", pfade: Object.keys(PFADE) }), {
      status: pfad === "/" ? 200 : 404,
      headers: { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json; charset=utf-8" },
    });
  },
  async scheduled(ev: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    init(env);
    if (ev.cron === CRON_WAECHTER) {
      if (env.WAECHTER_AN !== "1") { console.log("Waechter: noch nicht eingeschaltet (WAECHTER_AN != 1)"); return; }
      ctx.waitUntil(waechter(false).then(() => undefined).catch((e) => { console.error("Waechter fehlgeschlagen:", e); }));
      return;
    }
    ctx.waitUntil(morgens(null));
  },
};
