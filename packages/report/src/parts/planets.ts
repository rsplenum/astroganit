import { aspects, benefic, compound, GRAHA_NAMES, GRAHAS, houseFrom, housesRuled, LORDS, lordship, natural, vimshottari, VARGAS, type Graha } from "@astroganit/engine";
import { planetStates } from "../../../engine/src/deep/states.ts";
import { divisionalDignities, divisionOf, signDignity } from "../../../engine/src/deep/divisions.ts";
import { strengthSummary, vimsopakaTable } from "../../../engine/src/deep/strength.ts";
import type { Ctx, Part } from "../part.ts";
import { alike, cite, holds, riseLine, spoken, type Line } from "../said.ts";
import { DIGNITY } from "./glance.ts";

const ROLE = { yoga: "the best planet for this ascendant", good: "rules good houses for this ascendant", bad: "rules hard houses for this ascendant", mixed: "rules both good and hard houses", neutral: "is neutral for this ascendant" } as Record<string, string>;
const TIE = ["great enemy", "enemy", "neutral", "friend", "great friend"], HEAD: Record<string, string> = { house: "From the house it holds", sign: "From its sign", lord: "As a house lord", star: "From its star", pada: "From its star quarter", division: "From its divisions", look: "From who looks at it", pair: "With its companions" };
const th = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`;
/** Each statement once, with every book that makes it; the plain facts of where the planet stands are already in the heading. */
const gather = (x: Ctx, lines: Line[], rise: [number, number]) => alike([...lines].sort((a, b) => (a.rare ?? 1) - (b.rare ?? 1))).map(({ line: l, also }) => ({ text: l.rule.says, tone: l.rule.tone, where: [...new Set([l, ...also].map((q) => cite(q.rule)))].join("; "), rare: l.rare ?? 1, hold: holds(l.hold, rise), because: l.because.filter((b) => !/^\S+ (is )?in \S+( \S+)?,? house \d+$/.test(b)) }));
export const planets: Part = {
  id: "planets", title: "The nine planets", sa: "ग्रहाः",
  lead: "Each planet in turn: where it stands, how strong it is, and everything the old books say of it there. Green is favourable, red is not.",
  async data(x) {
    const { c, L } = x, heard = await spoken(x), said = heard.lines, st = planetStates(c), dd = divisionalDignities(c), vim = vimsopakaTable(c), sum = x.day ? strengthSummary(c, x.day) : null, spans = vimshottari(c), signs = Object.fromEntries(GRAHAS.map((g) => [g, c.p[g].sign])) as Record<Graha, number>;
    const sees = (a: Graha, b: Graha) => a !== b && aspects(a).includes(houseFrom(c.p[b].sign, c.p[a].sign));
    return { rise: riseLine(heard.rise), list: GRAHAS.map((g) => {
      const q = c.p[g], lord = LORDS[q.sign], s = st.find((t) => t.id === g)!, seven = sum?.planets.find((p) => p.g === g), mine = said.filter((l) => l.rule.kind in HEAD && ownerOf(l) === g), node = g === "Ra" || g === "Ke", span = spans.find((p) => p.lord === g && p.end > c.ms)!;
      const list = (f: (b: Graha) => boolean) => GRAHAS.filter(f).map((b) => L.graha[b]).join(", "), good = benefic(c, g), rules = housesRuled(c, g);
      return {
        id: g, name: L.graha[g], sa: L.verse(GRAHA_NAMES[g].sa === "Surya" ? "सूर्यः" : ({ Mo: "चन्द्रः", Ma: "मङ्गलः", Me: "बुधः", Ju: "गुरुः", Ve: "शुक्रः", Sa: "शनिः", Ra: "राहुः", Ke: "केतुः" } as Record<string, string>)[g]),
        place: `${x.deg(q.deg)} ${L.rashi[q.sign]}, ${th(q.house)} house`,
        facts: [
          ["Star", `${L.nak[q.nak]}, quarter ${x.n(q.pada)}, ruled by ${L.graha[q.nakLord]}`], ["Dignity", `${DIGNITY[q.dignity]}${lord === g ? "" : `; its host ${L.graha[lord]} is a ${TIE[compound(g, lord, c.signs) + 2]}${natural(g, lord) ? "" : ", neutral by nature"}`}`],
          ["For this chart", `${good ? "Gentle" : "Hard"} by nature; ${rules.length ? `rules the ${rules.map(th).join(" and ")}` : "rules no house"}; ${ROLE[lordship(c, g) ?? "neutral"]}`],
          ["With", list((b) => b !== g && signs[b] === signs[g]) || "no one"], ["Looked at by", list((b) => sees(b, g)) || "no one"], ["Looks at", `houses ${aspects(g).map((a) => ((q.house + a - 2) % 12) + 1).sort((a, b) => a - b).map((h) => x.n(h)).join(", ")}${list((b) => sees(g, b)) ? `; ${list((b) => sees(g, b))}` : ""}`],
          ["Movement", `${node ? "Always backward" : q.retro ? "Backward" : "Forward"}, ${x.n(Math.abs(q.speed).toFixed(3))}° a day; latitude ${x.n(Math.abs(q.lat).toFixed(2))}° ${q.lat < 0 ? "south" : "north"}${q.combust ? "; hidden in the Sun's light" : ""}`],
          ["States", [`${s.age.name} (${s.age.sense}): gives ${s.age.gives}`, `${s.waking.name} (${s.waking.sense})`, ...s.moods.map((m) => `${m.name} (${m.sense}), ${m.why}`), ...s.lajjita.map((m) => `${m.name} (${m.sense}), ${m.why}`)].join("; ").replace(/\b(Su|Mo|Ma|Me|Ju|Ve|Sa|Ra|Ke)\b/g, (k) => L.graha[k as Graha])],
          ["Great period", `${x.date(span.start)} to ${x.date(span.end)}, ages ${x.n(Math.max(0, Math.floor(x.age(span.start))))} to ${x.n(Math.floor(x.age(span.end)))}`],
        ],
        strength: seven ? { ratio: +seven.ratio.toFixed(2), rank: seven.rank, best: seven.best, worst: seven.worst, strong: seven.strong } : null, twenty: +vim[g].shodashavarga.points.toFixed(1), honour: dd.find((d) => d.id === g)!.schemes.dasha.name,
        strip: VARGAS.map((v) => { const sg = divisionOf(v.n, c.p[g].lon).sign; return [v.n, L.rashi[sg], signDignity(g, sg, c.signs)]; }),
        said: Object.entries(HEAD).map(([k, head]) => ({ head, lines: gather(x, mine.filter((l) => l.rule.kind === k), heard.rise) })).filter((h) => h.lines.length),
      };
    }) };
  },
};
/** Whose page a statement goes on: the planet it is about, which each rule names first. */
function ownerOf(l: Line): Graha | undefined { return l.by[0]; }
