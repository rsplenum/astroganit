/** An astrologer's letterhead. It is kept in this browser and nowhere else. */
import type { From, Ground } from "@astroganit/report";

export interface Letterhead { name: string; title: string; lines: string; ground: Ground | "own"; at: "top" | "middle" | "foot"; ink: "dark" | "light"; /** Pictures as data: addresses. */ logo: string; art: string }
export const BLANK: Letterhead = { name: "", title: "", lines: "", ground: "haldi", at: "foot", ink: "dark", logo: "", art: "" };
const KEY = "ag.letterhead";
export const mine = (): Letterhead => { try { return { ...BLANK, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return { ...BLANK }; } };
/** False when the browser has no room or keeps nothing. */
export const keep = (l: Letterhead) => { try { localStorage.setItem(KEY, JSON.stringify(l)); return true; } catch { return false; } };
export const forget = () => { try { localStorage.removeItem(KEY); } catch {} };

const bytes = (data: string) => Uint8Array.from(atob(data.slice(data.indexOf(",") + 1)), (c) => c.charCodeAt(0));
/** What the typesetter needs: the words, and the pictures beside them. */
export function headed(l: Letterhead): { from: From; pictures: Record<string, Uint8Array> } | null {
  if (!l.name.trim()) return null;
  const own = l.ground === "own" && !!l.art;
  return {
    from: { name: l.name.trim(), title: l.title.trim(), lines: l.lines.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 4), logo: !!l.logo, ground: l.ground === "own" ? "white" : l.ground, ...(own ? { art: { at: l.at, ink: l.ink } } : {}) },
    pictures: { ...(l.logo ? { "logo.png": bytes(l.logo) } : {}), ...(own ? { "art.jpg": bytes(l.art) } : {}) },
  };
}
/** A picture from the device made no larger than paper needs: a mark as PNG, so that its clear parts stay clear; a cover as JPEG, filling an A4 page. */
export async function picture(file: Blob, as: "logo" | "art"): Promise<string> {
  const b = await createImageBitmap(file), c = document.createElement("canvas"), x = c.getContext("2d")!;
  if (as === "logo") { const k = Math.min(1, 700 / b.width, 480 / b.height); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); x.drawImage(b, 0, 0, c.width, c.height); b.close(); return c.toDataURL("image/png"); }
  c.width = 1488; c.height = 2105; const k = Math.max(c.width / b.width, c.height / b.height), w = b.width * k, h = b.height * k;
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, (c.width - w) / 2, (c.height - h) / 2, w, h); b.close();
  return c.toDataURL("image/jpeg", 0.86);
}
