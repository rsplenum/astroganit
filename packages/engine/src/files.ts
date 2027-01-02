/**
 * Births out of files: ours, a plain table, and Jagannatha Hora's .jhd. Text in, plain rows out, with a reason for each row that could not be read.
 * A file is data and nothing else: no row can name a file, run anything or reach the network.
 */
export interface FiledBirth { name: string; year: number; month: number; day: number; /** Null when the time is not known. */ hour: number | null; minute: number | null; lat: number; lon: number; zone: string; place: string; note?: string }
export interface Filed { births: FiledBirth[]; bad: { line: number; text: string; why: string }[]; /** Something the reader should check by eye. */ check?: string }

const p2 = (n: number) => String(n).padStart(2, "0"), num = (v: unknown) => (typeof v === "number" ? v : Number(String(v ?? "").trim() || NaN));
const real = (y: number, m: number, d: number) => { const x = new Date(0); x.setUTCFullYear(y, m - 1, d); return x.getUTCMonth() === m - 1 && x.getUTCDate() === d; };
export function zoneOk(z: string): boolean { if (/^[+-]\d\d:\d\d$/.test(z)) return +z.slice(1, 3) <= 14 && +z.slice(4) < 60; try { new Intl.DateTimeFormat("en", { timeZone: z }); return !!z; } catch { return false; } }
function wrong(b: FiledBirth): string | null {
  return !real(b.year, b.month, b.day) ? "no such date" : b.hour !== null && !(b.hour >= 0 && b.hour < 24 && b.minute! >= 0 && b.minute! < 60) ? "no such time" : !(Math.abs(b.lat) <= 90) || !(Math.abs(b.lon) <= 180) ? "latitude or longitude out of range" : !zoneOk(b.zone) ? "the time zone is not known" : null;
}
/** Cells of one line of a table, with "quoted, commas" kept whole. */
export function cells(l: string): string[] { const out: string[] = []; let c = "", q = false; for (let i = 0; i < l.length; i++) { const x = l[i]; if (q) { if (x === '"') { if (l[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"' && !c.trim()) { q = true; c = ""; } else if (x === "," || x === "\t" || x === ";") { out.push(c.trim()); c = ""; } else c += x; } out.push(c.trim()); return out; }

const HEADS: Record<string, string[]> = { name: ["name", "person", "title"], date: ["date", "dob", "birth date", "birthdate", "date of birth"], time: ["time", "tob", "birth time", "birthtime", "time of birth"], lat: ["lat", "latitude"], lon: ["lon", "lng", "long", "longitude"], zone: ["zone", "tz", "timezone", "time zone"], place: ["place", "city", "town", "birthplace", "place of birth"], note: ["note", "notes", "remark", "remarks"] };
/** A table with a first line of names, or without one: name, date, time, latitude, longitude, zone, place. */
export function fromTable(text: string): Filed {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/), out: Filed = { births: [], bad: [] }, first = cells(lines.find((l) => l.trim()) ?? "").map((h) => h.toLowerCase());
  const named = first.some((h) => HEADS.date.includes(h)) && first.some((h) => HEADS.lat.includes(h)), at = (k: string, i: number) => (named ? first.findIndex((h) => HEADS[k].includes(h)) : i);
  const I = { name: at("name", 0), date: at("date", 1), time: at("time", 2), lat: at("lat", 3), lon: at("lon", 4), zone: at("zone", 5), place: at("place", 6), note: named ? at("note", 7) : -1 }; let head = named;
  lines.forEach((l, i) => {
    if (!l.trim()) return; if (head) { head = false; return; }
    const c = cells(l), g = (k: keyof typeof I) => (I[k] < 0 ? "" : c[I[k]] ?? ""), iso = /^(\d{4})[-/.](\d\d?)[-/.](\d\d?)$/.exec(g("date")), dmy = /^(\d\d?)[-/.](\d\d?)[-/.](\d{4})$/.exec(g("date")), t = /^(\d\d?):(\d\d)(?::\d\d)?\s*([ap]m)?$/i.exec(g("time")), bad = (why: string) => out.bad.push({ line: i + 1, text: l.slice(0, 80), why });
    if (!iso && !dmy) return bad("no date such as 1990-04-14 or 14-04-1990"); if (g("time") && !t) return bad("the time is not written as 06:25");
    const [y, m, d] = iso ? [+iso[1], +iso[2], +iso[3]] : [+dmy![3], +dmy![2], +dmy![1]], h = t ? (t[3] ? (+t[1] % 12) + (/p/i.test(t[3]) ? 12 : 0) : +t[1]) : null;
    const b: FiledBirth = { name: g("name"), year: y, month: m, day: d, hour: h, minute: t ? +t[2] : null, lat: num(g("lat")), lon: num(g("lon")), zone: g("zone"), place: named ? g("place") : c.slice(6).join(", "), ...(g("note") ? { note: g("note") } : {}) }, w = wrong(b); if (w) bad(w); else out.births.push(b);
  });
  if (out.births.length && lines.some((l) => /\b(0?[1-9]|1[0-2])[-/.](0?[1-9]|1[0-2])[-/.]\d{4}/.test(l))) out.check = "Dates such as 04-05-1990 were read as 4 May: day first, as in India.";
  return out;
}
/**
 * Jagannatha Hora keeps one birth in a file, one number on a line: month, day, year, time, zone, longitude, latitude; the town comes further down.
 * Time, zone and places are written as hours or degrees, a point, then minutes (6.25 is 6:25, and 5.30 is five and a half hours), and west counts as plus.
 * The format is not published. What we know of it is from files people have shown, so every reading is tested against itself:
 * the zone must suit the longitude, and minutes must be under sixty. What fails is refused and not guessed at.
 */
export function fromJhd(text: string, name = ""): Filed {
  const l = text.replace(/^\uFEFF/, "").split(/\r?\n/).map((q) => q.trim()), no = (why: string): Filed => ({ births: [], bad: [{ line: 1, text: l.slice(0, 7).join(" | ").slice(0, 80), why }] });
  if (l.slice(0, 7).some((q) => !/^-?\d+(\.\d+)?$/.test(q))) return no("this does not look like a Jagannatha Hora file");
  const [month, day, year] = l.slice(0, 3).map(Number), split = (q: string) => { const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(q)!, f = ((m[3] ?? "") + "0000").slice(0, 4); return { neg: !!m[1], whole: +m[2], min: +f.slice(0, 2), sec: +f.slice(2, 4) }; };
  const [t, z, lo, la] = l.slice(3, 7).map(split); if ([t, z, lo, la].some((q) => q.min > 59)) return no("its minutes run past sixty, so it is written in a way we do not know");
  const deg = (q: typeof t) => (q.neg ? -1 : 1) * (q.whole + q.min / 60 + (q.sec < 60 ? q.sec / 3600 : 0)), zone = -deg(z), lon = -deg(lo), lat = deg(la);
  if (Math.abs(zone - lon / 15) > 3.6) return no("its time zone does not suit its longitude");
  const town = l.slice(7).filter((q) => /\p{L}{2}/u.test(q)).slice(0, 2).join(", "), a = Math.round(Math.abs(zone) * 60), b: FiledBirth = { name, year, month, day, hour: t.whole, minute: t.min, lat: +lat.toFixed(4), lon: +lon.toFixed(4), zone: `${zone < 0 ? "-" : "+"}${p2(Math.floor(a / 60))}:${p2(a % 60)}`, place: town }, w = wrong(b);
  return w ? no(w) : { births: [b], bad: [], check: "Jagannatha Hora does not publish its file format. Check the time and the town against the original." };
}
/** Our own saved file. */
export function fromOurs(text: string): Filed {
  const out: Filed = { births: [], bad: [] }; let j: { births?: unknown } | null = null; try { j = JSON.parse(text); } catch { /* said below */ }
  if (!j || !Array.isArray(j.births)) return { births: [], bad: [{ line: 1, text: text.slice(0, 80), why: "this is not a file saved here" }] };
  j.births.forEach((v: unknown, i) => { const q = (v ?? {}) as Record<string, unknown>, un = !!q.unknown, b: FiledBirth = { name: String(q.name ?? ""), year: num(q.year), month: num(q.month), day: num(q.day), hour: un ? null : num(q.hour), minute: un ? null : num(q.minute), lat: num(q.lat), lon: num(q.lon), zone: String(q.zone ?? ""), place: String(q.place ?? ""), ...(q.note ? { note: String(q.note) } : {}) }, w = wrong(b); if (w) out.bad.push({ line: i + 1, text: b.name.slice(0, 80), why: w }); else out.births.push(b); });
  return out;
}
export const readBirths = (text: string, file = ""): Filed => (/\.jhd$/i.test(file) ? fromJhd(text, file.replace(/^.*[\\/]/, "").replace(/\.jhd$/i, "")) : /^\s*[\[{]/.test(text) ? fromOurs(text) : fromTable(text));
/** The same birth as a .jhd, laid out as the files we have seen. */
export function toJhd(b: FiledBirth, offsetSeconds: number): string {
  const dm = (v: number, digits = 6) => { const s = Math.round(Math.abs(v) * 3600), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return `${v < 0 ? "-" : ""}${h}.${p2(m)}${p2(s % 60)}`.padEnd(digits, "0"); };
  const z = dm(-offsetSeconds / 3600), at = b.place.split(",").map((q) => q.trim());
  return [b.month, b.day, b.year, dm((b.hour ?? 12) + (b.minute ?? 0) / 60), z, dm(-b.lon), dm(b.lat), "0.000000", z, z, 0, 105, at[0] ?? "", at.at(-1) ?? "", 1, "1013.250000", "20.000000", 1].join("\r\n") + "\r\n";
}
