/** A report for two people: the same engine, laid out as one book. The first person of the order is the one who made it; tests that count from her star to his are told who is who. */
import { inkOn } from "./cover.ts";
import { cut } from "../../../words/cut.ts";
import { DAY_MS, GRAHAS, GRAHA_NAMES, MARS_SAYS, MARS_WORD, match, norm360, NAK, vimshottari, type Chart, type Graha } from "@astroganit/engine";
import * as C from "../../../engine/src/deep/couple.ts";
import { drawing, type Ctx, type Part } from "../part.ts";
import { cite, howRare, meant, spoken, title, verseOf } from "../said.ts";
import type { BookRule } from "../../../engine/src/books/index.ts";

const YEAR = 365.25 * DAY_MS, other = (x: Ctx) => x.y!, name = (x: Ctx, or: string) => x.who.name || or;
/** The groom's chart first, then the bride's, with what to call each. */
const sides = (x: Ctx) => { const y = other(x), first = x.pick.with!.first === "groom"; const [m, w] = first ? [x, y] : [y, x]; return { m, w, M: name(m, "The groom"), W: name(w, "The bride") }; };
const g = (x: Ctx, s: string) => (s === "As" ? x.L.w.lagna : x.L.graha[s as Graha]), th = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`, cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const timed = (x: Ctx) => x.c.settings.lagna === "ascendant";

const glance: Part = {
  id: "pair-glance", title: "The two charts", sa: "द्वे जन्मकुण्डल्यौ",
  lead: "Both births, and what each way of comparing them finds. North and South count differently and often disagree; both are shown in full further on.",
  data(x) {
    const { m, w, M, W } = sides(x), k = match(m.c, w.c), s = C.southern(m.c.p.Mo, w.c.p.Mo), a = C.loads(m.c), b = C.loads(w.c), hits = [...C.pointers(m.c, w.c), ...C.pointers(w.c, m.c)], sharp = hits.filter((h) => h.hit && h.chance <= 0.34).length, near = C.closeness(m.c, w.c, 3);
    const one = (p: Ctx, N: string) => ({ name: N, chart: drawing(p.c.ascSign, p.c.signs, p.c), born: [["Born", `${p.date(p.c.ms)}, ${p.time(p.c.ms)}`], ["Place", p.who.place.split(",").slice(0, 2).join(",")], [cap(x.L.w.lagna), x.L.rashi[p.c.ascSign]], ["Moon sign", x.L.rashi[p.c.p.Mo.sign]], ["Birth star", `${x.L.nak[p.c.p.Mo.nak]}, quarter ${x.n(p.c.p.Mo.pada)}`]] });
    return { two: [one(m, M), one(w, W)], rows: [
      ["North: thirty-six points", `${x.n(k.total)} of 36`, k.flags.length ? k.flags.join(" ") : "No standing objection.", k.total >= 18 && !k.flags.length],
      ["South: ten agreements", `${s.eased} of 10`, `${s.plain} outright${s.eased > s.plain ? `, ${s.eased - s.plain} by an exception` : ""}. The book asks for five, with the day star and the cord: ${s.passes ? "met" : "not met"}.`, s.passes],
      ["Mars", MARS_WORD[k.mangal.gap], k.mangal.settled ? `${M}: ${k.mangal.a.strength}. ${W}: ${k.mangal.b.strength}.` : "Not settled without both times of birth.", k.mangal.gap === 2 ? false : k.mangal.gap ? null : true],
      ["Hard planets", `${a.count} and ${b.count}`, Math.abs(a.count - b.count) <= 2 ? "Near enough to each other." : `${a.count > b.count ? M : W}'s chart carries more.`, Math.abs(a.count - b.count) <= 2],
      ["The charts point at each other", `${hits.filter((h) => h.hit).length} of ${hits.length}`, sharp ? `${sharp} by a rule that names four signs or fewer.` : "None by a rule that names four signs or fewer.", sharp > 0],
      ["Closest places", near.length ? String(near.length) : "None", near.slice(0, 5).map((c) => `${M}'s ${g(x, c.of)} ${c.kind === "with" ? "with" : "opposite"} ${W}'s ${g(x, c.to)}`).join("; ") + (near.length > 5 ? `; and ${near.length - 5} more` : ""), null]] };
  },
};
const north: Part = {
  id: "pair-north", title: "Thirty-six points", sa: "अष्टकूटम्",
  lead: "The count of the North, from the two Moons. Eighteen is the usual line. An exception the tradition allows is printed beside the point it softens.",
  data(x) {
    const { m, w, M, W } = sides(x), k = match(m.c, w.c), all = C.everyPoint(m.c, w.c);
    return { total: k.total, flags: k.flags, rows: k.kootas.map((q) => [q.name, q.about, q.got, q.max, q.id === "maitri" ? `The lords of the Moon signs, ${x.L.graha[q.of[0] as Graha]} and ${x.L.graha[q.of[1] as Graha]}` : cap(q.why), q.relief ?? ""]), every: all.map((q) => [cap(g(x, q.of)), q.total, q.of === "Mo"]) };
  },
};
const south: Part = {
  id: "pair-south", title: "Ten agreements", sa: "दशकूटम्",
  lead: "The count of the South, from her star to his, with every exception Kalaprakashika gives. The book asks that five of the ten agree, and puts the day star and the cord first.",
  data(x) {
    const { m, w, M, W } = sides(x), s = C.southern(m.c.p.Mo, w.c.p.Mo), SEX = ["female", "neither", "male"];
    return { M, W, stars: [x.L.nak[m.c.p.Mo.nak], x.L.nak[w.c.p.Mo.nak]], plain: s.plain, eased: s.eased, passes: s.passes, rows: s.rows.map((r) => [r.name, r.answer, cap(r.why), r.about, r.eased ? cap(r.eased) : ""]),
      also: [...(s.pair ? [["The two stars", s.pair.text]] : []), ...(s.order ? [["Which comes first", cap(s.order.text)]] : []), ["Sex of the stars", `${cap(SEX[s.sex.man + 1])} and ${SEX[s.sex.woman + 1]}: ${s.sex.answer}`], ["Clan of the stars", `${C.CLANS[s.clan.man]} and ${C.CLANS[s.clan.woman]}: ${s.clan.same ? "one clan, which the book does not want" : "different, as the book wants"}`]] };
  },
};
const weigh: Part = {
  id: "pair-weigh", title: "Hard planets, weighed", sa: "दोषसाम्यम्",
  lead: "Kerala does not ask that a chart be free of hard planets. It asks that the two be alike, so that neither carries the other.",
  data(x) { const { m, w, M, W } = sides(x), k = match(m.c, w.c), stop = (t: string) => t.replace(/([^.])$/, "$1."); return { mars: [[M, k.mangal.a] as const, [W, k.mangal.b] as const].map(([N, q]) => [N, cap(q.strength), [...q.because, ...q.relief].map(stop).join(" ")]), word: MARS_WORD[k.mangal.gap], says: MARS_SAYS[k.mangal.gap], settled: k.mangal.settled, heads: C.HARD.map((q) => x.L.graha[q]), two: [[M, C.loads(m.c)], [W, C.loads(w.c)]].map(([N, l]) => { const q = l as ReturnType<typeof C.loads>; return { name: N, count: q.count, rows: (["As", "Mo", "Ve"] as const).filter((f) => f !== "As" || !q.open).map((f) => [cap(g(x, f)), ...C.HARD.map((p) => { const z = q.at.find((v) => v.from === f && v.graha === p); return z ? th(z.house) : ""; }), q.from[f]]) }; }) }; },
};
const say: Part = {
  id: "pair-say", title: "What each chart says of marriage", sa: "कलत्रभावः",
  lead: "Before two charts are compared, each should be read for itself. These are the rarest things the old books say of marriage in each. Each is the opinion of one verse, and verses disagree.",
  async data(x) {
    const { m, w, M, W } = sides(x), one = async (p: Ctx, N: string, not: string, own: string) => { const s = await spoken(p), l = s.lines.filter((q) => !q.rule.says.startsWith(not)).map((q) => ({ ...q, rule: { ...q.rule, says: cap(q.rule.says.replace(own, "")) } })).filter((q) => q.rule.topics.includes("marriage") && q.rule.kind !== "period" && (q.rare ?? 1) > 0).sort((a, b) => (a.rare ?? 1) - (b.rare ?? 1)), seen = new Set<string>(), pick = l.filter((q) => !seen.has(q.rule.says) && seen.add(q.rule.says)), good = pick.filter((q) => q.rule.tone === "good"), hard = pick.filter((q) => q.rule.tone === "hard"); return { name: N, good: good.slice(0, 6).map(row), hard: hard.slice(0, 4).map(row), count: [good.length, hard.length] }; };
    const row = (q: { rule: BookRule; because: string[]; rare: number | null }) => [q.rule.says, cite(q.rule), cap(q.because.join("; ")), howRare(q.rare)];
    return { two: [await one(m, M, "For a woman: ", "For a man: "), await one(w, W, "For a man: ", "For a woman: ")] };
  },
};
const point: Part = {
  id: "pair-point", title: "Does each chart point at the other?", sa: "जन्मराशिनिर्देशः",
  lead: "Old books say in which sign a partner's Moon will stand. Each rule is tried on the other chart. Beside it stands how many of the twelve signs the rule names: one that names ten fits almost anyone, and proves little.",
  async data(x) {
    const { m, w, M, W } = sides(x), one = (p: Ctx, q: Ctx, N: string, O: string) => ({ name: N, of: O, moon: x.L.rashi[q.c.p.Mo.sign], rows: C.pointers(p.c, q.c).map((r) => ({ says: cap(r.says), signs: Array.from({ length: 12 }, (_, s) => [r.signs.includes(s), s === r.sign]), names: r.signs.map((s) => x.L.rashi[s]).join(", "), hit: r.hit, n: r.signs.length, at: `${title(r.at.split(".")[0])} ${r.at.split(".").slice(1).join(".")}` })) });
    const verses: [string, string, string][] = []; for (const at of ["phala.10.11", "jparijata.14.32", "jparijata.14.33"]) { const [b, ...n] = at.split("."), rule = { id: `${b}.x`, at: n.join(".") } as BookRule, v = await verseOf(x, rule); if (v) verses.push([v, `${title(b)} ${n.join(".")}`, await meant(x, rule)]); }
    return { two: [one(m, w, M, W), one(w, m, W, M)], short: x.L.rashi.map(cut), verses };
  },
};
const laid: Part = {
  id: "pair-laid", title: "One chart on the other", sa: "परस्परभावाः",
  lead: "Each person's planets, put into the other's houses. Points are what the other chart holds in that sign by ashtakavarga: 28 is the middle, more is welcome.",
  data(x) {
    const { m, w, M, W } = sides(x), TIE = { one: "One and the same", friends: "Friends", mixed: "One-sided", neutral: "Neutral", enemies: "Enemies" } as const, near = C.closeness(m.c, w.c, 5), to = { As: cap(x.L.w.lagna), Mo: x.L.graha.Mo, Ve: x.L.graha.Ve, "7": "Seventh house" } as const;
    const one = (p: Ctx, q: Ctx, N: string, O: string) => { const s = C.sights(p.c, q.c), list = (t: string, how: string) => s.filter((z) => z.to === t && z.how === how).map((z) => x.L.graha[z.graha]).join(", "); return { name: N, of: O, rows: C.overlay(p.c, q.c).map((r) => [x.L.graha[r.graha], x.L.rashi[r.sign], r.house === null ? "" : th(r.house), th(r.fromMoon), r.sarva]), seen: (["As", "Mo", "Ve", "7"] as const).filter((t) => timed(q) || t === "Mo" || t === "Ve").map((t) => [to[t], list(t, "sits"), list(t, "looks")]) }; };
    return { two: [one(m, w, M, W), one(w, m, W, M)], M, W, near: near.map((c) => [cap(g(x, c.of)), cap(g(x, c.to)), c.kind === "with" ? "Together" : "Opposite", x.deg(c.off, false)]), lords: C.rulers(m.c, w.c).map((r) => [r.of, x.L.graha[r.a], x.L.graha[r.b], TIE[r.tie]]) };
  },
};
const time: Part = {
  id: "pair-time", title: "Two lives on one line", sa: "दशासन्धिः",
  lead: "The great periods of both, one under the other, for the next thirty years. Where both change within a year, Kerala speaks of a joint of periods and asks for care.",
  data(x) {
    const { m, w, M, W } = sides(x), from = x.pick.now, to = from + 30 * YEAR, at = (ms: number) => ((ms - from) / (to - from)) * 100, strip = (c: Chart) => vimshottari(c).filter((p) => p.end > from && p.start < to).map((p) => ({ n: x.L.graha[p.lord], g: p.lord, a: Math.max(0, at(p.start)), z: Math.min(100, at(p.end)), on: p.start <= from }));
    const joint = (["marriage", "children"] as const).map((k) => { const r = C.together(m.c, w.c, k, from, from + 20 * YEAR, 4); if (!r) return { title: k, line: [], rows: [] }; const n = 160, line = Array.from({ length: n }, (_, i) => { const a = Math.floor((i / n) * r.share.length), b = Math.max(a + 1, Math.floor(((i + 1) / n) * r.share.length)); let s = 0; for (let j = a; j < b; j++) s += r.share[j]; return Math.round((s / (b - a)) * 1000) / 1000; }); return { title: k === "marriage" ? "Marriage" : "A child", line, rows: r.joint.map((j) => [`${x.my(j.start)} to ${x.my(j.end)}`, `${Math.round(j.a * 100)}%`, `${Math.round(j.b * 100)}%`]), peaks: r.joint.map((j) => [((j.start - from) / (20 * YEAR)) * 100, ((j.end - from) / (20 * YEAR)) * 100]) }; });
    const y0 = new Date(from).getUTCFullYear() + 1;
    return { M, W, a: strip(m.c), b: strip(w.c), years: Array.from({ length: 6 }, (_, i) => [x.n(y0 + i * 5), at(Date.UTC(y0 + i * 5, 0, 1))]), years20: Array.from({ length: 4 }, (_, i) => [x.n(y0 + i * 5), ((Date.UTC(y0 + i * 5, 0, 1) - from) / (20 * YEAR)) * 100]), turns: C.turns(m.c, w.c, 12, from, to).map((t) => [`${x.L.graha[t.a.from]} to ${x.L.graha[t.a.to]}, ${x.my(t.a.ms)}`, `${x.L.graha[t.b.from]} to ${x.L.graha[t.b.to]}, ${x.my(t.b.ms)}`, `${Math.round(t.days)} days`]), marks: C.turns(m.c, w.c, 12, from, to).map((t) => [at(Math.min(t.a.ms, t.b.ms)), at(Math.max(t.a.ms, t.b.ms))]), joint, timed: timed(m) && timed(w) };
  },
};
export const PAIR: Part[] = [glance, north, south, weigh, say, point, laid, time];

/* ---------- The cover: one zodiac, two births ---------- */
const f = (v: number) => v.toFixed(2);
export function pairCover(x: Ctx) {
  const { m, w, M, W } = sides(x), asc = timed(m) ? m.c.asc : m.c.p.Mo.sign * 30, pt = (lon: number, r: number): [number, number] => { const a = ((180 + lon - asc) * Math.PI) / 180; return [r * Math.cos(a), -r * Math.sin(a)]; }, turn = (lon: number) => { const a = norm360(180 + lon - asc); return a > 180 ? 270 - a : 90 - a; };
  const ring = inkOn(x).ring, ink = "#1c1b5a", red = "#b81a36", light = "#ffd65a", out: string[] = [], words: { x: number; y: number; a: number; t: string; k: string }[] = [], line = (lon: number, a: number, b: number, wd: number, col = ink) => { const [x1, y1] = pt(lon, a), [x2, y2] = pt(lon, b); out.push(`<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}" stroke="${col}" stroke-width="${wd}" fill="none"/>`); };
  out.push(`<circle r="80" fill="${light}"/><circle r="52" fill="${ink}"/>`);
  for (const r of [100, 92.5, 80]) out.push(`<circle r="${r}" fill="none" stroke="${ring}" stroke-width="0.4"/>`);
  for (let i = 0; i < 108; i++) line((i * 10) / 3, i % 4 ? 98.6 : 92.5, 100, i % 4 ? 0.14 : 0.3, ring);
  for (let i = 0; i < 27; i++) { const q = (i + 0.5) * NAK, [a, b] = pt(q, 96.1); words.push({ x: a, y: b, a: turn(q), t: x.L.nak[i], k: "nak" }); }
  for (let i = 0; i < 12; i++) { line(i * 30, 52, 80, 0.35); line(i * 30, 80, 92.5, 0.35, ring); line(i * 30, 20, 52, 0.25, "#6f6eb0"); const q = i * 30 + 15, [a, b] = pt(q, 86.2); words.push({ x: a, y: b, a: turn(q), t: x.L.rashi[i], k: "sign" }); }
  // Each birth in its own ring, every planet on its own degree; those close together step inward.
  const seat = (c: Chart, rings: number[]) => { const order = [...GRAHAS].sort((a, b) => c.p[a].lon - c.p[b].lon), lane: Record<string, number> = {}; for (const q of order) { let k = 0; const clash = (k: number) => order.some((h) => lane[h] === k && Math.abs(((c.p[h].lon - c.p[q].lon + 540) % 360) - 180) < 660 / rings[k]); while (k < rings.length - 1 && clash(k)) k++; lane[q] = k; } return Object.fromEntries(GRAHAS.map((q) => [q, pt(c.p[q].lon, rings[lane[q]])])) as Record<Graha, [number, number]>; };
  const A = seat(m.c, [72.5, 60.5]), B = seat(w.c, [44, 32]);
  const warm: Graha[] = ["Su", "Mo", "Ve", "Ju", "Ma"];
  for (const c of C.closeness(m.c, w.c, 5)) if (c.of !== "As" && c.to !== "As" && c.kind === "with" && (warm.includes(c.of) || warm.includes(c.to))) { const a = A[c.of], b = B[c.to]; out.push(`<path d="M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}" stroke="${red}" stroke-width="0.7"/>`); }
  if (timed(m)) line(m.c.asc, 52, 80, 0.8, red); if (timed(w)) line(w.c.asc, 20, 52, 0.8, "#f4a2a9");
  for (const q of GRAHAS) { out.push(`<circle cx="${f(A[q][0])}" cy="${f(A[q][1])}" r="5.2" fill="${q === "Su" ? red : "#ffffff"}" stroke="${ink}" stroke-width="0.3"/>`); words.push({ x: A[q][0], y: A[q][1], a: 0, t: x.L.tag[q], k: q === "Su" ? "sun" : "graha" }); out.push(`<circle cx="${f(B[q][0])}" cy="${f(B[q][1])}" r="5.2" fill="${q === "Su" ? red : light}" stroke="#ffffff" stroke-width="0.3"/>`); words.push({ x: B[q][0], y: B[q][1], a: 0, t: x.L.tag[q], k: q === "Su" ? "sun" : "graha" }); }
  void GRAHA_NAMES;
  const born = (p: Ctx, N: string, ring: string) => ({ name: N, date: p.date(p.c.ms), time: p.time(p.c.ms), place: p.who.place.split(",").slice(0, 2).join(","), ring });
  return { pair: true, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-105 -105 210 210" width="210" height="210">${out.join("")}</svg>`, words, two: [born(m, M, "outer ring"), born(w, W, "inner ring")] };
}
