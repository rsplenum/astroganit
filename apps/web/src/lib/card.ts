/** Today as a picture to send on WhatsApp, 1080 by 1350, drawn on this device from the same shapes as the page. */
import { clock, day, span, weekday } from "../i18n/format.ts";
import { nameOf } from "../i18n/languages.ts";
import type { Words } from "../i18n/words.ts";
import { holding, local, monthOf, type Day } from "./today.ts";
import { quarters, wheel } from "./wheel.ts";

const INK = "#1c1b5a", DAY = "#f5b90a", NIGHT = "#1c1b5a", PALE = "#f4f1dc", LEAF = "#14614a", MINT = "#7fd8b6", RED = "#b81a36", LILAC = "#9b9cd6";
const PAINT: Record<string, { fill?: string; line?: string; w?: number }> = {
  good: { fill: LEAF }, "good n": { fill: MINT }, poor: { line: INK, w: 1.4 }, "poor n": { line: LILAC, w: 1.4 }, rahu: { fill: RED }, fair: { fill: LEAF }, "fair n": { fill: MINT }, lesser: { line: RED, w: 1.4 },
  moon: { fill: "#2f2e78", line: INK, w: 2 }, lit: { fill: "#fff8df" }, hand: { line: INK, w: 2.5 }, "hand n": { line: PALE, w: 2.5 }, here: { fill: "#fff8df", line: INK, w: 5 }, "here n": { fill: "#fff8df", line: DAY, w: 5 },
};
export async function card(d: Day, w: Words, line?: string): Promise<HTMLCanvasElement> {
  const c = document.createElement("canvas"), x = c.getContext("2d")!, { p } = d, W = 1080, H = 1350, mid = 712, k = 2.16, rtl = w.dir === "rtl", near = rtl ? W - 64 : 64, far = rtl ? 64 : W - 64;
  c.width = W; c.height = H;
  const family = getComputedStyle(document.body).fontFamily, font = (weight: number, size: number) => `${weight} ${size}px ${family}`;
  const now = Date.now(), ms = now >= p.sunrise && now < p.nextSunrise ? now : p.sunrise, t = holding(p.tithi, ms), n = holding(p.nakshatra, ms), tn = local.tithi(t, w), nn = local.nakshatra(n, w), town = nameOf(d.town, w.lang);
  const rahu = p.avoid.find((s) => s.name === "Rahu Kalam")!, all = [w.weekdays.join(), w.months.join(), w.lunarMonths.join(), tn, nn, w.times.rahu, w.pakshas.shukla, w.pakshas.krishna, w.w.sunrise, w.w.sunset, (w.periods ?? []).map((x) => x[1]).join(""), clock(ms, d.town, w), line, town, "AstroGanit 0123456789:"].join("");
  await Promise.all([400, 600, 800].map((q) => document.fonts.load(font(q, 40), all)));
  x.direction = rtl ? "rtl" : "ltr"; x.fillStyle = DAY; x.fillRect(0, 0, W, mid); x.fillStyle = NIGHT; x.fillRect(0, mid, W, H - mid);
  const say = (s: string, px: number, py: number, weight: number, size: number, colour: string, align: CanvasTextAlign = "start", room = W - 128) => { x.font = font(weight, size); while (x.measureText(s).width > room && size > 18) x.font = font(weight, (size -= 2)); x.fillStyle = colour; x.textAlign = align; x.fillText(s, px, py); };
  say(w.weekdays[weekday(d.date)], near, 92, 600, 42, INK, "start", 560); say(day(d.date, w), near, 176, 800, 84, INK);
  say(town, far, 92, 600, 42, INK, "end", 360);
  say([(p.month.extra ? "Adhika " : "") + monthOf(p, w), local.paksha(t.note!, w), tn].join(", "), near, 240, 600, 44, INK);
  x.save(); x.translate(W / 2 - 200 * k, mid - 200 * k); x.scale(k, k);
  for (const s of wheel(p, d.e, null, d.town.lat < 0)) { const paint = PAINT[s.cls.replace("slot ", "").replace(" on", "")], path = new Path2D(s.d); if (paint.fill) { x.fillStyle = paint.fill; x.fill(path); } if (paint.line) { x.strokeStyle = paint.line; x.lineWidth = paint.w!; x.stroke(path); } }
  x.restore();
  for (const q of quarters(p)) say(clock(q.ms, d.town, w, false), W / 2 + (q.x - 200) * k, mid + (q.y - 200) * k, 600, 32, q.y > 300 ? PALE : INK, q.side === "start" ? "left" : q.side === "end" ? "right" : "center");
  say(tn, W / 2, mid - 64 * k, 800, 56, INK, "center", 350); say(nn, W / 2, mid + 82 * k, 800, 56, PALE, "center", 350);
  const y = 1232;
  if (line) say(line, W / 2, y - 42, 800, 52, DAY, "center");
  const facts: [string, string][] = [[w.w.sunrise ?? "", clock(p.sunrise, d.town, w)], [w.w.sunset ?? "", clock(p.sunset, d.town, w)], [w.times.rahu, span(rahu, d.town, w)]];
  (rtl ? [...facts].reverse() : facts).forEach(([a, b], i) => { const cx = [150, 420, 790][i] ?? 0; say(a, cx, y + 20, 400, 32, PALE, "center", 380); say(b, cx, y + 66, 800, 40, PALE, "center", 460); });
  x.direction = "ltr"; say("AstroGanit", W - 40, H - 18, 600, 26, DAY, "right");
  return c;
}
/** Hand the picture to the phone's own share sheet, or show it to be saved. */
export async function send(d: Day, w: Words, line?: string) {
  const c = await card(d, w, line), blob = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), "image/png")), name = `panchang-${d.date.year}-${d.date.month}-${d.date.day}.png`, file = new File([blob], name, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] }) && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ files: [file] }); return; } catch (e) { if ((e as Error).name === "AbortError") return; } }
  const box = document.createElement("dialog"), img = new Image(), a = document.createElement("a"), shut = document.createElement("button"), url = URL.createObjectURL(blob);
  box.className = "sheet picture"; img.src = url; img.alt = ""; img.width = 1080; img.height = 1350; a.href = url; a.download = name; a.className = "btn"; a.innerHTML = w.lang === "en" ? "Save picture" : `<svg viewBox="0 0 24 24" role="img" aria-label="Save"><path d="M12 4v11m-4-4 4 4 4-4M5 17v3h14v-3"/></svg>`; shut.className = "shut"; shut.textContent = "✕"; shut.setAttribute("aria-label", w.w.close ?? "Close");
  shut.addEventListener("click", () => box.close()); box.addEventListener("close", () => { URL.revokeObjectURL(url); box.remove(); }); box.append(shut, img, a); document.body.append(box); box.showModal();
}
