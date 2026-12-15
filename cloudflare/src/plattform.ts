// Plattform-Schicht fuer den Cloudflare Worker: stellt die Bausteine bereit, die der Code von Val Town benutzte
// (std/blob, std/sqlite, Deno.env), damit die Dateien fast unveraendert weiterlaufen.
//   blob   -> Workers KV (Binding KV): getJSON / setJSON / delete / list(prefix)
//   sqlite -> D1 (Binding DB): execute({ sql, args }) / batch([...])
//   env()  -> Variablen und Secrets des Workers (wrangler.toml [vars], `wrangler secret put`)
// init(env) wird am Anfang jedes Aufrufs (fetch, scheduled) gesetzt.

export interface Env {
  KV: KVNamespace;
  DB: D1Database;
  ASCHE_TOKEN?: string;      // Schreiben Asche/Bunker/Lager/Reinigung, Geraeteliste
  PUMPWERK_TOKEN?: string;   // POST der HausBroker-Bridge
  PUMPWERK_READ_KEY?: string;   // Lese-Key des privaten Pumpwerk-Kanals 3484334 (Waechter)
  RESEND_API_KEY?: string;      // E-Mail-Versand des Waechters (resend.com)
  WAECHTER_MAIL_AN?: string;    // Empfaenger der Waechter-Mails
  [name: string]: unknown;
}

let E: Env | null = null;
export function init(env: Env) { E = env; }
function bindung(): Env { if (!E) throw new Error("plattform.init(env) fehlt"); return E; }

// Variable oder Secret lesen (wie Deno.env.get)
export function env(name: string): string | undefined {
  const v = bindung()[name];
  return typeof v === "string" ? v : undefined;
}

export const blob = {
  async getJSON(key: string): Promise<any> {
    return await bindung().KV.get(key, "json");
  },
  // meta: kleine Zusatzangaben, die list() ohne Lesen des Werts liefert (z. B. kWh einer Prognose)
  async setJSON(key: string, value: unknown, meta?: Record<string, unknown>): Promise<void> {
    await bindung().KV.put(key, JSON.stringify(value), meta ? { metadata: meta } : undefined);
  },
  async delete(key: string): Promise<void> {
    await bindung().KV.delete(key);
  },
  async list(prefix: string): Promise<{ key: string; metadata?: any }[]> {
    const out: { key: string; metadata?: any }[] = [];
    let cursor: string | undefined;
    do {
      const r: any = await bindung().KV.list({ prefix, cursor });
      for (const k of r.keys) out.push({ key: k.name, metadata: k.metadata });
      cursor = r.list_complete ? undefined : r.cursor;
    } while (cursor);
    return out;
  },
};

type Anweisung = string | { sql: string; args?: unknown[] };
const vorbereiten = (db: D1Database, a: Anweisung) =>
  typeof a === "string" ? db.prepare(a) : db.prepare(a.sql).bind(...(a.args ?? []));

export const sqlite = {
  async execute(a: Anweisung): Promise<{ rows: any[]; rowsAffected: number }> {
    const r = await vorbereiten(bindung().DB, a).all();
    return { rows: r.results ?? [], rowsAffected: r.meta?.changes ?? 0 };
  },
  async batch(liste: Anweisung[]): Promise<{ rows: any[]; rowsAffected: number }[]> {
    const db = bindung().DB;
    const rs = await db.batch(liste.map((a) => vorbereiten(db, a)));
    return rs.map((r: any) => ({ rows: r.results ?? [], rowsAffected: r.meta?.changes ?? 0 }));
  },
};
