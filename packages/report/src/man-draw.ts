/** The man of stars: a figure whose limbs hold the 27 stars in order. The limb the birth star falls on is lit and its star is gold. He faces us, so his right hand is on our left. */
import type { Graha } from "@astroganit/engine";
import { FIGURES, type Figure, type Limb } from "../../engine/src/deep/starman.ts";

const INK = "#1c1b5a", PALE = "#cfd0e3", PAPER = "#ffffff", TONE = { good: "#14614a", hard: "#b81a36", even: "#6a5acd" };
type Side = "l" | "r"; // as we see him
type Spot = [number, number];
/** Shapes, drawn from the back to the front; {c} is the colour. */
const P = (d: string) => `<path d="${d}" fill="{c}"/>`, mirror = (s: string) => `<g transform="matrix(-1 0 0 1 120 0)">${s}</g>`;
const PAIR: Record<string, string> = {
  thigh: P("M42.6 122.8Q54 122.6 59 130Q58.6 139 55.6 146.5L42.8 144.5Q40.4 133 42.6 122.8Z"), feet: P("M37.4 183L47.2 183L48 191.4Q48 194.6 44.6 194.6L27.4 194.6Q25.4 190.6 30.4 188.4Q35 186.6 37.4 183Z"), shanks: P("M42.4 155.2Q48 158.4 54 156.6Q55 166 47.4 181.4L38 181.4Q36.6 166 42.4 155.2Z"), knees: `<circle cx="48.9" cy="150.6" r="6.6" fill="{c}"/>`,
  arms: P("M30.6 67.4Q36 66.6 40.4 69.4Q38.4 79 31.4 88.4Q25.6 97 20.6 104.6L12 100.4Q15 91 21 82Q26.6 74 30.6 67.4Z"), hands: P("M10.8 102.6L19.6 106.8Q21.4 110.6 19 113.4L17.6 112Q17 120 13.4 126.4Q10.8 129 9.2 126Q6 128 6 123.6Q4.6 113.4 10.8 102.6Z"),
  shoulders: P("M44.6 53L44.6 67.6Q36 64.4 29.6 65.2Q29.4 57 36 54.4Q40 53 44.6 53Z"), ears: P("M43.4 18.4Q36.4 17.2 37.2 25Q38 33.6 43.8 33.6Z"),
};
const ONE: Record<string, string> = {
  throat: P("M52.6 46.4L67.4 46.4L69 52L51 52Z"), heart: P("M46 53.5L74 53.5L75.4 70Q75.2 77 73.4 83.4L46.6 83.4Q44.8 77 44.6 70Z"), belly: P("M46.9 84.9L73.1 84.9Q71.4 95 75 107.4L45 107.4Q48.6 95 46.9 84.9Z"), loins: P("M44.6 108.9L75.4 108.9Q77 114 77.4 121.3Q66 121.4 60 128.4Q54 121.4 42.6 121.3Q43 114 44.6 108.9Z"), navel: `<circle cx="60" cy="100" r="4.4" fill="{c}" stroke="${PAPER}" stroke-width="1.1"/>`,
  head: `<circle cx="60" cy="4.6" r="4.4" fill="{c}"/>${P("M44 21Q44.6 7.4 60 7.4Q75.4 7.4 76 21Z")}`, eyes: P("M44 22.4L76 22.4Q76.4 27 75.2 31.6L44.8 31.6Q43.6 27 44 22.4Z"), mouth: P("M45.2 33L74.8 33Q71.4 44 60 45.4Q48.6 44 45.2 33Z"),
};
/** Where stars sit in a limb, on our left; the other side is the mirror of it. */
const LEFT: Record<string, Spot[]> = {
  feet: [[42.6, 187.2], [32.8, 191.4], [44.4, 191.6], [38.4, 191]], shanks: [[47.6, 161], [45.2, 168.6], [42.8, 176]], knees: [[48.9, 150.6]], arms: [[34.2, 72], [25, 86], [17, 99.4]], "right arm": [[35, 71.4], [30.4, 79], [25.4, 86.4], [20.8, 93.6], [16.6, 100.4]],
  hands: [[12.6, 110.4], [11.4, 120]], hand4: [[13.4, 107.8], [9.8, 113], [14.6, 114.6], [11.2, 121]], hand5: [[13.4, 107.6], [9.6, 112.4], [14.8, 113.4], [9.4, 118], [12.4, 122.4]], shoulders: [[41, 59], [35, 61]], ears: [[40.8, 21.8], [40.2, 26.2], [41.4, 30.4]],
};
const FACE: Record<string, Spot[][]> = { // by how many stars there are
  head: [[[60, 12.6]], [], [[51.5, 15], [60, 10.6], [68.5, 15]], [[49.8, 16.4], [56.4, 11.2], [63.6, 11.2], [70.2, 16.4]], [[49, 17], [54, 11.6], [60, 15.6], [66, 11.6], [71, 17]]], eyes: [[], [[52.5, 26.4], [67.5, 26.4]], [[51.5, 26.4], [60, 24.8], [68.5, 26.4]]],
  mouth: [[[60, 38]], [[55, 37.4], [65, 37.4]], [[53, 36.8], [60, 40.6], [67, 36.8]]], throat: [[[60, 49]], [[57, 49], [63, 49]], [], [], [[54.6, 49.9], [57.3, 48.1], [60, 49.9], [62.7, 48.1], [65.4, 49.9]]],
  heart: [[], [[54, 66], [66, 66]], [[52, 63], [60, 72], [68, 63]], [], [[51.5, 61], [68.5, 61], [60, 68], [51.5, 75.6], [68.5, 75.6]], [[51.5, 60.4], [68.5, 60.4], [60, 65], [60, 74], [51.5, 77], [68.5, 77]]],
  belly: [[], [], [[52, 91], [68, 91], [60, 99]], [], [[52, 89.6], [68, 89.6], [60, 95], [53, 102], [67, 102]]], navel: [[[60, 100]]], loins: [[[60, 116]], [[55, 114.6], [65, 114.6]], [[53, 113.4], [60, 119.6], [67, 113.4]], [[51.6, 112.6], [57.4, 117.6], [62.6, 117.6], [68.4, 112.6]]],
};
const flip = ([x, y]: Spot): Spot => [120 - x, y];
/** The limb as shapes: which drawing, and which side. */
const drawn = (l: Limb): [string, Side[]] => (l === "right arm" ? ["arms", ["l"]] : l === "right hand" ? ["hands", ["l"]] : l === "left hand" ? ["hands", ["r"]] : l === "right foot" ? ["feet", ["l"]] : l === "left foot" ? ["feet", ["r"]] : [l, ["l", "r"]]);
function spots(l: Limb, n: number): Spot[] {
  if (FACE[l]) return FACE[l][n - 1];
  const [base, sides] = drawn(l), at = l === "right arm" ? LEFT["right arm"] : base === "hands" && sides.length === 1 ? LEFT[n > 4 ? "hand5" : "hand4"] : LEFT[base];
  if (sides.length === 1) return at.slice(0, n).map((p) => (sides[0] === "l" ? p : flip(p)));
  const first = Math.ceil(n / 2), own = base === "ears" && n === 5 ? [LEFT.ears, [LEFT.ears[0], LEFT.ears[2]]] : [at.slice(0, first), at.slice(0, n - first)];
  return [...own[0], ...own[1].map(flip)];
}
const star = (x: number, y: number, r: number) => `M${Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8, q = i % 2 ? r * 0.42 : r; return `${(x + q * Math.sin(a)).toFixed(2)} ${(y - q * Math.cos(a)).toFixed(2)}`; }).join("L")}Z`;
export function drawMan(f: Figure, label: string): string {
  const laid = FIGURES[f.graha], used = new Map<string, string>(); // shape and side to colour
  laid.forEach((l, i) => { const [b, sides] = drawn(l.limb); for (const s of FACE[l.limb] ? ["l" as Side] : sides) used.set(b + s, i === f.at ? TONE[l.tone] : INK); });
  const col = (k: string, s: Side) => used.get(k + s) ?? PALE, fill = (t: string, c: string) => t.replaceAll("{c}", c);
  // An arm drawn for its hand only, and a trunk part no star is laid on, stay pale.
  let s = ""; for (const k of ["thigh", "feet", "shanks", "knees", "arms", "hands", "shoulders", "ears"]) s += fill(PAIR[k], col(k, "l")) + mirror(fill(PAIR[k], col(k, "r")));
  for (const k of ["throat", "heart", "belly", "loins", "head", "eyes", "mouth"]) s += fill(ONE[k], col(k, "l"));
  if (used.has("navell")) s += fill(ONE.navel, col("navel", "l"));
  let gold: Spot = [0, 0]; laid.forEach((l, i) => spots(l.limb, l.stars).forEach((p, k) => { if (i === f.at && k === f.within) gold = p; else s += `<circle cx="${p[0]}" cy="${p[1]}" r="1.35" fill="${PAPER}"/>`; }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -1 120 198" width="120" height="198" role="img" aria-label="${label.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)}">${s}<path d="${star(gold[0], gold[1], 6.2)}" fill="#f5b90a" stroke="${PAPER}" stroke-width="0.9"/></svg>`;
}
/** Every limb of every figure has a place for each of its stars. */
export const placed = () => (Object.keys(FIGURES) as Graha[]).flatMap((g) => FIGURES[g].filter((l) => (spots(l.limb, l.stars) ?? []).length !== l.stars).map((l) => `${g} ${l.limb} ${l.stars}`));
