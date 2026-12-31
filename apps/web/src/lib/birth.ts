/** Birth details: typed in the form, kept in this browser, and passed between pages in the part of the address never sent to a server. */
import { Ephemeris, jdFromMs, makeChart, resolveCivil, type Chart, type ResolvedTime, type Settings } from "@astroganit/engine";

export interface Birth { year: number; month: number; day: number; hour: number; minute: number; unknown: boolean; place: string; lat: number; lon: number; zone: string }
export const eph = new Ephemeris(async (f) => {
  const r = await fetch("/eph/" + f);
  if (!r.ok) throw new Error("Planet data did not load. Check your connection and try again.");
  return r.arrayBuffer();
});
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const p2 = (n: number) => String(n).padStart(2, "0");

export const toHash = (b: Birth) => new URLSearchParams({ d: `${b.year}-${p2(b.month)}-${p2(b.day)}`, t: b.unknown ? "" : `${p2(b.hour)}:${p2(b.minute)}`, p: b.place, la: String(b.lat), lo: String(b.lon), z: b.zone }).toString();
export function fromHash(h: string): Birth | null {
  const q = new URLSearchParams(h.replace(/^#/, "")), d = /^(\d{4})-(\d\d)-(\d\d)$/.exec(q.get("d") ?? ""), t = /^(\d\d):(\d\d)$/.exec(q.get("t") ?? "");
  const lat = Number(q.get("la")), lon = Number(q.get("lo")), zone = q.get("z") ?? "";
  if (!d || !zone || !q.get("la") || Math.abs(lat) > 90 || Math.abs(lon) > 180 || (t && (+t[1] > 23 || +t[2] > 59))) return null;
  try { new Intl.DateTimeFormat("en", { timeZone: zone }); } catch { return null; }
  if (!realDate(+d[1], +d[2], +d[3])) return null;
  return { year: +d[1], month: +d[2], day: +d[3], hour: t ? +t[1] : 12, minute: t ? +t[2] : 0, unknown: !t, place: (q.get("p") ?? "").slice(0, 120), lat, lon, zone };
}
const realDate = (y: number, m: number, d: number) => { const x = new Date(Date.UTC(y, m - 1, d)); return x.getUTCMonth() === m - 1 && x.getUTCDate() === d; };
export const save = (key: string, b: Birth) => { try { localStorage.setItem("ag." + key, toHash(b)); } catch {} };
export const recall = (key: string): Birth | null => { try { return fromHash(localStorage.getItem("ag." + key) ?? ""); } catch { return null; } };

export async function cast(b: Birth, settings: Partial<Settings> = {}): Promise<{ chart: Chart; time: ResolvedTime }> {
  const time = resolveCivil(b, b.zone), jd = jdFromMs(time.ms);
  await eph.cover(jd - 3, jd + 3);
  return { chart: makeChart(eph, time.ms, b.lat, b.lon, { ...settings, ...(b.unknown ? { lagna: "moon" as const } : {}) }), time };
}
export const when = (b: Birth) => new Date(Date.UTC(b.year, b.month - 1, b.day)).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export const clock = (b: Birth) => (b.unknown ? "time not known" : new Date(Date.UTC(2000, 0, 1, b.hour, b.minute)).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit", timeZone: "UTC" }));

type Row = [string, string, string, number, number, number, number, string?];
const files = new Map<string, Promise<Row[]>>();
let zones: Promise<string[]> | undefined;
/** Letters that do not come apart into a plain letter and a mark, so that "tromso" finds Tromsø and "lodz" finds Łódź. */
const PLAIN: Record<string, string> = { ø: "o", ł: "l", đ: "d", ð: "d", ħ: "h", ı: "i", ß: "ss", æ: "ae", œ: "oe", þ: "th", ŋ: "n", ə: "a", ɖ: "d", ƙ: "k", ɓ: "b", ɗ: "d" };
export const fold = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\p{ASCII}]/gu, (c) => PLAIN[c] ?? "").replace(/[^a-z0-9 ]/g, "").trim();
async function search(q: string): Promise<Row[]> {
  const k = fold(q);
  if (!/^[a-z0-9]{2}/.test(k)) return [];
  const f = k.slice(0, 2);
  if (!files.has(f)) files.set(f, fetch(`/geo/${f}.json`).then((r) => (r.ok ? r.json() : [])).catch(() => []));
  const town = k.split(",")[0], seen = new Set<string>(), out: Row[] = [];
  for (const r of await files.get(f)!) {
    if (!fold(r[0]).startsWith(town) && !(r[7] && fold(r[7]).startsWith(town))) continue;
    const id = r[3] + "," + r[4];
    if (seen.has(id)) continue;
    seen.add(id); out.push(r);
    if (out.length === 8) break;
  }
  return out;
}
const label = (r: Row) => [r[0], r[1], r[2]].filter(Boolean).join(", ");

export interface Place { place: string; lat: number; lon: number; zone: string }
/** Town search on one input. */
export function wirePlace(id: string, chose: (p: Place) => void = () => {}) {
  const place = document.getElementById(`${id}-place`) as HTMLInputElement, list = document.getElementById(`${id}-list`)!;
  let hits: Row[] = [], at = -1, chosen: Place | null = null, turn = 0;
  const open = (on: boolean) => { list.hidden = !on; place.setAttribute("aria-expanded", String(on)); if (!on) { at = -1; place.removeAttribute("aria-activedescendant"); } };
  const mark = () => { [...list.children].forEach((x, i) => { x.setAttribute("aria-selected", String(i === at)); if (i === at) { place.setAttribute("aria-activedescendant", x.id); x.scrollIntoView({ block: "nearest" }); } }); };
  const pick = async (r: Row) => {
    turn++; open(false); place.value = label(r);
    zones ??= fetch("/geo/zones.json").then((x) => x.json());
    chosen = { place: label(r), lat: r[3], lon: r[4], zone: (await zones)[r[5]] };
    chose(chosen);
  };
  place.addEventListener("focus", () => place.select());
  place.addEventListener("input", async () => {
    chosen = null;
    const mine = ++turn, found = await search(place.value);
    if (mine !== turn) return;
    hits = found; at = -1;
    list.replaceChildren(...(found.length ? found.map((r, i) => {
      const o = document.createElement("div");
      o.setAttribute("role", "option"); o.id = `${id}-o${i}`;
      o.textContent = label(r) + (r[7] && !fold(r[0]).startsWith(fold(place.value.split(",")[0])) ? ` (${r[7]})` : "");
      o.addEventListener("mousedown", (e) => { e.preventDefault(); void pick(r); });
      return o;
    }) : [Object.assign(document.createElement("div"), { className: "px-3 py-2", textContent: "No town by that name. Try the nearest larger town." })]));
    open(fold(place.value).length >= 2);
  });
  place.addEventListener("keydown", (e) => {
    if (list.hidden || !hits.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); at = (at + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length; mark(); }
    else if (e.key === "Enter") { e.preventDefault(); void pick(hits[Math.max(0, at)]); }
    else if (e.key === "Escape") open(false);
  });
  place.addEventListener("blur", () => open(false));
  return { get: () => chosen, fill: (p: Place) => { chosen = { place: p.place, lat: p.lat, lon: p.lon, zone: p.zone }; place.value = p.place; }, input: place };
}

export interface BirthInput { read(): Birth | null; fill(b: Birth): void }
/** Wire one BirthForm. `read` returns null and shows what is missing beside the form. */
export function wire(id: string): BirthInput {
  const $ = <T extends HTMLElement = HTMLInputElement>(k: string) => document.getElementById(`${id}-${k}`) as T;
  const error = $<HTMLParagraphElement>("error"), time = $("time"), unknown = $("unknown"), town = wirePlace(id, () => { error.textContent = ""; });
  unknown.addEventListener("change", () => { time.disabled = unknown.checked; });
  const say = (m: string, el: HTMLElement) => { error.textContent = m; el.focus(); return null; };
  return {
    read() {
      const d = +$("day").value, m = +$<HTMLSelectElement>("month").value, y = +$("year").value;
      if (!d) return say("Add the day of birth.", $("day"));
      if (!m) return say("Choose the month of birth.", $("month"));
      if (!y || y < 1851 || y > 2148) return say("Add the full year of birth, such as 1990.", $("year"));
      if (!realDate(y, m, d)) return say("That date does not exist. Check the day and month.", $("day"));
      if (!unknown.checked && !time.value) return say("Add the time of birth, or tick that you don't know it.", time);
      const chosen = town.get();
      if (!chosen) return say("Choose the place of birth from the list.", town.input);
      const [h, mi] = unknown.checked ? [12, 0] : time.value.split(":").map(Number);
      error.textContent = "";
      return { year: y, month: m, day: d, hour: h, minute: mi, unknown: unknown.checked, ...chosen };
    },
    fill(b) {
      $("day").value = String(b.day); $<HTMLSelectElement>("month").value = String(b.month); $("year").value = String(b.year);
      unknown.checked = b.unknown; time.disabled = b.unknown; time.value = b.unknown ? "" : `${p2(b.hour)}:${p2(b.minute)}`;
      town.fill(b);
    },
  };
}
