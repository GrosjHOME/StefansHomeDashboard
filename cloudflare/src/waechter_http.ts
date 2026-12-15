// Probelauf und Mail-Test des Waechters (nur mit Token X-Asche-Token = ASCHE_TOKEN):
//   POST /waechter            Probelauf: rechnet alles, liefert das Ergebnis als JSON, sendet KEINE Mail und aendert den Stoerungsstatus nicht
//                             (Tages-Caches und Asche-Prognose schreibt er wie jeder Lauf)
//   POST /waechter?mailtest=1 schickt eine Test-Mail (prueft RESEND_API_KEY und WAECHTER_MAIL_AN)
// Der echte Lauf kommt nur vom Cron (index.ts), und nur wenn WAECHTER_AN = "1" gesetzt ist.

import { env } from "./plattform.ts";
import { waechter, sendeMail } from "./waechter.ts";

export async function waechterHttp(req: Request): Promise<Response> {
  const antwort = (status: number, body: unknown) =>
    new Response(JSON.stringify(body, null, 1), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
  if (req.method !== "POST") return antwort(405, { fehler: "POST mit Header X-Asche-Token" });
  const token = env("ASCHE_TOKEN");
  if (!token || req.headers.get("X-Asche-Token") !== token) return antwort(401, { fehler: "Token falsch" });
  try {
    if (new URL(req.url).searchParams.get("mailtest") === "1") {
      await sendeMail("✅ Zuhause: Testmail vom Wächter (Cloudflare)", "Wenn du das liest, funktioniert der Mail-Versand des Wächters.\n\n– Zuhause-Wächter (Cloudflare)");
      return antwort(200, { gesendet: true });
    }
    return antwort(200, await waechter(true));
  } catch (e) {
    return antwort(500, { fehler: String(e) });
  }
}
