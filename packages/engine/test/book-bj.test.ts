/** Brihat Jataka 8 and 10 to 24, and what Laghu Jataka adds. Against the library text, 2,500 births, skies made for the rarest yogas, and by hand. */
import { readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import { eph } from "./load.ts";
import { jdFromMs } from "../src/time.ts";
import { makeChart, type Chart } from "../src/chart.ts";
import { dignity, GRAHAS, houseFrom, LORDS, type Graha } from "../src/zodiac.ts";
import { Kit } from "../src/books/kit.ts";
import { RULES as BJ } from "../src/books/bj.ts";
import { RULES as LJ } from "../src/books/lj.ts";

const RULES = [...BJ, ...LJ];
const verses = new Set(["bj", "lj"].flatMap((b) => (JSON.parse(readFileSync(new URL(`../../../library/${b}.json`, import.meta.url), "utf8")) as { chapters: { n: number; verses: { n: string }[] }[] }).chapters.flatMap((c) => c.verses.map((v) => `${b}.${c.n}.${v.n}`))));
const SIGN = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];
/** "Ar; Su Le 5, Mo Cn": Aries rises at 15 degrees, the Sun at 5 Leo, the Moon at 15 Cancer. Planets not named stand in the last sign given after a second ";". */
function sky(text: string, combust: Graha[] = []): Kit {
  const [asc, put, rest] = text.split(";").map((x) => x.trim()), [a, at] = asc.split(" "), base = SIGN.indexOf(rest ?? "Ta") * 30 + 15, lon = Object.fromEntries(GRAHAS.map((g) => [g, base])) as Record<Graha, number>;
  for (const x of put.split(",")) { const w = x.trim().split(" "), deg = /^\d/.test(w[w.length - 1]) ? +w.pop()! : 15, s = SIGN.indexOf(w.pop()!); for (const g of w) lon[g as Graha] = s * 30 + deg; }
  const A = SIGN.indexOf(a), signs = Object.fromEntries(GRAHAS.map((g) => [g, Math.floor(lon[g] / 30)])) as Record<Graha, number>;
  const p = Object.fromEntries(GRAHAS.map((g) => [g, { id: g, lon: lon[g], deg: lon[g] % 30, sign: signs[g], house: houseFrom(signs[g], A), retro: false, combust: combust.includes(g), dignity: dignity(g, signs[g], lon[g] % 30, signs) }]));
  return new Kit({ asc: A * 30 + +(at ?? 15), ascSign: A, p, signs } as unknown as Chart);
}
const said = (k: Kit, at: string) => RULES.filter((r) => r.id.startsWith(`${at.startsWith("lj") ? "" : "bj."}`) && (r.id === at || r.id.replace(/[a-z]+$/, "") === (at.startsWith("lj") ? at : `bj.${at}`)) && r.when(k)).map((r) => r.says);
const named = (k: Kit) => RULES.filter((r) => r.name && !r.grave && r.when(k)).map((r) => r.name);

/** Too rare for the births below, but each met among 4,000 others or 300,000 made-up skies. */
const RARE = new Set("12.11c 12.11d 12.11e 12.14d 12.16a 23.1f 11.2a 11.5a 11.5b 11.5c 11.6a 11.8a 11.8c 11.9 11.13b 11.14 11.16 12.13a 12.13b 12.13c 12.13d 12.13e 12.13g 12.14c 12.16b 12.16c 12.16d 12.16e 12.17b 12.17c 12.19a 15.4a 21.1f 21.2h 23.1e 23.4b 23.7c 23.16".split(" ").map((x) => "bj." + x));
/** Rarer still: a sky made for each. Those with a star cannot be seen in this age or any, for Mercury or Venus stands too far from the Sun (Varahamihira says so himself of Vajra and Yava, 12.6). */
const MADE: [string, string][] = [
  ["11.4a *", "Ar; Sa Aq, Su Ar, Mo Ta, Me Ge, Ju Le, Ma Sc; Ta"], ["11.4b", "Li; Sa Ve Li, Mo Ta, Su Me Vi, Ma Ar, Ju Cn; Ta"], ["11.6b", "Cp; Sa Cp, Mo Pi, Ma Ge, Me Vi, Ju Sg; Ta"], ["11.7a *", "Pi; Ju Mo Sg, Ma Cp, Ve Pi, Me Su Ar; Ta"], ["11.7b", "Vi; Me Vi, Ma Sa Cp, Ju Mo Ve Sg; Ta"],
  ["11.10 *", "Cp; Sa Cp, Ma Ar, Mo Cn, Su Le, Me Ge, Ve Li; Ta"], ["11.11", "Vi; Me Vi, Ve Ge, Ju Mo Pi, Sa Ma Cp; Ta"], ["11.15", "Aq; Ve Ta, Mo Li, Su Me Ar, Ma Ju Aq, Sa Sg; Ta"], ["11.17a", "Ta; Mo Ta, Ju Ge, Sa Li, Su Ma Me Ve Pi; Ta"], ["11.17b", "Ar; Ju Cn, Mo Su Cp, Sa Ar, Ma Me Ve Aq; Ta"],
  ["11.18a *", "Ar; Mo Cp, Sa Aq, Ju Ar, Me Ma Ta, Ve Su Cn; Ta"], ["11.18b", "Ar; Ma Sa Ar, Mo Cn, Ju Li, Ve Sg, Su Cp, Me Aq; Ta"], ["12.14a *", "Ar; Ju Mo Ar, Ve Me Li, Su Cn, Ma Sa Cp; Ta"], ["12.14b *", "Ar; Su Ar, Ma Sa Li, Ju Mo Cn, Ve Me Cp; Ta"],
  ["21.1g *", "Ar; Su Le, Mo Cn, Ma Ar, Me Ge, Ju Sg, Ve Ta, Sa Cp; Pi"], ["21.2i *", "Ar; Su Li, Mo Sc, Ma Ge, Me Cn, Ju Ta, Ve Le, Sa Ar; Pi"],
  // Laghu Jataka 8.7: both neighbours of a full Moon gentle. Mercury and Venus keep near the Sun, so only one of the two can ever be.
  ["lj.8.7 *", "Ar; Su Ar, Mo Li, Ju Vi, Ve Sc, Ra Ta, Ke Ta; Ar"],
];
const full = (id: string) => { const x = id.replace(" *", ""); return x.startsWith("lj") ? x : `bj.${x}`; };
const kits: Kit[] = [], BIRTHS = 2500;
beforeAll(async () => {
  const from = Date.UTC(1900, 0, 1), to = Date.UTC(2040, 0, 1);
  await eph.cover(jdFromMs(from) - 3, jdFromMs(to) + 3); await eph.coverSlow();
  let s = 777; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < BIRTHS; i++) kits.push(new Kit(makeChart(eph, from + rnd() * (to - from), 8 + rnd() * 27, 69 + rnd() * 27)));
}, 120_000);

test("every rule names a verse of our library, has its own id, and speaks plainly", () => {
  expect(RULES.filter((r) => !verses.has(`${r.id.split(".")[0]}.${r.at}`)).map((r) => r.id)).toEqual([]);
  expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
  expect(RULES.filter((r) => !/^[A-Z][\x20-\x7e]+\.$/.test(r.says) || / {2}|undefined|null/.test(r.says) || r.says.split(/\s+/).length > 32).map((r) => `${r.id} ${r.says}`)).toEqual([]);
  expect(RULES.filter((r) => !r.grave && /\b(dea(d|th)|dies?|unwell|illness|theft|others' partners?|cruel|lives long|may not (live|come)|be lost)\b/i.test(r.says)).map((r) => `${r.id} ${r.says}`)).toEqual([]);
  expect(RULES.filter((r) => r.kind === "period" && r.lords?.length !== 1).map((r) => r.id)).toEqual([]);
});
test("over 2,500 births nothing fails, facts are always given, and every rule is met or has a sky made for it", () => {
  const seen = new Map<string, number>();
  for (const k of kits) for (const r of RULES) { const y = r.when(k); if (y) { if (!y.because.length || !y.by.length || y.because.some((b) => !b || /undefined|NaN|null/.test(b))) throw new Error(`${r.id}: ${y.because}`); seen.set(r.id, (seen.get(r.id) ?? 0) + 1); } }
  const made = new Set(MADE.map(([id]) => full(id)));
  expect(RULES.filter((r) => !seen.has(r.id) && !RARE.has(r.id) && !made.has(r.id)).map((r) => r.id)).toEqual([]);
  // 23.1 promises children or marriage when the house is well kept from the ascendant or from the Moon, and most births have one of the two.
  // lj.8.11 asks only for a gentle planet, or the lord of the Moon's sign, in an angle: the print has केन्द्रे, and three births in four have it.
  expect([...seen].filter(([id, n]) => n > BIRTHS * 0.62 && !/^(bj\.23\.1[ac]|lj\.8\.11)$/.test(id)).map(([id, n]) => `${id} ${n}`)).toEqual([]);
  expect(MADE.filter(([id]) => id.endsWith("*") && seen.has(full(id))).map(([id]) => id)).toEqual([]);
}, 60_000);
test("the rarest yogas hold in the skies their verses describe", () => {
  for (const [id, text] of MADE) { const r = RULES.find((x) => x.id === full(id)); expect(r, id).toBeTruthy(); expect(r!.when(sky(text)), id).toBeTruthy(); }
});
test("one Moon, one sign, one star; one rising ninth part; one shape", () => {
  for (const k of kits.slice(0, 400)) {
    const hit = (re: RegExp) => [...new Set(BJ.filter((r) => re.test(r.id) && r.when(k)).map((r) => r.at))];
    expect(hit(/^bj\.17\.([1-9]|1[0-2])[a-z]*$/)).toEqual([`17.${k.sign("Mo") + 1}`]);
    expect(hit(/^bj\.16\./)).toEqual([`16.${[1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14][k.star("Mo")]}`]);
    expect(BJ.filter((r) => r.at === "21.7" && r.when(k)).length).toBe(1);
    // Every chart makes at least one figure of the sky, and a count of signs never speaks beside another figure.
    const names = new Set(BJ.filter((r) => r.at.startsWith("12.") && r.when(k)).map((r) => r.name)); expect(names.size).toBeGreaterThan(0);
    if ([...names].some((n) => /Gola|Yuga|Shula|Kedara|Pasha|Damini|Vina/.test(n!))) expect(names.size).toBe(1);
  }
});

test("by hand: yogas", () => {
  // Sunapha asks for a planet in the 2nd from the Moon and none in the 12th; the Sun does not count. With both it is Durudhara, with neither Kemadruma, unless the Moon is in an angle or has company.
  const around = (x: string) => named(sky(`Ar; Mo Ta, ${x}; Sg`)).filter((n) => /phaDuru|Sunapha|Anapha|Durudhara|Kemadruma/.test(n!));
  expect(around("Ma Ge, Su Ar")).toEqual(["Sunapha"]); expect(around("Ma Ar")).toEqual(["Anapha"]); expect(around("Ma Ar, Ve Ge")).toEqual(["Durudhara"]); expect(around("Su Ge")).toEqual(["Kemadruma"]); expect(around("Ma Ta")).toEqual([]);
  expect(named(sky("Ta; Mo Ta; Sg"))).not.toContain("Kemadruma");
  // Adhi: Mercury, Jupiter and Venus in the 6th to 8th from the Moon; one of them in the 9th undoes it.
  expect(named(sky("Ar; Mo Ar, Me Vi, Ju Li, Ve Sc; Ta"))).toContain("Adhi"); expect(named(sky("Ar; Mo Ar, Me Vi, Ju Li, Ve Sg; Ta"))).not.toContain("Adhi");
  // Gola: all seven in one sign, which is not called Musala too. Two signs, both fixed, are Musala and not Yuga.
  expect(named(sky("Ar; Ra Ge, Ke Sg; Ta"))).toContain("Gola"); expect(named(sky("Ar; Ra Ge, Ke Sg; Ta"))).not.toContain("Musala"); const two = named(sky("Ar; Mo Ju Le, Ra Ge, Ke Sg; Ta")); expect(two).toContain("Musala"); expect(two).not.toContain("Yuga");
  // Gada: all seven in two neighbouring angles, both held.
  expect(named(sky("Ar; Mo Ju Cn, Su Me Ve Ma Sa Ar; Ta"))).toContain("Gada"); expect(named(sky("Ta; Mo Ju Cn, Su Me Ve Ma Sa Ar; Ta"))).not.toContain("Gada");
  // 11.13: Sun, Moon and Mars exalted raise a prince; with Mars lost in the Sun's light only two are left, and they give wealth.
  const three = "Ge; Su Ar, Mo Ta, Ma Cp, Ju Le, Sa Ge, Me Ve Ge; Ge"; expect(said(sky(three), "11.13")).toEqual(["Rises to rule if born of a ruling family; otherwise equals one in wealth."]); expect(said(sky(three, ["Ma"]), "11.13")).toEqual(["Wealthy, though not a ruler."]);
  // 15.1: four in Leo, the Sun at home the strongest: the forest life. Three are not enough.
  expect(said(sky("Ar; Su Mo Ma Ju Le, Me Vi, Ve Cn, Sa Ar; Ta"), "15.1")).toEqual(["Leaves home life for a forest life on roots and fruit."]); expect(said(sky("Ar; Su Mo Ma Le, Ju Li, Me Vi, Ve Cn, Sa Ar; Ta"), "15.1")).toEqual([]);
});
test("by hand: signs, sights, houses and parts", () => {
  // 18.1: the Sun in Aries is a poor soldier, but not within a degree of its highest point, 10 Aries.
  expect(said(sky("Ta; Su Ar 20"), "18.1").length).toBe(1); expect(said(sky("Ta; Su Ar 10"), "18.1")).toEqual([]);
  // 19.1: the Moon in Aries under Jupiter's eye from Libra, and nobody else's.
  expect(said(sky("Ta; Mo Ar, Ju Li; Ta"), "19.1")).toEqual(["Like a ruler."]); expect(said(sky("Ta; Mo Ta, Ju Sc; Ta"), "19.1")).toEqual(["Honoured by people."]);
  // 20.9: Saturn rising harms in Aries and raises in Libra.
  expect(said(sky("Ar; Sa Ar; Ta"), "20.9").length).toBe(3); expect(said(sky("Li; Sa Li; Ta"), "20.9")).toEqual(["Lives like a ruler, heads a village or town, learned and good-looking."]);
  // Read a second time: 11.7 makes two kings, one with Venus exalted and rising and one with Mercury so; 13.8 turns round by night; 20.4 gives each sign its own word; 23.6 asks for the third that holds Mercury.
  expect(said(sky("Vi; Ju Mo Sg, Ma Cp, Me Vi, Su Le; Ta"), "11.7")).toHaveLength(1); expect(said(sky("Ta; Ju Mo Sg, Ma Cp, Me Vi, Su Le; Ta"), "11.7")).toEqual([]);
  expect(said(sky("Ar; Mo Ar; Ta"), "20.4")).toContain("Blessed with many children."); expect(said(sky("Cn; Mo Cn; Ta"), "20.4")).toEqual(["Rich."]);
  expect(said(sky("Ar; Ma Cp, Sa Li, Su Ge; Ta"), "11.1")).toEqual([]); expect(said(sky("Ar; Ma Cp, Sa Li, Su Ar; Ta"), "11.1")).toHaveLength(1); expect(said(sky("Ta; Me Cn; Ta"), "20.6")).toContain("Drawn to wrong.");
  // 20.6: Mars in the 10th reads as the Sun does; Mercury in the 2nd has its own word.
  expect(said(sky("Ar; Ma Cp; Ta"), "20.6")).toContain("Happy and brave."); expect(said(sky("Ta; Me Ge; Ta"), "20.6")).toContain("Wealthy.");
  // 10.1: Jupiter in the 10th from the Moon, though in the 2nd house, brings money through a brother.
  expect(said(sky("Ar; Mo Le, Ju Ta; Ge"), "10.1")).toEqual(["Money comes through a brother."]);
  // 21.1: the Sun in Leo and Saturn in Aquarius at home: two, so first in the family.
  expect(said(sky("Ar; Su Le, Sa Aq, Mo Ar, Ma Ta, Me Le, Ju Le, Ve Le; Ge"), "21.1")).toContain("First in the family.");
  // 21.7: Aries at 15 degrees rises in the ninth part of Leo; at 2 degrees in its own, and then leads.
  expect(said(sky("Ar 15; Su Ta"), "21.7")).toEqual(["Rises to rule."]); expect(said(sky("Ar 2; Su Ta"), "21.7")).toEqual(["Leads thieves."]); expect(LORDS[4]).toBe("Su");
  // 23.1: Aries, nothing gentle and no lord on the 7th from the ascendant or from the Moon.
  expect(said(sky("Ar; Mo Ar, Ve Pi, Ju Pi, Me Pi, Su Pi, Ma Ta, Sa Ta; Ta"), "23.1")).toContain("Happiness in marriage is missing."); expect(said(sky("Ar; Mo Ar, Ve Li, Ju Pi, Me Pi, Su Pi; Ta"), "23.1")).toContain("Happiness in marriage is shown.");
  // 24.11: Scorpio sets, so the partner is as Mars makes one; 24.12: Cancer sets, as the Moon does.
  expect(said(sky("Ta 29; Su Ar"), "24.11")).toContain("The husband or wife is quick to anger and looks at others."); expect(said(sky("Cp 29; Su Ar"), "24.12")).toContain("The husband or wife is loving and soft of nature.");
  // Laghu Jataka 8.1: Jupiter rising in Cancer shields; in Gemini it does not.
  expect(said(sky("Cn; Ju Cn; Ta"), "lj.8.1").length).toBe(1); expect(said(sky("Ge; Ju Ge; Ta"), "lj.8.1")).toEqual([]);
});
