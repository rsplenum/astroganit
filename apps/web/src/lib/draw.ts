/** The kundli as a drawing: the northern diamond, the southern square or the eastern cross of Bengal, Odisha and Assam. Pure string output. */
import { GRAHA_NAMES, GRAHAS, SIGNS, type Graha } from "@astroganit/engine";

export type Style = "north" | "south" | "east";
/** Names as the reader writes them; English letters when none are given. */
export interface Names { graha: (g: Graha) => string; tag: (g: Graha) => string; sign: (s: number) => string; cell: (s: number) => string; lagna: string; num: (n: number) => string }
const LATIN: Names = { graha: (g) => GRAHA_NAMES[g].en, tag: (g) => g, sign: (s) => SIGNS[s].en, cell: (s) => SIGNS[s].en.slice(0, 3), lagna: "Asc", num: String };
/** Signs for the ascendant and nine planets; `deg` and `retro` only for the main chart. */
export interface Drawing { asc: number; signs: Record<Graha, number>; deg?: Partial<Record<Graha, number>>; retro?: Partial<Record<Graha, boolean>> }

const N_CELL = ["200,0 300,100 200,200 100,100", "0,0 200,0 100,100", "0,0 100,100 0,200", "100,100 200,200 100,300 0,200", "0,200 100,300 0,400", "0,400 100,300 200,400", "200,200 300,300 200,400 100,300", "200,400 300,300 400,400", "400,200 400,400 300,300", "300,100 400,200 300,300 200,200", "400,0 400,200 300,100", "200,0 400,0 300,100"];
const N_MID = [[200, 92], [100, 34], [34, 102], [100, 192], [34, 302], [100, 372], [200, 292], [300, 372], [366, 302], [300, 192], [366, 102], [300, 34]];
const N_NUM = [[200, 184], [100, 86], [84, 104], [184, 204], [84, 304], [100, 324], [200, 222], [300, 324], [316, 304], [216, 204], [316, 104], [300, 86]];
/** Row and column of each sign in the fixed South Indian square. */
/** The eastern chart also fixes the signs: Aries in the middle of the top, the rest against the clock, two to each corner. */
const E_CELL = ["133,0 267,0 267,133 133,133", "0,0 133,0 133,133", "0,0 133,133 0,133", "0,133 133,133 133,267 0,267", "0,267 133,267 0,400", "133,267 133,400 0,400", "133,267 267,267 267,400 133,400", "267,267 400,400 267,400", "267,267 400,267 400,400", "267,133 400,133 400,267 267,267", "400,0 400,133 267,133", "267,0 400,0 267,133"];
const E_MID = [[200, 72], [92, 32], [30, 92], [66, 206], [30, 306], [92, 372], [200, 340], [308, 372], [370, 306], [334, 206], [370, 92], [308, 32]];
const E_NUM = [[200, 18], [26, 15], [18, 128], [66, 149], [18, 281], [26, 395], [200, 284], [374, 395], [378, 281], [334, 149], [378, 128], [374, 15]];
const S_AT = [[0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [3, 3], [3, 2], [3, 1], [3, 0], [2, 0], [1, 0], [0, 0]];

export function kundli(d: Drawing, style: Style, title: string, opts: { press?: boolean; draw?: boolean; names?: Names } = {}): string {
  const N = opts.names ?? LATIN;
  const inHouse = (h: number) => GRAHAS.filter((g) => d.signs[g] === (d.asc + h) % 12);
  const tag = (g: Graha) => N.tag(g) + (d.deg?.[g] === undefined ? "" : ` ${N.num(Math.floor(d.deg[g]!))}°`) + (d.retro?.[g] ? "<tspan font-size=\"70%\"> R</tspan>" : "");
  const names = (h: number) => inHouse(h).map(N.graha).join(", ") || "–";
  const cell = (h: number, shape: string) => (opts.press ? `<${shape} class="cell" data-house="${h + 1}" role="button" tabindex="0" aria-pressed="false" aria-label="${opts.names ? "" : "House "}${N.num(h + 1)}, ${N.sign((d.asc + h) % 12)}: ${names(h)}"/>` : "");
  /**
   * Lays planets inside a cell. A label is about 3.7 times as wide as its type is tall, so each shape gives the largest type that fits:
   * triangles on the sides take one column against the edge; the others go two to a row, longest rows where the cell is widest.
   */
  const stack = (list: Graha[], x: number, y: number, shape: "down" | "up" | "left" | "right" | "open" | "box") => {
    const k = list.length, one = shape === "left" || shape === "right", wide = shape === "down" || shape === "up", two = !one && k > (wide ? 1 : 3), rows = two ? Math.ceil(k / 2) : k, odd = two && k % 2 === 1;
    const size = Math.min(17, one ? 176 / (1.08 * k + 7.4) : wide ? (two ? 180 / (2.16 * (rows - (odd ? 1 : 0)) + 7.9) : 17) : two ? (shape === "box" ? 12 : 14) : shape === "box" ? 68 / k : 17), step = size * 1.08, gap = size * 2;
    const top = shape === "down" && two ? 10 + size / 2 + (k === 2 ? 8 : 0) : shape === "up" && two ? 390 - size / 2 - (k === 2 ? 8 : 0) - (rows - 1) * step : y - ((rows - 1) * step) / 2;
    return list.map((g, i) => {
      const at = odd && shape === "up" ? i + 1 : i, alone = odd && (shape === "up" ? i === 0 : i === k - 1), row = two ? Math.floor(at / 2) : i, edge = one && k > 1;
      return `<text class="graha" font-size="${size.toFixed(1)}" x="${(edge ? (shape === "left" ? 8 : 392) : two && !alone ? x + (at % 2 ? gap : -gap) : x).toFixed(1)}" y="${(top + row * step + size * 0.32).toFixed(1)}"${edge ? ` data-side="${shape}"` : ""}>${tag(g)}</text>`;
    }).join("");
  };
  let body = "";
  if (style === "north") {
    for (let h = 0; h < 12; h++) body += cell(h, `polygon points="${N_CELL[h]}"`);
    body += `<path class="frame" pathLength="1700" d="M2 2H398V398H2ZM2 2 398 398M398 2 2 398M200 2 398 200 200 398 2 200Z"/>`;
    for (let h = 0; h < 12; h++) {
      const [x, y] = N_MID[h], [a, b] = N_NUM[h];
      body += `<text class="sign" x="${a}" y="${b}">${N.num(((d.asc + h) % 12) + 1)}</text>` + stack(inHouse(h), x, y, h === 2 || h === 4 ? "left" : h === 8 || h === 10 ? "right" : h === 1 || h === 11 ? "down" : h === 5 || h === 7 ? "up" : "open");
    }
  } else if (style === "east") {
    for (let s = 0; s < 12; s++) body += cell((s - d.asc + 12) % 12, `polygon points="${E_CELL[s]}"`);
    body += `<path class="frame" pathLength="1700" d="M2 2H398V398H2ZM133 2V398M267 2V398M2 133H398M2 267H398M2 2 133 133M398 2 267 133M2 398 133 267M398 398 267 267"/>`;
    for (let s = 0; s < 12; s++) {
      const [x, y] = E_MID[s], [a, b] = E_NUM[s], h = (s - d.asc + 12) % 12, list = inHouse(h), corner = s % 3 !== 0, size = Math.min(15, (corner ? 62 : 84) / Math.max(1, corner ? Math.ceil(list.length / 2) : list.length)), two = corner && list.length > 1;
      body += `<text class="sign" x="${a}" y="${b}">${N.num(s + 1)}${h === 0 ? " " + N.lagna : ""}</text>` + list.map((g, i) => `<text class="graha" font-size="${(two ? Math.min(size, 11.5) : size).toFixed(1)}" x="${two ? x + (i % 2 ? 1 : -1) * (s % 3 === 1 ? 24 : 0) * (s > 5 ? -1 : 1) : x}" y="${(y + (two && s % 3 === 1 ? Math.floor(i / 2) : two ? i : i) * size * 1.1 - ((two && s % 3 === 1 ? Math.ceil(list.length / 2) : list.length) - 1) * size * 0.55 + 4).toFixed(1)}">${tag(g)}</text>`).join("");
    }
  } else {
    for (let s = 0; s < 12; s++) { const [r, c] = S_AT[s]; body += cell((s - d.asc + 12) % 12, `rect x="${c * 100}" y="${r * 100}" width="100" height="100"`); }
    body += `<path class="frame" pathLength="1700" d="M2 2H398V398H2ZM100 2V398M300 2V398M2 100H398M2 300H398M200 2V100M200 300V398M2 200H100M300 200H398"/>`;
    for (let s = 0; s < 12; s++) {
      const [r, c] = S_AT[s], x = c * 100 + 50, y = r * 100, h = (s - d.asc + 12) % 12;
      body += `<text class="sign" x="${x}" y="${y + 16}">${N.cell(s)}${h === 0 ? " " + N.lagna : ""}</text>` + stack(inHouse(h), x, y + 60, "box");
    }
  }
  return `<svg class="kundli${opts.draw ? " draw" : ""}" viewBox="0 0 400 400" role="${opts.press ? "group" : "img"}" aria-label="${title}">${body}</svg>`;
}
