/** The feared combinations, each reported with what causes it, what cancels it, and how firm it is. */
import { norm360 } from "./angle.ts";
import { aspectsSign, strongDignity, type Chart } from "./chart.ts";
import { GRAHAS, houseFrom, LORDS, NAK, SEVEN, SIGNS, type Graha } from "./zodiac.ts";

export interface Dosha { id: string; name: string; present: boolean; strength: "none" | "cancelled" | "mild" | "full"; because: string[]; relief: string[]; note: string }
const done = (d: Omit<Dosha, "strength" | "present">, raised: number): Dosha => {
  const strength = !raised ? "none" : d.relief.length >= 2 ? "cancelled" : d.relief.length === 1 || raised === 1 ? "mild" : "full";
  return { ...d, present: strength === "mild" || strength === "full", strength };
};

/** Mangal (Manglik) dosha: Mars in 1, 2, 4, 7, 8 or 12 from the ascendant, Moon or Venus. */
export function mangalDosha(c: Chart): Dosha {
  const m = c.p.Ma, houses = [1, 2, 4, 7, 8, 12], because: string[] = [], relief: string[] = [];
  const spots: [string, number][] = [["the ascendant", houseFrom(m.sign, c.ascSign)], ["the Moon", houseFrom(m.sign, c.signs.Mo)], ["Venus", houseFrom(m.sign, c.signs.Ve)]];
  let raised = 0;
  spots.forEach(([from, h], i) => { if (houses.includes(h)) { raised += i === 0 ? 2 : 1; because.push(`Mars is in house ${h} from ${from}`); } });
  if (raised) {
    if (strongDignity(m.dignity)) relief.push(`Mars is ${m.dignity === "own" ? "in its own sign" : m.dignity}, so it behaves`);
    const h = spots[0][1], s = m.sign;
    if ((h === 2 && [2, 5].includes(s)) || (h === 4 && [0, 7].includes(s)) || (h === 7 && [3, 9].includes(s)) || (h === 8 && [8, 11].includes(s)) || (h === 12 && [1, 6].includes(s)) || (h === 1 && s === 0))
      relief.push(`Mars in ${SIGNS[s].en} is a listed exception for house ${h}`);
    if (c.signs.Ju === s) relief.push("Jupiter sits with Mars");
    else if (aspectsSign(c, "Ju", s)) relief.push("Jupiter looks at Mars");
    if (c.signs.Mo === s) relief.push("the Moon sits with Mars");
  }
  return done({ id: "mangal", name: "Mangal dosha", because, relief, note: "Read for marriage. Counted from the ascendant alone, half of all charts have it; counted from all three points, nearly nine in ten do. So it is common, not a sentence." }, raised);
}

/** Kaal Sarp: all seven planets on one side of the Rahu-Ketu line. */
export function kaalSarp(c: Chart): Dosha {
  const from = SEVEN.map((g) => norm360(c.p[g].lon - c.p.Ra.lon)), ahead = from.every((x) => x < 180), behind = from.every((x) => x > 180);
  const TYPES = ["Anant", "Kulik", "Vasuki", "Shankhpal", "Padma", "Mahapadma", "Takshak", "Karkotak", "Shankhachud", "Ghatak", "Vishdhar", "Sheshnag"];
  const because = ahead || behind ? [`All seven planets lie between ${ahead ? "Rahu and Ketu" : "Ketu and Rahu"}`, `Rahu is in house ${c.p.Ra.house}: the ${TYPES[c.p.Ra.house - 1]} form`] : [];
  const relief = because.length && SEVEN.some((g) => c.signs[g] === c.signs.Ra || c.signs[g] === c.signs.Ke) ? ["A planet shares a sign with Rahu or Ketu, which loosens the hold"] : [];
  return done({ id: "kaalsarp", name: "Kaal Sarp yoga", because, relief, note: "Not found in Parashara, Varahamihira or the other classical texts; it is a modern addition. Weigh it lightly." }, because.length ? 2 : 0);
}

/** Gandanta: the last or first 3°20' where a water sign meets a fire sign. */
export function gandanta(c: Chart): Dosha {
  const edge = (lon: number) => { const x = norm360(lon) % 120; return x < NAK / 4 || x > 120 - NAK / 4; };
  const because: string[] = [];
  if (edge(c.p.Mo.lon)) because.push("The Moon is at the knot between a water and a fire sign");
  if (edge(c.asc)) because.push("The ascendant is at the knot between a water and a fire sign");
  return done({ id: "gandanta", name: "Gandanta", because, relief: [], note: "A tender starting point; tradition asks for care in infancy and gives a nakshatra observance." }, because.length * 2);
}

export function pitra(c: Chart): Dosha {
  const because: string[] = [], relief: string[] = [], ninth = (c.ascSign + 8) % 12, lord9 = LORDS[ninth];
  for (const n of ["Ra", "Ke"] as Graha[]) {
    if (c.signs[n] === c.signs.Su) because.push(`The Sun shares a sign with ${n === "Ra" ? "Rahu" : "Ketu"}`);
    if (c.signs[n] === ninth) because.push(`${n === "Ra" ? "Rahu" : "Ketu"} sits in the ninth house`);
  }
  if (because.length) {
    if (aspectsSign(c, "Ju", ninth) || c.signs.Ju === ninth) relief.push("Jupiter protects the ninth house");
    if (strongDignity(c.p[lord9].dignity)) relief.push("The ninth lord is strong");
  }
  return done({ id: "pitra", name: "Pitra dosha", because, relief, note: "Read as unfinished duty toward elders and ancestors. Remembrance and service are the customary answer." }, because.length);
}

export function grahan(c: Chart): Dosha {
  const because: string[] = [];
  for (const [g, n] of [["Su", "Sun"], ["Mo", "Moon"]] as const) for (const k of ["Ra", "Ke"] as const) {
    const gap = Math.abs(((c.p[g].lon - c.p[k].lon + 540) % 360) - 180);
    if (gap < 12) because.push(`The ${n} is ${gap.toFixed(1)}° from ${k === "Ra" ? "Rahu" : "Ketu"}`);
  }
  return done({ id: "grahan", name: "Grahan yoga", because, relief: because.length && c.signs.Ju === c.signs.Mo ? ["Jupiter is with the Moon"] : [], note: "Born near an eclipse line: the light concerned (will for the Sun, mind for the Moon) needs steadying." }, because.length * 2);
}
export function doshas(c: Chart): Dosha[] { return [mangalDosha(c), kaalSarp(c), pitra(c), grahan(c), gandanta(c)]; }
export { GRAHAS };
