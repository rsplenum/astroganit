/** The astrologer's month, as his browser knows it: only the secret parts of what he bought. Nothing of a client is ever sent. */
import { PASS, rupees } from "./terms.ts";
const KEY = "ag.pass", DONE = "ag.printed", ok = (t: unknown): t is string => typeof t === "string" && /^[\w-]{24}$/.test(t);
const list = (k: string): string[] => { try { const v = JSON.parse(localStorage.getItem(k) ?? "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string") : []; } catch { return []; } };
const write = (k: string, v: string[]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
export const passes = () => list(KEY).filter(ok);
export const hold = (t: string) => { if (ok(t)) write(KEY, [...passes().filter((x) => x !== t), t].slice(-6)); };
export const post = async (path: string, body: unknown): Promise<{ code: number; body: any }> => { const r = await fetch("/api/pass/" + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); return { code: r.status, body: await r.json().catch(() => ({})) }; };
let asked: Promise<boolean> | null = null;
/** Whether the month is on sale. Until it is, the letterhead is free. */
export const onSale = () => (asked ??= fetch("/api/open").then((r) => (r.ok ? r.json() : {})).then((j: any) => j.till === true).catch(() => false));
/** What is left over all that he bought and has not run out. */
export async function left(): Promise<{ left: number; ends: number } | null> {
  let n = 0, ends = 0, any = false;
  for (const t of passes()) { const r = await post("see", { token: t }); if (r.code === 200) { any = true; if (r.body.left) { n += r.body.left; ends = Math.max(ends, r.body.ends); } } }
  return any ? { left: n, ends } : null;
}
/** Takes one report off the month. The same client printed again is not counted again on this device; `client` stays here. */
export async function spend(client: string): Promise<string | null> {
  if (!(await onSale())) return null;
  const printed = list(DONE), mark = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(client)))].slice(0, 9).map((x) => x.toString(16).padStart(2, "0")).join("");
  if (printed.includes(mark)) return null;
  for (const t of passes()) { const r = await post("use", { token: t }); if (r.code === 200) { write(DONE, [...printed, mark].slice(-400)); return null; } if (r.code >= 500) return "The count could not be reached, so nothing was taken off your month. Try again in a minute."; }
  return `No report is left on your letterhead. ${PASS.reports} more are ${rupees(PASS.paise)}, or untick the letterhead and it is free.`;
}
