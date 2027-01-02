/**
 * Times that carry a name of their own because of what meets in them: a weekday with a star, a weekday with a tithi, or the Moon's place alone.
 * Every rule is from Rama Daivajna's Muhurta Chintamani (1600 CE), chapter and verse beside it. A weekday runs from sunrise to sunrise.
 */
import { msFromJd, jdFromMs } from "./time.ts";
import { mod, norm360 } from "./angle.ts";
import { DEFAULTS, grahaLon, type Settings } from "./chart.ts";
import type { Ephemeris } from "./ephemeris.ts";
import { TITHIS, type Panchang } from "./panchang.ts";
import { NAK, NAKSHATRAS, nakOf } from "./zodiac.ts";

export type DayNameId = "sarvartha" | "amrita" | "guru-pushya" | "ravi-pushya" | "ravi" | "dvipushkara" | "tripushkara" | "panchaka" | "bhadra" | "ganda-mula" | "yamaghanta" | "dagdha" | "krakacha" | "samvarta" | "visha" | "hutashana";
/** good: start things. hard: do not. both: what happens is repeated, gain and loss alike. some: only certain work is barred. */
export type DayNameKind = "good" | "hard" | "both" | "some";
export interface DayName { id: DayNameId; kind: DayNameKind; start: number; end: number; /** What the verse adds for this one. */ note?: string }

/** Their names in English letters, and in a line what each is for. */
export const DAY_NAMES: Record<DayNameId, { name: string; says: string; at: string }> = {
  "guru-pushya": { name: "Guru Pushya", says: "Jupiter's day, and the star whose deity is Jupiter: by custom for gold, study and lasting things", at: "1.28" }, "ravi-pushya": { name: "Ravi Pushya", says: "Sunday under Pushya: for medicine, mantra and gold", at: "1.28" },
  amrita: { name: "Amrita Siddhi", says: "the weekday's single best star", at: "1.20-22" }, sarvartha: { name: "Sarvartha Siddhi", says: "a star that suits the weekday: what is begun succeeds", at: "1.28-29" }, ravi: { name: "Ravi yoga", says: "the Moon well placed from the Sun: wipes out a crowd of faults", at: "1.27" },
  tripushkara: { name: "Tripushkara", says: "what happens now happens three times, gain and loss alike", at: "2.49" }, dvipushkara: { name: "Dvipushkara", says: "what happens now happens twice, gain and loss alike", at: "2.49" },
  bhadra: { name: "Bhadra", says: "the seventh karana: no new starts", at: "1.43-45" }, panchaka: { name: "Panchaka", says: "the Moon in Aquarius and Pisces", at: "2.48" }, "ganda-mula": { name: "Ganda Mula", says: "a joint between stars: a birth now is given a rite of peace", at: "2.54-56" },
  yamaghanta: { name: "Yamaghanta", says: "the weekday's hard star, above all for journeys", at: "1.9" }, dagdha: { name: "Dagdha yoga", says: "a burnt pair: what is begun withers", at: "1.5, 1.8" }, krakacha: { name: "Krakacha", says: "the saw: weekday and tithi add to thirteen", at: "1.6" }, samvarta: { name: "Samvarta", says: "a weekday and tithi that undo each other", at: "1.6" },
  visha: { name: "Visha yoga", says: "a poisoned pair of weekday and tithi", at: "1.8" }, hutashana: { name: "Hutashana", says: "a fiery pair of weekday and tithi", at: "1.8" },
};
const W = (s: string) => s.split(" ");
const SHORT: Record<string, number> = { Ash: 0, Bha: 1, Kri: 2, Roh: 3, Mri: 4, Ard: 5, Pun: 6, Pus: 7, Asl: 8, Mag: 9, PPh: 10, UPh: 11, Has: 12, Chi: 13, Swa: 14, Vis: 15, Anu: 16, Jye: 17, Mul: 18, PAs: 19, UAs: 20, Shr: 21, Dha: 22, Sha: 23, PBh: 24, UBh: 25, Rev: 26 };
const S = (s: string) => W(s).map((x) => SHORT[x]);
/** Each list runs Sunday to Saturday. */
export const DAY_RULES = {
  /** 1.28-29: whatever is begun succeeds. */ sarvartha: [S("Has Mul UPh UAs UBh Pus Ash"), S("Shr Roh Mri Pus Anu"), S("Ash UBh Kri Asl"), S("Roh Anu Has Kri Mri"), S("Rev Anu Ash Pun Pus"), S("Rev Anu Ash Pun Shr"), S("Shr Roh Swa")],
  /** 1.20-22: the seven best pairs of weekday and star, each with the tithi that spoils it. Three of them are still not for one kind of work. */
  amrita: [[12, 5], [4, 6], [0, 7], [16, 8], [7, 9], [26, 10], [3, 11]] as [star: number, spoiltBy: number][], not: ["", "", "not for entering a new house", "", "not for a wedding", "", "not for setting out on a journey"],
  /** 1.27: stars from the Sun's to the Moon's, both counted. They wipe out a crowd of faults. */ ravi: [4, 6, 9, 10, 13, 20],
  /** 2.49: Sunday, Tuesday or Saturday, on the 2nd, 7th or 12th tithi. */ pushkara: { days: [0, 2, 6], tithis: [2, 7, 12], three: S("Vis UPh PBh Pun Kri UAs"), two: S("Dha Chi Mri") },
  /** 1.9 */ yamaghanta: S("Mag Vis Ard Mul Kri Roh Has"), /** 1.5: the burnt star. */ dagdhaStar: S("Bha Chi UAs Dha UPh Jye Rev"),
  /** 1.6: weekday and tithi add to thirteen. */ krakacha: [12, 11, 10, 9, 8, 7, 6], /** 1.6 */ samvarta: [7, 0, 0, 1, 0, 0, 0],
  /** 1.8: burnt, poisoned and fiery tithis. */ dagdha: [12, 11, 5, 3, 6, 8, 9], visha: [4, 6, 7, 2, 8, 9, 7], hutashana: [12, 6, 7, 8, 9, 10, 11],
  /** Junction stars: a birth in them is soothed by a rite. */ gandaMula: S("Ash Asl Mag Jye Mul Rev"),
} as const;

interface Bit { i: number; start: number; end: number }
/** The parts of two lists that overlap, cut to the day. */
const cutTo = (l: Bit[], a: number, b: number): Bit[] => l.map((x) => ({ i: x.i, start: Math.max(a, x.start), end: Math.min(b, x.end) })).filter((x) => x.end - x.start > 60_000);
const meet = (l: Bit[], m: Bit[]) => l.flatMap((x) => cutTo(m, x.start, x.end).map((y) => ({ a: x.i, b: y.i, start: y.start, end: y.end })));
/** Joins pieces that touch. */
function joined(l: DayName[]): DayName[] { const out: DayName[] = []; for (const x of l) { const y = out.at(-1); if (y && y.id === x.id && y.note === x.note && Math.abs(y.end - x.start) < 90_000) y.end = x.end; else out.push({ ...x }); } return out; }

/** When the Moon, near `ms`, stood or will stand at a longitude. */
function moonAt(eph: Ephemeris, lon: number, ms: number, s: Settings): number {
  let t = jdFromMs(ms); for (let i = 0; i < 9; i++) t -= (mod(grahaLon(eph, "Mo", t, s) - lon + 180, 360) - 180) / 13.1764; return msFromJd(t);
}
const indexOf = (p: Panchang) => ({ star: p.nakshatra.map((x): Bit => ({ i: NAKSHATRAS.findIndex((n) => n.en === x.name), start: x.start, end: x.end })), tithi: p.tithi.map((x): Bit => ({ i: x.name === "Amavasya" ? 30 : TITHIS.indexOf(x.name) + 1, start: x.start, end: x.end })) });

/** Every named time that touches a day, earliest first. Times bound to the weekday are cut at sunrise; the rest keep their own ends. */
export function dayNames(eph: Ephemeris, p: Panchang, settings: Partial<Settings> = {}): DayName[] {
  const s = { ...DEFAULTS, ...settings }, R = DAY_RULES, d = p.weekday, a = p.sunrise, b = p.nextSunrise, all = indexOf(p), star = cutTo(all.star, a, b), tithi = cutTo(all.tithi, a, b), out: DayName[] = [];
  const add = (id: DayNameId, kind: DayNameKind, x: { start: number; end: number }, note?: string) => out.push({ id, kind, start: x.start, end: x.end, ...(note ? { note } : {}) });
  for (const x of star) {
    const best = R.amrita[d]; if (R.sarvartha[d].includes(x.i)) add("sarvartha", "good", x);
    if (x.i === best[0]) for (const q of meet([x], tithi)) { const bad = q.b === best[1], note = bad ? `but tithi ${best[1]} spoils it` : R.not[d] || undefined; add("amrita", bad ? "some" : "good", q, note); if (d === 4) add("guru-pushya", bad ? "some" : "good", q, note); }
    if (d === 0 && x.i === 7) add("ravi-pushya", "good", x);
    if (R.yamaghanta[d] === x.i) add("yamaghanta", "hard", x); if (R.dagdhaStar[d] === x.i) add("dagdha", "hard", x, "the weekday's burnt star");
  }
  for (const x of tithi) {
    if (R.krakacha[d] === x.i) add("krakacha", "hard", x); if (R.samvarta[d] === x.i) add("samvarta", "hard", x); if (R.dagdha[d] === x.i) add("dagdha", "hard", x, "the weekday's burnt tithi"); if (R.visha[d] === x.i) add("visha", "hard", x); if (R.hutashana[d] === x.i) add("hutashana", "hard", x);
  }
  if ((R.pushkara.days as readonly number[]).includes(d)) for (const q of meet(star, tithi)) if ((R.pushkara.tithis as readonly number[]).includes(q.b)) { if (R.pushkara.three.includes(q.a)) add("tripushkara", "both", q); if (R.pushkara.two.includes(q.a)) add("dvipushkara", "both", q); }
  // The Sun leaves his star about once a fortnight, so the day is cut there if need be.
  const sunStar = (ms: number) => nakOf(grahaLon(eph, "Su", jdFromMs(ms), s)).index, s0 = sunStar(a), s1 = sunStar(b); let turn = b;
  if (s0 !== s1) { let lo = a, hi = b; while (hi - lo > 20_000) { const m = (lo + hi) / 2; if (sunStar(m) === s0) lo = m; else hi = m; } turn = hi; }
  for (const q of meet([{ i: s0, start: a, end: turn }, { i: s1, start: turn, end: b }].filter((x) => x.end > x.start), star)) if ((R.ravi as readonly number[]).includes(mod(q.b - q.a, 27) + 1)) add("ravi", "good", q);
  for (const k of p.karana) if (k.name === "Vishti" && k.end > a && k.start < b) {
    // 1.45: she lives where the Moon's sign puts her, and works only there.
    const sign = Math.floor(norm360(grahaLon(eph, "Mo", jdFromMs((k.start + k.end) / 2), s)) / 30), where = [3, 4, 10, 11].includes(sign) ? "on earth, so it counts" : [0, 1, 2, 7].includes(sign) ? "in heaven, so it is mild" : "in the world below, so it is mild"; add("bhadra", "hard", k, where);
  }
  // 2.48: from the middle of Dhanishta to the end of Revati, which is the Moon in Aquarius and Pisces.
  const moon = (ms: number) => grahaLon(eph, "Mo", jdFromMs(ms), s); if (moon(a) >= 300 || moon(b) >= 300 || moon(b) < moon(a)) { const near = moon(a) >= 300 ? a : b, start = moonAt(eph, 300, near - mod(moon(near) - 300, 360) / 13.1764 * 864e5, s), end = moonAt(eph, 0, start + (60 / 13.1764) * 864e5, s); if (end > a && start < b) add("panchaka", "some", { start, end }, "no roofing, no bed-making, no journey south"); }
  for (const x of all.star) if ((R.gandaMula as readonly number[]).includes(x.i) && x.end > a && x.start < b) add("ganda-mula", "some", x);
  return joined(out.sort((x, y) => x.id.localeCompare(y.id) || x.start - y.start)).sort((x, y) => x.start - y.start);
}

/** The twenty-eight yogas from Ananda on (1.23-26; Narada Samhita 10.7-13 has the same order). `spoilt`: ghatis of 24 minutes lost at the start of a hard one, or all of it. */
export const ANANDA: { name: string; sa: string; spoilt: number | "all" }[] = ([["Ananda", "आनन्द", 0], ["Kaladanda", "कालदण्ड", "all"], ["Dhumra", "धूम्र", 1], ["Dhata", "धाता", 0], ["Saumya", "सौम्य", 0], ["Dhvanksha", "ध्वाङ्क्ष", 5], ["Dhvaja", "ध्वज", 0], ["Shrivatsa", "श्रीवत्स", 0], ["Vajra", "वज्र", 5], ["Mudgara", "मुद्गर", 5], ["Chhatra", "छत्र", 0], ["Mitra", "मित्र", 0], ["Manasa", "मानस", 0], ["Padma", "पद्म", 4], ["Lumba", "लुम्ब", 4], ["Utpata", "उत्पात", "all"], ["Mrityu", "मृत्यु", "all"], ["Kana", "काण", 2], ["Siddhi", "सिद्धि", 0], ["Shubha", "शुभ", 0], ["Amrita", "अमृत", 0], ["Musala", "मुसल", 2], ["Gada", "गद", 7], ["Matanga", "मातङ्ग", 0], ["Raksha", "रक्ष", "all"], ["Chara", "चर", 0], ["Susthira", "सुस्थिर", 0], ["Pravardhamana", "प्रवर्धमान", 0]] as [string, string, number | "all"][]).map(([name, sa, spoilt]) => ({ name, sa, spoilt }));
/** The star each weekday counts from: Ashvini, Mrigashira, Ashlesha, Hasta, Anuradha, Uttara Ashadha, Shatabhisha. Abhijit is counted, after Uttara Ashadha. */
const FROM = [0, 4, 8, 12, 16, 20, 23], place28 = (star: number) => (star === 27 ? 21 : star > 20 ? star + 1 : star);
/** Star by its usual number, 0 to 26, or 27 for Abhijit. */
export const anandaOf = (weekday: number, star: number): number => mod(place28(star) - place28(FROM[weekday]), 28);
export interface Ananda { i: number; name: string; good: boolean; start: number; end: number; /** A hard one is free again from here, or not at all that day. */ free: number | null }
export function anandas(eph: Ephemeris, p: Panchang, settings: Partial<Settings> = {}): Ananda[] {
  const s = { ...DEFAULTS, ...settings }, a = p.sunrise, b = p.nextSunrise, bits = indexOf(p).star.flatMap((x): Bit[] => {
    if (x.i === 20) { const cut = moonAt(eph, 20.75 * NAK, x.end - 0.25 * (x.end - x.start), s); return [{ ...x, end: cut }, { i: 27, start: cut, end: x.end }]; }
    if (x.i === 21) { const cut = moonAt(eph, (21 + 1 / 15) * NAK, x.start + (x.end - x.start) / 15, s); return [{ i: 27, start: x.start, end: cut }, { ...x, start: cut }]; } return [x]; });
  const out: Ananda[] = []; for (const x of cutTo(bits, a, b)) { const i = anandaOf(p.weekday, x.i), q = ANANDA[i], y = out.at(-1); if (y && y.i === i) { y.end = x.end; continue; } const free = q.spoilt === "all" ? null : x.start + q.spoilt * 1_440_000; out.push({ i, name: q.name, good: q.spoilt === 0, start: x.start, end: x.end, free: free !== null && free < x.end ? free : q.spoilt === 0 ? x.start : null }); } return out;
}
