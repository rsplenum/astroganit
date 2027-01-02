/** The old wheels as drawings. Every function gives back one SVG; text is set in the page's own letters, and nothing here works anything out. */
import { GRAHAS, type Graha } from "@astroganit/engine";
import { clashes, across, CHANNELS, channelOf, FROM_KRITTIKA, moonFire, SBC, sbcLine, sunFire, TORTOISE, type FortReading, type Movers, type SbcCell, type Strike, type WheelPlace } from "../../engine/src/deep/wheels.ts";
import { JOINED, type Flags } from "../../engine/src/deep/tripataki.ts";
import { star28 } from "../../engine/src/deep/transit.ts";
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** Each planet keeps one colour here, in the report and on the workbench. */
const HUE: Record<Graha, string> = { Su: "#ffc2a1", Mo: "#dbe5f4", Ma: "#f4a2a9", Me: "#b5ddb0", Ju: "#ffd95e", Ve: "#f6dcec", Sa: "#9aa4da", Ra: "#bdb7cc", Ke: "#dcc4a4" };

export interface Said { nak: (i: number) => string; rashi: string[]; short: Record<Graha, string>; birth: number }
const INK = "#1c1b5a", RULE = "#c8cbd8", PAPER = "#fff", BAD = "#c8102e", GOOD = "#14614a", SUN = "#f6b80a";
const svg = (w: number, h: number, body: string, label: string) => `<svg xmlns="http://www.w3.org/2000/svg" class="wheel" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}">${body}</svg>`;
const txt = (x: number, y: number, s: string, size = 11, o: { fill?: string; weight?: number; anchor?: string; turn?: number } = {}) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${o.anchor ?? "middle"}" fill="${o.fill ?? INK}"${o.weight ? ` font-weight="${o.weight}"` : ""}${o.turn ? ` transform="rotate(${o.turn} ${x} ${y})"` : ""}>${esc(s)}</text>`;
const line = (a: number, b: number, c: number, d: number, stroke = RULE, w = 1.2, dash = "") => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${stroke}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
const disc = (x: number, y: number, g: Graha, s: Said, r = 11) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${HUE[g]}" stroke="${INK}" stroke-width=".8"/>${txt(x, y + r * 0.36, s.short[g], r * 0.95, { weight: 700 })}`;
const byStar = (sky: Movers) => { const m = new Map<number, Graha[]>(); for (const g of GRAHAS) { const k = star28(sky[g].lon); m.set(k, [...(m.get(k) ?? []), g]); } return m; };
/** Planets set in a row about a point. */
const discs = (x: number, y: number, gs: Graha[] = [], s: Said, r = 10) => gs.map((g, i) => disc(x + (i - (gs.length - 1) / 2) * (r * 2 + 1), y, g, s, r)).join("");

/** Sarvatobhadra. The person's own squares are filled; every line struck today runs from its planet across the board. */
export function drawSbc(sky: Movers, strikes: Strike[], own: (c: SbcCell) => boolean, s: Said): string {
  const u = 62, at = byStar(sky), mid = (c: SbcCell) => [c.col * u + u / 2 + 1, c.row * u + u / 2 + 1];
  const FILL = { vowel: "#eef1f7", star: PAPER, letter: "#fdf4d3", sign: "#e3efe6", tithi: "#f9e2ec" } as const;
  const boxes: string[] = [], words: string[] = []; SBC.forEach((c) => { const [x, y] = mid(c), hit = strikes.find((k) => k.kind === c.kind && k.i === c.i), mine = own(c), name = c.kind === "star" ? s.nak(c.i) : c.kind === "sign" ? s.rashi[c.i] : c.text, size = c.kind === "star" ? 10.5 : c.kind === "sign" ? Math.min(11.5, 96 / name.length) : c.kind === "tithi" ? 12 : 16;
    boxes.push(`<rect x="${x - u / 2}" y="${y - u / 2}" width="${u}" height="${u}" fill="${mine ? SUN : FILL[c.kind]}" stroke="${hit ? (hit.harsh ? BAD : GOOD) : RULE}" stroke-width="${hit ? 3 : 1}"/>`); words.push(`${c.kind === "star" ? name.split(" ").map((w, i) => txt(x, y - u / 2 + 13 + i * 11, w, Math.min(size, 104 / w.length), { weight: mine ? 700 : 400 })).join("") : txt(x, y + size * 0.36, name, size, { weight: mine ? 700 : 400 })}`); });
  const lines = strikes.filter((k) => k.look !== "on").map((k) => { const from = SBC.find((c) => c.kind === "star" && c.i === star28(sky[k.graha].lon))!, all = sbcLine(from.i, k.look as "right"), [a, b] = mid(from), [c, d] = mid(all.at(-1)!); return line(a, b + 8, c, d, k.harsh ? BAD : GOOD, 2.4, k.harsh ? "" : "7 5"); });
  const moons = SBC.filter((c) => c.kind === "star" && at.has(c.i)).map((c) => { const [x, y] = mid(c), gs = at.get(c.i)!; return discs(x, y + 14, gs, s, gs.length > 3 ? 7 : gs.length > 2 ? 9 : 11); }).join("");
  return svg(u * 9 + 2, u * 9 + 2, `${boxes.join("")}<g opacity=".55">${[...new Set(lines)].join("")}</g>${words.join("")}${moons}`, "Sarvatobhadra, nine squares by nine");
}

/** The fort: three walls and four pillars, a star at each turn. */
export function drawFort(f: FortReading, sky: Movers, s: Said): string {
  const W = 560, M = W / 2, R = { outside: 232, wall: 162, inside: 98, pillar: 48 }, at = byStar(sky), walls = ([["outside", "#fff"], ["wall", "#fdf4d3"], ["inside", "#e3efe6"], ["pillar", "#fff"]] as const).map(([z, fill]) => `<rect x="${M - R[z]}" y="${M - R[z]}" width="${R[z] * 2}" height="${R[z] * 2}" fill="${fill}" stroke="${INK}" stroke-width="${z === "wall" ? 3 : 1.2}"/>`).join("");
  // Sides run east, south, west, north, and north is drawn at the top, so the first star stands at the north-east corner.
  const spot = (n: number, zone: keyof typeof R) => { const k = (n - 1) % 7, side = Math.floor((n - 1) / 7), r = R[zone], t = k < 3 ? -r : k === 3 ? 0 : zone === "outside" && k === 6 ? r * 0.62 : zone === "outside" ? r * 0.24 : r * 0.36, [x, y] = [r, t]; return [[M + x, M + y], [M - y, M + x], [M - x, M - y], [M + y, M - x]][side]; };
  const diag = [[1, -1], [1, 1], [-1, 1], [-1, -1]].map(([a, b]) => line(M + a * R.pillar, M + b * R.pillar, M + a * R.outside, M + b * R.outside, RULE)).join("");
  const stars = f.plan.map((p) => { const [x, y] = spot(p.n, p.zone), mine = p.star === s.birth, gs = at.get(p.star); return `<circle cx="${x}" cy="${y}" r="${mine ? 7 : 4}" fill="${mine ? SUN : INK}" stroke="${INK}"/>${txt(x, y - 9, s.nak(p.star), 10.5, { weight: mine ? 700 : 400 })}${gs ? discs(x, y + 15, gs, s, 9.5) : ""}`; }).join("");
  return svg(W, W, walls + diag + stars + txt(M, M + 4, "inside", 11, { fill: "#6b6a93" }), "The fort, with the birth star at its north-east gate");
}

const tone = (p: WheelPlace) => (p.part.grave ? "#3a3960" : p.part.good === null ? "#6b6a93" : p.part.good ? GOOD : BAD);
/** One star at the end of a line: dot, name, and who stands there. */
const mark = (x: number, y: number, p: WheelPlace, at: Map<number, Graha[]>, s: Said, out: [number, number]) => { const mine = p.star === s.birth, gs = at.get(p.star), anchor = out[0] > 0.3 ? "start" : out[0] < -0.3 ? "end" : "middle"; return `<circle cx="${x}" cy="${y}" r="${mine ? 8 : 4.2}" fill="${mine ? SUN : tone(p)}" stroke="${INK}" stroke-width="${mine ? 1.5 : 0}"/>${txt(x + out[0] * 13, y + out[1] * 15 + 4, s.nak(p.star), 10.5, { anchor, weight: mine ? 700 : 400 })}${gs ? discs(x - out[0] * 20, y - out[1] * 20, gs, s, 9) : ""}`; };

/** Surya Kalanala: three tridents above, horns beside them, six lines across, the Sun's star at the foot. */
export function drawSunFire(sky: Movers, s: Said): string {
  const W = 620, H = 600, at = byStar(sky), w = sunFire(star28(sky.Su.lon)), cx = W / 2, L = 190, top = 130, low = 470, pts: [number, number, [number, number]][] = [];
  const X = [cx - 92, cx, cx + 92], Y = [250, 300, 350];
  pts[0] = [cx, low + 40, [0, 1]]; pts[1] = [X[0], low + 40, [0, 1]]; pts[27] = [X[2], low + 40, [0, 1]];
  pts[2] = [cx - 150, low - 5, [-1, 0.3]]; pts[3] = [cx - L, low - 50, [-1, 0]]; Y.slice().reverse().forEach((y, i) => (pts[4 + i] = [cx - L - 15, y, [-1, 0]])); pts[7] = [cx - L, 205, [-1, 0]]; pts[8] = [cx - 172, 172, [-1, -0.2]]; pts[9] = [cx - 150, 134, [-1, -0.4]];
  X.forEach((x, i) => [-28, 0, 28].forEach((d, j) => (pts[10 + i * 3 + j] = [x + d, d ? top - 30 : top - 62, [0, -1]])));
  for (let n = 19; n < 27; n++) { const m = pts[28 - n]; pts[n] = [W - m[0], m[1], [-m[2][0], m[2][1]]]; }
  let b = X.map((x) => line(x, low + 40, x, top - 62, INK, 1.6) + `<path d="M${x - 28} ${top - 30}v14a28 16 0 0 0 56 0v-14" fill="none" stroke="${INK}" stroke-width="1.6"/>`).join("") + Y.map((y) => line(cx - L - 15, y, cx + L + 15, y, INK, 1.6)).join("");
  for (const i of [2, 3, 7, 8]) { const [x, y] = pts[i], m = i < 4 ? 350 : 250; b += line(x, y, X[0], m + (i < 4 ? 0 : 0), INK, 1.1) + line(W - x, y, X[2], m, INK, 1.1); }
  b += `<path d="M${X[0]} 215Q${cx - 140} 190 ${pts[9][0]} ${pts[9][1]}M${X[2]} 215Q${cx + 140} 190 ${W - pts[9][0]} ${pts[9][1]}" fill="none" stroke="${INK}" stroke-width="1.6"/>`;
  // Names on the nine prongs stand upright one above another so that they never meet.
  return svg(W, H, b + w.map((p, i) => { const [x, y, out] = pts[i], g = at.get(p.star), mine = p.star === s.birth; return i >= 10 && i <= 18 ? `<circle cx="${x}" cy="${y}" r="${mine ? 8 : 4.2}" fill="${mine ? SUN : tone(p)}"/><text transform="translate(${x + 3.5} ${y - 9}) rotate(-62)" font-size="10.5" fill="${INK}"${mine ? ' font-weight="700"' : ""}>${esc(s.nak(p.star))}</text>${g ? discs(x, y + 22, g, s, 9) : ""}` : i < 2 || i === 27 ? `<circle cx="${x}" cy="${y}" r="${mine ? 8 : 4.2}" fill="${mine ? SUN : tone(p)}"/><text transform="translate(${x - 3.5} ${y + 11}) rotate(62)" font-size="10.5" fill="${INK}"${mine ? ' font-weight="700"' : ""}>${esc(s.nak(p.star))}</text>${g ? discs(x, y - 15, g, s, 9) : ""}` : mark(x, y, p, at, s, out); }).join(""), "Surya Kalanala, three tridents over six lines");
}

/** Chandra Kalanala: the Moon's disc with a trident on each side, the day's star on the eastern one. */
export function drawMoonFire(sky: Movers, s: Said): string {
  const W = 600, M = W / 2, R = 150, at = byStar(sky), w = moonFire(star28(sky.Mo.lon)), polar = (deg: number, r: number): [number, number] => [M + r * Math.cos((deg * Math.PI) / 180), M + r * Math.sin((deg * Math.PI) / 180)];
  // East stands at the right, and the stars run on toward the south.
  const where = (i: number): [number, number] => { const q = Math.floor(((i + 1) % 28) / 7), k = (i + 1) % 7, base = q * 90; return k === 0 ? polar(base - 9, R + 62) : k === 1 ? polar(base, R + 82) : k === 2 ? polar(base + 9, R + 62) : k === 3 ? polar(base + 30, R + 22) : k === 4 ? polar(base + 30, R - 45) : k === 5 ? polar(base + 60, R - 45) : polar(base + 60, R + 22); };
  let b = `<circle cx="${M}" cy="${M}" r="${R}" fill="#eef1f7" stroke="${INK}" stroke-width="1.6"/>`;
  for (let q = 0; q < 4; q++) { const [x, y] = polar(q * 90, R + 82), [a, c] = polar(q * 90 - 9, R + 62), [d, e] = polar(q * 90 + 9, R + 62), [m, n] = polar(q * 90, R + 34); b += line(M, M, x, y, INK, 1.6) + `<path d="M${a} ${c}Q${m} ${n} ${d} ${e}" fill="none" stroke="${INK}" stroke-width="1.6"/>`; }
  return svg(W, W, b + w.map((p, i) => { const [x, y] = where(i), dx = (x - M) / 260, dy = (y - M) / 260, k = (i + 1) % 7; return mark(x, y, p, at, s, k === 4 || k === 5 ? [0, -0.9] : [dx, dy * 1.1]); }).join(""), "Chandra Kalanala, the Moon with four tridents");
}

/** Seven lines each way, or five with two across each corner: a star and the one it strikes. */
export function drawLines(lines: 7 | 5, sky: Movers, s: Said): string {
  const W = 600, M = W / 2, r = 190, at = byStar(sky), n = lines === 7 ? 7 : 5, step = (r * 2 * 0.86) / (n - 1), place = (k: number): [number, number, [number, number]] => {
    const side = Math.floor(k / 7), j = k % 7, out = ([[1, 0], [0, 1], [-1, 0], [0, -1]] as [number, number][])[side];
    if (lines === 5 && (j === 0 || j === 6)) { const d = r * 1.0, e = r * 0.72, near = j === 0 ? -1 : 1; const [x, y] = [d * 1.04, near * (e + 52)]; return [...turn(side, x, y), turnV(side, 0.9, near * 0.45)] as never; }
    return [...turn(side, r + 14, (lines === 7 ? j - 3 : j - 3) * step), out] as never; };
  const turn = (q: number, x: number, y: number): [number, number] => [[M + x, M + y], [M - y, M + x], [M - x, M - y], [M + y, M - x]][q] as [number, number], turnV = (q: number, x: number, y: number): [number, number] => [[x, y], [-y, x], [-x, -y], [y, -x]][q] as [number, number];
  const b = Array.from({ length: 28 }, (_, k) => k).filter((k) => FROM_KRITTIKA.indexOf(across(FROM_KRITTIKA[k], lines)) > k).map((k) => { const [x, y] = place(k), [c, d] = place(FROM_KRITTIKA.indexOf(across(FROM_KRITTIKA[k], lines))), hot = [FROM_KRITTIKA[k], across(FROM_KRITTIKA[k], lines)].includes(s.birth); return line(x, y, c, d, hot ? SUN : RULE, hot ? 4 : 1.4); }).join("");
  const star = FROM_KRITTIKA.map((st, k) => { const [x, y, out] = place(k), mine = st === s.birth, g = at.get(st), v = Math.abs(out[1]) > Math.abs(out[0]); return `<circle cx="${x}" cy="${y}" r="${mine ? 8 : 4.2}" fill="${mine ? SUN : INK}"/>${v ? `<text transform="translate(${x + 3} ${y + (out[1] > 0 ? 12 : -9)}) rotate(${out[1] > 0 ? 55 : -55})" font-size="10.5" fill="${INK}"${mine ? ' font-weight="700"' : ""}>${esc(s.nak(st))}</text>` : txt(x + Math.sign(out[0]) * 12, y + 4, s.nak(st), 10.5, { anchor: out[0] > 0 ? "start" : "end", weight: mine ? 700 : 400 })}${g ? discs(x - out[0] * 22, y - out[1] * 22, g, s, 9) : ""}`; }).join("");
  return svg(W, W, b + star, `${lines} lines each way`);
}

/** Sanghatta: a triangle, nine stars to a side, each joined to its mirror on the other two. Ashvini is at the top; the stars run down the right side, along the foot and up the left. */
export function drawClash(sky: Movers, s: Said, own: number): string {
  const W = 620, H = 590, A = [310, 78], B = [552, 497], C = [68, 497], at = new Map<number, Graha[]>(); for (const g of GRAHAS) { const k = Math.floor(sky[g].lon / (360 / 27)); at.set(k, [...(at.get(k) ?? []), g]); }
  const place = (k: number): [number, number] => { const [p, q] = ([[A, B], [B, C], [C, A]] as const)[Math.floor(k / 9)], f = ((k % 9) + 0.5) / 9; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; }, hot = new Set([own, ...clashes(own)]);
  let b = line(A[0], A[1], B[0], B[1], INK, 1.6) + line(B[0], B[1], C[0], C[1], INK, 1.6) + line(C[0], C[1], A[0], A[1], INK, 1.6), top = "";
  for (let k = 0; k < 27; k++) for (const j of clashes(k)) if (j > k) { const [x, y] = place(k), [u, v] = place(j), lit = k === own || j === own; (lit ? (t: string) => (top += t) : (t: string) => (b += t))(line(x, y, u, v, lit ? SUN : RULE, lit ? 4 : 1.3)); }
  b += top; for (let k = 0; k < 27; k++) {
    const [x, y] = place(k), side = Math.floor(k / 9), mine = k === own, gs = at.get(k) ?? [], name = s.nak(k), w = mine || hot.has(k) ? 700 : undefined; b += `<circle cx="${x}" cy="${y}" r="${mine ? 8 : 4.2}" fill="${mine ? SUN : INK}"/>`;
    if (side === 1) b += txt(x, y + 17, name, 10.5, { weight: w, anchor: "end", turn: -38 }) + gs.map((g, i) => disc(x, y - 19 - i * 21, g, s, 10)).join("");
    else { const d = side ? -1 : 1; b += txt(x + d * 13, y + 2, name, 10.5, { weight: w, anchor: side ? "end" : "start" }) + gs.map((g, i) => disc(x + d * (23 + i * 21), y - 19, g, s, 10)).join(""); }
  }
  return svg(W, H, b, "The wheel of nine triangles");
}

/** Sapta Nadi: the snake of stars through seven channels, south at the top as the book draws it. */
export function drawChannels(sky: Movers, s: Said): string {
  const W = 680, row = 52, at = byStar(sky), cols = [0, 1, 2, 3], H = row * 7 + 30, fill = ["#f7d9d5", "#fbe6dd", "#fdefd8", "#fff", "#e6eff8", "#d6e5f4", "#c3d8ef"];
  const body = CHANNELS.map((c, i) => `<rect x="0" y="${i * row}" width="${W}" height="${row}" fill="${fill[i]}"/>${txt(10, i * row + 22, c.name, 13, { anchor: "start", weight: 700 })}${txt(10, i * row + 39, c.text, 11, { anchor: "start", fill: "#55548a" })}`).join("");
  const stars = FROM_KRITTIKA.map((st, k) => { const c = cols[Math.floor(k / 7)], r = channelOf(st), x = 150 + c * 138, y = r * row + row / 2, mine = st === s.birth, g = at.get(st); return { x, y, t: `<circle cx="${x}" cy="${y}" r="${mine ? 8 : 4.2}" fill="${mine ? SUN : INK}"/>${txt(x + 10, y - 6, s.nak(st), 10.5, { anchor: "start", weight: mine ? 700 : 400 })}${g ? g.map((h, i) => disc(x + 20 + i * 20, y + 11, h, s, 9)).join("") : ""}` }; });
  const path = `<path d="M${stars.map((p) => `${p.x} ${p.y}`).join("L")}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`;
  return svg(W, H - 30, body + path + stars.map((p) => p.t).join(""), "Seven channels");
}

/** The tortoise of the land: nine shells, each holding three stars. */
export function drawTortoise(sky: Movers, s: Said, troubled: Map<string, Graha[]>): string {
  const u = 150, h = 96, grid: (typeof TORTOISE)[number][] = ["north-west", "north", "north-east", "west", "middle", "east", "south-west", "south", "south-east"], at = new Map<number, Graha[]>();
  for (const g of GRAHAS) { const k = Math.floor((((sky[g].lon % 360) + 360) % 360) / (360 / 27)); at.set(k, [...(at.get(k) ?? []), g]); }
  return svg(u * 3 + 2, h * 3 + 2, grid.map((part, i) => { const x = (i % 3) * u + 1, y = Math.floor(i / 3) * h + 1, k = TORTOISE.indexOf(part), stars = [0, 1, 2].map((j) => (2 + k * 3 + j) % 27), gs = stars.flatMap((z) => at.get(z) ?? []), bad = troubled.has(part); return `<rect x="${x}" y="${y}" width="${u}" height="${h}" fill="${bad ? "#fbe3e1" : PAPER}" stroke="${RULE}"/>${txt(x + 9, y + 18, part, 12, { anchor: "start", weight: 700, fill: bad ? BAD : INK })}${stars.map((z, j) => txt(x + 9, y + 36 + j * 14, s.nak(z), 10.5, { anchor: "start", weight: z === s.birth ? 700 : 400 })).join("")}${gs.map((g, j) => disc(x + u - 16 - (j % 2) * 23, y + h - 16 - Math.floor(j / 2) * 23, g, s, 10)).join("")}`; }).join(""), "The land as a tortoise");
}

export interface Word { x: number; y: number; size: number; anchor: string; fill: string; bold: boolean; turn: number; t: string }
/** A drawing with its words taken out, for the report: a PDF's picture reader breaks the joined letters of Tamil and its sisters, so the typesetter sets every word itself. */
export function apart(s: string): { svg: string; w: number; h: number; words: Word[] } {
  const words: Word[] = [], [, w, h] = /viewBox="0 0 (\S+) ([^"]+)"/.exec(s)!, get = (a: string, k: string) => new RegExp(` ${k}="([^"]*)"`).exec(a)?.[1];
  const svg = s.replace(/<text([^>]*)>([^<]*)<\/text>/g, (_, a: string, t: string) => {
    const mv = /translate\((\S+) ([^)]+)\)/.exec(a), turn = /rotate\((-?[\d.]+)/.exec(a);
    words.push({ x: +(mv?.[1] ?? get(a, "x")!), y: +(mv?.[2] ?? get(a, "y")!), size: +get(a, "font-size")!, anchor: get(a, "text-anchor") ?? "start", fill: get(a, "fill") ?? INK, bold: get(a, "font-weight") === "700", turn: turn ? +turn[1] : 0, t: t.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)) }); return "";
  });
  return { svg, w: +w, h: +h, words };
}

/** Tripataki: three lines up and three across, joined at the corners, a sign at each of the twelve ends. The Moon's lines are drawn over the rest. */
export function drawFlags(f: Flags, s: Omit<Said, "nak" | "birth">): string {
  const W = 560, M = W / 2, r = 168, k = 84;
  // From the top of the middle line, as the signs run: to the left, down, right and up.
  const spot: [number, number][] = [[0, -r], [-k, -r], [-r, -k], [-r, 0], [-r, k], [-k, r], [0, r], [k, r], [r, k], [r, 0], [r, -k], [k, -r]].map(([x, y]) => [M + x, M + y]);
  const moon = f.ends.indexOf(f.at.Mo), hit = (i: number) => f.strikes.filter((t) => f.ends.indexOf(f.at[t.graha]) === i);
  const lines = JOINED.flatMap((l, i) => l.filter((j) => j > i).map((j) => [i, j])).map(([i, j]) => { const own = i === moon || j === moon, who = own ? hit(i === moon ? j : i) : [], c = who.length ? (who.some((t) => !t.kind) ? (who.some((t) => t.kind) ? SUN : BAD) : GOOD) : own ? INK : RULE; return { own, t: line(...spot[i], ...spot[j], c, who.length ? 4 : own ? 2.2 : 1.4) }; });
  const poles = [11, 0, 1].map((i) => { const [x, y] = spot[i]; return `${line(x, y, x, y - 82, INK, 1.6)}<path d="M${x} ${y - 82}l26 8l-26 8z" fill="${i === 0 ? SUN : PAPER}" stroke="${INK}" stroke-width="1.4"/>`; }).join("");
  const ends = spot.map(([x, y], i) => {
    const gs = GRAHAS.filter((g) => f.at[g] === f.ends[i]), up = y < M - r + 1, down = y > M + r - 1, side = up ? 0 : down ? 0 : x < M ? -1 : 1, tx = x + side * 14, ty = up ? y - 8 : down ? y + 20 : y - 6, dx = (gs.length - 1) * 14.5;
    return `<circle cx="${x}" cy="${y}" r="5" fill="${i === moon ? SUN : INK}" stroke="${INK}"/>${txt(up ? x + 7 : tx, up ? y - 12 : ty, s.rashi[f.ends[i]], 15, { weight: i === 0 ? 700 : 400, anchor: up ? "start" : side ? (side < 0 ? "end" : "start") : "middle" })}${discs(side ? x + side * (28 + dx) : up ? x + 22 + dx : x, up ? y - 42 : down ? y + 42 : y + 15, gs, s as Said, 14)}`;
  }).join("");
  return svg(W, W, [...lines].sort((a, b) => +a.own - +b.own).map((l) => l.t).join("") + poles + ends, "Tripataki, the wheel of three flags");
}
