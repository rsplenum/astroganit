/** Birth details: typed in the form, kept in this browser, and passed between pages in the part of the address never sent to a server. */
import { DEFAULTS, Ephemeris, jdFromMs, makeChart, moonStays, resolveCivil, townOffset, type Chart, type MoonStay, type ResolvedTime, type Settings } from "@astroganit/engine";

export interface Birth { year: number; month: number; day: number; hour: number; minute: number; unknown: boolean; place: string; lat: number; lon: number; zone: string;
  /** Time unknown: which stay of the Moon that day to read, counted from 0. */
  part?: number;
  /** The clock showed this time twice that night, and the second was meant. */
  later?: boolean }
export const eph = new Ephemeris(async (f) => {
  const r = await fetch("/eph/" + f).catch(() => null);
  if (!r?.ok) throw new Error("The planet tables did not load. Check your connection and try again.");
  return r.arrayBuffer();
});
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const p2 = (n: number) => String(n).padStart(2, "0");

const FIRST = 1851, LAST = 2148;
/** A link can carry any words as the place. They are only used to look the town up; what the page shows comes from `placeName`. */
const tidy = (s: string) => s.replace(/[\p{C}<>]/gu, "").replace(/\s+/g, " ").trim().slice(0, 90);
export const toHash = (b: Birth) => new URLSearchParams({ d: `${b.year}-${p2(b.month)}-${p2(b.day)}`, t: b.unknown ? "" : `${p2(b.hour)}:${p2(b.minute)}`, p: b.place, la: String(b.lat), lo: String(b.lon), z: b.zone, ...(b.part !== undefined ? { m: String(b.part) } : {}), ...(b.later ? { f: "2" } : {}) }).toString();
export function fromHash(h: string): Birth | null {
  const q = new URLSearchParams(h.replace(/^#/, "")), d = /^(\d{4})-(\d\d)-(\d\d)$/.exec(q.get("d") ?? ""), t = /^(\d\d):(\d\d)$/.exec(q.get("t") ?? "");
  const num = (k: string) => (/^-?\d{1,3}(\.\d+)?$/.test(q.get(k) ?? "") ? Number(q.get(k)) : NaN), lat = num("la"), lon = num("lo"), zone = q.get("z") ?? "";
  if (!d || !zone || !(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180) || (q.get("t") && !t) || (t && (+t[1] > 23 || +t[2] > 59)) || +d[1] < FIRST || +d[1] > LAST || !realDate(+d[1], +d[2], +d[3])) return null;
  try { new Intl.DateTimeFormat("en", { timeZone: zone }); } catch { return null; }
  return { year: +d[1], month: +d[2], day: +d[3], hour: t ? +t[1] : 12, minute: t ? +t[2] : 0, unknown: !t, place: tidy(q.get("p") ?? ""), lat, lon, zone, ...(!t && /^\d$/.test(q.get("m") ?? "") ? { part: Number(q.get("m")) } : {}), ...(q.get("f") === "2" ? { later: true } : {}) };
}
const realDate = (y: number, m: number, d: number) => { const x = new Date(Date.UTC(y, m - 1, d)); return x.getUTCMonth() === m - 1 && x.getUTCDate() === d; };
/** Wipe every birth kept in this browser. */
export const forget = () => { try { for (const k of ["me", "a", "b"]) localStorage.removeItem("ag." + k); sessionStorage.clear(); } catch {} };
export const save = (key: string, b: Birth) => { try { localStorage.setItem("ag." + key, toHash(b)); } catch {} };
export const recall = (key: string): Birth | null => { try { return fromHash(localStorage.getItem("ag." + key) ?? ""); } catch { return null; } };

export interface Cast { chart: Chart; time: ResolvedTime; /** Only when the time is unknown: the Moon's stays that day, and the one read. */ moon: { stays: MoonStay[]; at: number } | null }
export async function cast(b: Birth, settings: Partial<Settings> = {}): Promise<Cast> {
  const time = resolveCivil(b, b.zone, b.later, b.lon), jd = jdFromMs(time.ms);
  await eph.cover(jd - 3, jd + 3);
  if (!b.unknown) return { chart: makeChart(eph, time.ms, b.lat, b.lon, settings), time, moon: null };
  // Only the date is known, so the day is cut where the Moon changed star or sign, and one stretch of it is read: the longest, unless another was chosen.
  const full = { ...DEFAULTS, ...settings }, stays = moonStays(eph, resolveCivil({ ...b, hour: 0, minute: 0 }, b.zone, false, b.lon).ms, resolveCivil({ ...b, hour: 23, minute: 59 }, b.zone, true, b.lon).ms, full);
  const long = stays.reduce((m, x, i) => (x.end - x.start > stays[m].end - stays[m].start ? i : m), 0), at = b.part !== undefined && b.part < stays.length ? b.part : long;
  return { chart: makeChart(eph, (stays[at].start + stays[at].end) / 2, b.lat, b.lon, { ...full, lagna: "moon" }), time, moon: { stays, at } };
}
/** A clock time as it read at the birthplace. */
export const clockAt = (ms: number, b: Birth) => new Intl.DateTimeFormat("en", { timeZone: "UTC", hour: "numeric", minute: "2-digit" }).format(ms + townOffset(ms, b.zone, b.lon) * 1000);
export const when = (b: Birth) => new Date(Date.UTC(b.year, b.month - 1, b.day)).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export const clock = (b: Birth) => (b.unknown ? "time not known" : new Date(Date.UTC(2000, 0, 1, b.hour, b.minute)).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit", timeZone: "UTC" }));

type Row = [string, string, string, number, number, number, number, string?];
const files = new Map<string, Promise<Row[]>>();
let zones: Promise<string[]> | undefined;
/** Letters that do not come apart into a plain letter and a mark, so that "tromso" finds Tromsø and "lodz" finds Łódź. */
const PLAIN: Record<string, string> = { ø: "o", ł: "l", đ: "d", ð: "d", ħ: "h", ı: "i", ß: "ss", æ: "ae", œ: "oe", þ: "th", ŋ: "n", ə: "a", ɖ: "d", ƙ: "k", ɓ: "b", ɗ: "d" };
export const fold = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\p{ASCII}]/gu, (c) => PLAIN[c] ?? "").replace(/[^a-z0-9 ]/g, "").trim();
/** Town names in the letters of each Indian language, in one file per language, loaded only when it is needed. */
interface Own { regions: Record<string, string>; towns: Row[] }
const WRITTEN: [RegExp, string, string[]][] = [[/^[\u0900-\u097f]/, "hi", ["hi", "mr", "ne", "mai", "kok", "sa"]], [/^[\u0980-\u09ff]/, "bn", ["bn", "as"]], [/^[\u0a00-\u0a7f]/, "pa", []], [/^[\u0a80-\u0aff]/, "gu", []], [/^[\u0b00-\u0b7f]/, "or", []], [/^[\u0b80-\u0bff]/, "ta", []], [/^[\u0c00-\u0c7f]/, "te", []], [/^[\u0c80-\u0cff]/, "kn", []], [/^[\u0d00-\u0d7f]/, "ml", []], [/^[\u0600-\u06ff]/, "ur", ["ur", "sd", "ks"]], [/^[\u1c50-\u1c7f]/, "sat", []]];
const LISTED = ["hi", "mr", "ne", "mai", "kok", "sa", "bn", "as", "pa", "gu", "or", "ta", "te", "kn", "ml", "ur", "sd", "ks", "sat"];
const here = () => document.documentElement.lang;
/** The lists to look in for what was typed: the page's own language first, then the largest one in the same letters. */
const scripts = (s: string) => { const w = WRITTEN.find(([r]) => r.test(s.trim())); return w ? [...new Set([...(w[2].includes(here()) ? [here()] : []), w[1]])] : []; };
const own = async (lang: string) => (LISTED.includes(lang) ? ((await file("n-" + lang)) as unknown as Own | null) : null);
/** A town's name in the page's language, or null where the list has none. */
export async function nativeTown(t: { lat: number; lon: number }, lang = here()): Promise<string | null> { return (await own(lang))?.towns?.find((r) => r[3] === t.lat && r[4] === t.lon)?.[7] ?? null; }
/** One file of towns, by its first two letters; null when it did not load. */
async function file(f: string): Promise<Row[] | null> {
  if (!files.has(f)) files.set(f, fetch(`/geo/${f}.json`).then((r) => { if (r.ok) return r.json(); if (r.status === 404) return []; throw 0; }));
  try { return await files.get(f)!; } catch { files.delete(f); return null; }
}
/** Towns for what was typed, best first: a whole name, now or in the past, then the start of one; larger towns first within each. "kota, raj" narrows by region or country. */
async function search(q: string): Promise<{ hits: Row[]; sure: Row | null; failed?: boolean }> {
  const [town, ...rest] = q.split(","), lists = scripts(town), native = lists.length > 0, k = native ? town.trim().normalize("NFC") : fold(town), more = rest.map(fold).filter(Boolean);
  if (native ? k.length < 2 : !/^[a-z0-9][a-z0-9 ]/.test(k)) return { hits: [], sure: null };
  let rows = native ? null : await file(k.slice(0, 2).replace(" ", "_"));
  for (const l of lists) { const o = await own(l); if (o?.towns) { const hit = o.towns.filter((r) => r[7]!.startsWith(k)); rows = [...(rows ?? []), ...hit]; if (hit.length) break; } }
  if (!rows) return { hits: [], sure: null, failed: true };
  const best = new Map<string, { r: Row; rank: number }>();
  for (const r of rows) {
    const name = native ? "" : fold(r[0]), old = r[7] ? (native ? r[7] : fold(r[7])) : "", rank = name === k || old === k ? 0 : name.startsWith(k) || (old && old.startsWith(k)) ? 1 : -1;
    if (rank < 0 || !more.every((m) => [r[1], r[2]].some((x) => fold(x).split(/[ ]+/).some((_, i, w) => w.slice(i).join(" ").startsWith(m))))) continue;
    const id = r[3] + "," + r[4], had = best.get(id);
    if (!had || rank < had.rank) best.set(id, { r, rank });
  }
  const list = [...best.values()].sort((a, b) => a.rank - b.rank || b.r[6] - a.r[6]), exact = list.filter((x) => !x.rank);
  // Certain enough to take without asking: the only town of that name, or one twenty times larger than the next.
  const sure = exact.length && (exact.length === 1 || exact[0].r[6] >= 20 * Math.max(1, exact[1].r[6])) ? exact[0].r : null;
  return { hits: list.slice(0, 8).map((x) => x.r), sure };
}
/** A link can carry any words as its place, so a stranger's link shows the name our own list has for that spot, never the link's. */
export async function placeName(b: Birth): Promise<string> {
  if (mine(b)) return b.place;
  if (/^\d+\.\d+°/.test(b.place)) return spot(b);
  const here = ((await file(fold(b.place).slice(0, 2).replace(" ", "_"))) ?? []).filter((r) => r[3] === b.lat && r[4] === b.lon), own = here.find((r) => label(r) === b.place) ?? here[0];
  return own ? label(own) : spot(b);
}
/** Chosen from our list on this device, so its words are ours. */
const mine = (b: Birth) => { const me = recall("me"); return !!me && me.lat === b.lat && me.lon === b.lon && me.place === b.place; };
/** What may be shown before the town is looked up. */
export const safePlace = (b: Birth) => (mine(b) ? b.place : spot(b));
const spot = (b: Birth) => `${Math.abs(b.lat).toFixed(2)}° ${b.lat < 0 ? "S" : "N"}, ${Math.abs(b.lon).toFixed(2)}° ${b.lon < 0 ? "W" : "E"}`;
/** "Varanasi, Uttar Pradesh, India", without saying a city twice. */
const label = (r: Row) => [r[0], r[1] === r[0] ? "" : r[1], r[2]].filter(Boolean).join(", ");

export interface Place { place: string; lat: number; lon: number; zone: string }
/** Town search on one input. */
export function wirePlace(id: string, chose: (p: Place) => void = () => {}, last?: () => Place) {
  const place = document.getElementById(`${id}-place`) as HTMLInputElement, list = document.getElementById(`${id}-list`)!;
  let hits: Row[] = [], sure: Row | null = null, at = -1, chosen: Place | null = null, turn = 0;
  /** Write a chosen town in the field, and in the page's own letters where its list has the town. */
  const write = (p: Place) => {
    place.value = p.place;
    if (LISTED.includes(here())) void own(here()).then((o) => { const r = o?.towns?.find((x) => x[3] === p.lat && x[4] === p.lon); if (r && chosen === p) place.value = [r[7], o!.regions[r[1]]].filter(Boolean).join(", "); });
  };
  const open = (on: boolean) => { list.hidden = !on; place.setAttribute("aria-expanded", String(on)); if (!on) { at = -1; place.removeAttribute("aria-activedescendant"); } };
  const mark = () => { [...list.children].forEach((x, i) => { x.setAttribute("aria-selected", String(i === at)); if (i === at) { place.setAttribute("aria-activedescendant", x.id); x.scrollIntoView({ block: "nearest" }); } }); };
  const settle = async (r: Row): Promise<Place> => {
    zones ??= fetch("/geo/zones.json").then((x) => x.json()).catch((e) => { zones = undefined; throw e; });
    return { place: label(r), lat: r[3], lon: r[4], zone: (await zones)[r[5]] };
  };
  const pick = async (r: Row) => {
    const mine = ++turn; open(false); place.value = label(r);
    try { const p = await settle(r); if (mine !== turn) return; chosen = p; write(p); chose(p); }
    catch { say("The list of towns did not load. Check your connection and type it again."); }
  };
  const say = (m: string) => { hits = []; list.replaceChildren(Object.assign(document.createElement("div"), { className: "px-3 py-2", textContent: m })); open(true); };
  place.addEventListener("focus", () => place.select());
  place.addEventListener("input", async () => {
    chosen = null; sure = null;
    const mine = ++turn, found = await search(place.value);
    if (mine !== turn) return;
    hits = found.hits; sure = found.sure; at = -1;
    if (place.value.trim().length < 2) return open(false);
    if (!hits.length) return say(found.failed ? "The list of towns did not load. Check your connection and type it again." : here() === "en" ? "No town by that name. Try the nearest larger town." : `${place.value}: 0`);
    const mother = await own(here());
    if (mine !== turn) return;
    list.replaceChildren(...hits.map((r, i) => {
      const o = document.createElement("div"), typed = place.value.split(",")[0], n = mother?.towns?.find((x) => x[3] === r[3] && x[4] === r[4])?.[7];
      o.setAttribute("role", "option"); o.id = `${id}-o${i}`;
      if (n) o.append(Object.assign(document.createElement("b"), { textContent: n }), mother!.regions[r[1]] ? `, ${mother!.regions[r[1]]} ` : " ");
      const latin = document.createElement("span"); latin.lang = "en";
      latin.textContent = n ? r[0] : label(r) + (r[7] && !fold(r[0]).startsWith(fold(typed) || "?") ? ` (${r[7]})` : "");
      o.append(latin);
      o.addEventListener("mousedown", (e) => { e.preventDefault(); void pick(r); });
      return o;
    }));
    open(document.activeElement === place);
  });
  place.addEventListener("keydown", (e) => {
    if (list.hidden || !hits.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); at = (at + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length; mark(); }
    // Enter takes the marked town, or one that can only be the one meant; otherwise it marks the first, so nobody lands in the wrong country by habit.
    else if (e.key === "Enter") { e.preventDefault(); if (at >= 0) void pick(hits[at]); else if (sure) void pick(sure); else { at = 0; mark(); } }
    else if (e.key === "Escape") open(false);
  });
  place.addEventListener("blur", () => { open(false); if (chosen) return; if (sure) void pick(sure); else if (last) { const p = last(); chosen = p; write(p); } });
  return {
    get: () => chosen, input: place,
    /** What was chosen, or what the typed words can only mean. */
    async find(): Promise<Place | null> { if (chosen) return chosen; const s = await search(place.value); if (!s.sure) return null; chosen = await settle(s.sure).catch(() => null); if (chosen) write(chosen); return chosen; },
    fill: (p: Place) => { chosen = { place: p.place, lat: p.lat, lon: p.lon, zone: p.zone }; write(chosen); },
  };
}

export interface BirthInput { read(): Promise<Birth | null>; fill(b: Birth): void }
/** Wire one BirthForm. `read` gives null, and says what is missing beside the form, until it is complete. */
export function wire(id: string): BirthInput {
  const $ = <T extends HTMLElement = HTMLInputElement>(k: string) => document.getElementById(`${id}-${k}`) as T;
  const error = $<HTMLParagraphElement>("error"), time = $("time"), unknown = $("unknown"), fields = [$("day"), $("month"), $("year"), time, $("place")];
  const clear = () => { error.textContent = ""; for (const f of fields) { f.removeAttribute("aria-invalid"); f.removeAttribute("aria-describedby"); } };
  const town = wirePlace(id, clear);
  unknown.addEventListener("change", () => { time.disabled = unknown.checked; clear(); });
  /** In English a sentence; elsewhere the name of what is missing, as the form itself has it, with a question mark. */
  const say = (m: string, el: HTMLElement) => { clear(); error.textContent = here() === "en" ? m : `${(el.closest("fieldset")?.querySelector("legend") ?? document.querySelector(`label[for="${el.id}"]`))?.textContent ?? ""}?`; el.setAttribute("aria-invalid", "true"); el.setAttribute("aria-describedby", error.id); el.focus(); return null; };
  return {
    async read() {
      const d = +$("day").value, m = +$<HTMLSelectElement>("month").value, y = +$("year").value, [h, mi] = unknown.checked ? [12, 0] : time.value.split(":").map(Number);
      if (!d) return say("Add the day of birth.", $("day"));
      if (!m) return say("Choose the month of birth.", $("month"));
      if (!(y >= 1000)) return say("Add the full year of birth, such as 1990.", $("year"));
      if (y < FIRST) return say(`Charts can be made for births from ${FIRST} on.`, $("year"));
      if (!realDate(y, m, d)) return say("That date does not exist. Check the day and month.", $("day"));
      if (Date.UTC(y, m - 1, d) > Date.now() + 14 * 3600e3) return say("That date has not come yet. Check the year.", $("year"));
      if (!unknown.checked && !time.value) return say("Add the time of birth, or tick that you don't know it.", time);
      const chosen = await town.find();
      if (!chosen) return say("Choose the place of birth from the list.", town.input);
      clear();
      return { year: y, month: m, day: d, hour: h, minute: mi, unknown: unknown.checked, ...chosen };
    },
    fill(b) {
      clear();
      $("day").value = String(b.day); $<HTMLSelectElement>("month").value = String(b.month); $("year").value = String(b.year);
      unknown.checked = b.unknown; time.disabled = b.unknown; time.value = b.unknown ? "" : `${p2(b.hour)}:${p2(b.minute)}`;
      town.fill(b);
    },
  };
}
