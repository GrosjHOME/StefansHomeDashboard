// Cloudflare Worker "zuhause": Nachfolger der Val-Town-Dateien (Val Town ist ab 10.12.2026 schreibgeschuetzt).
// Ein Worker, je Aufgabe ein Pfad - die Schnittstellen sind dieselben wie bei Val Town, Dashboard und Bridge
// brauchen nur die neue Adresse:
//   /heizung   Asche-Leerungen, Schnitzel-Bunker/Lager, Kessel-Reinigungen, Asche-Prognose   (heizung.ts, KV)
//   /pumpwerk  Pumpwerk-Ereignisse der HausBroker-Bridge                                    (pumpwerk.ts, D1)
//   /geraete   Geraete-Zaehler des Dashboards                                                (geraete.ts, KV)
//   /prognose  PV-Morgenprognose                                                             (prognose.ts, KV)
//   /import    einmalige Uebernahme der Daten von Val Town                                    (import.ts)
// Zeitplan (wrangler.toml [triggers]): 04-08 UTC stuendlich die Morgenprognose (morgens.ts).
// Einrichtung: README, Abschnitt "Cloudflare Worker".

import { init, type Env } from "./plattform.ts";
import heizung from "./heizung.ts";
import pumpwerk from "./pumpwerk.ts";
import geraete from "./geraete.ts";
import prognose from "./prognose.ts";
import morgens from "./morgens.ts";
import { importieren } from "./import.ts";

const PFADE: Record<string, (req: Request) => Promise<Response>> = {
  "/heizung": heizung, "/pumpwerk": pumpwerk, "/geraete": geraete, "/prognose": prognose, "/import": importieren,
};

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
  async scheduled(_ev: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    init(env);
    ctx.waitUntil(morgens(null));
  },
};
