import { GRAHAS, houseFrom, running, type Graha } from "@astroganit/engine";
import { atLeast, packed } from "../births.ts";
import { esc, table, type Ctx, type View } from "../view.ts";

type By = "asc" | "moon" | "sign";
/** Of the nine, those whose sign says more about the year of birth than about the person. */
const SLOW: Graha[] = ["Ju", "Sa", "Ra", "Ke"];
/** In what share of random births each planet falls in each of the twelve. */
async function usual(by: By): Promise<number[][]> {
  const d = await packed(), n = d.length / 11, out = GRAHAS.map(() => new Array<number>(12).fill(0)), sign = (v: number) => Math.floor((v / 65536) * 12);
  for (let i = 0; i < n; i++) { const at = i * 11, base = by === "sign" ? 0 : sign(d[by === "asc" ? at : at + 2]); for (let j = 0; j < 9; j++) out[j][(sign(d[at + 1 + j]) - base + 12) % 12] += 1 / n; }
  return out;
}
export const VIEW: View = {
  id: "many", name: "All your births", about: "", group: "Finding", size: "l", moves: true,
  options: [{ id: "as", name: "Show", of: [["list", "One line each"], ["asc", "Planets by house"], ["moon", "Planets by house from the Moon"], ["sign", "Planets by sign"]] }],
  async draw(x, o) {
    const all: Ctx[] = [x]; for (const k of x.others.slice(0, 500)) all.push(await x.once(`open:${k.id}`, () => x.open(k)));
    const as = o.as ?? "list", timed = all.filter((y) => !y.who.birth.unknown);
    if (as === "list") return `<p class="soft">${all.length} ${all.length === 1 ? "birth is" : "births are"} kept on this device. The periods are those at the needle.</p>` + table(["", "Ascendant", "Moon", "Star", "Sun", "Running", "Age"], [...all].sort((p, q) => p.who.name.localeCompare(q.who.name, undefined, { numeric: true })).map((y) => {
      const r = y.who.birth.unknown ? [] : running(y.maha, x.now, 2), age = Math.floor((x.now - y.c.ms) / (365.2425 * 864e5));
      return { mark: y === x, cells: [`<button type="button" class="go" data-open="${esc(y.who.id)}">${esc(y.who.name)}</button>`, y.who.birth.unknown ? "time not known" : `${esc(x.L.rashi[y.c.ascSign])} ${x.deg(y.c.asc % 30)}`, `${esc(x.L.rashi[y.c.p.Mo.sign])} ${x.deg(y.c.p.Mo.deg)}`, `${esc(x.L.nak[y.c.p.Mo.nak])} ${y.c.p.Mo.pada}`, esc(x.L.rashi[y.c.p.Su.sign]), r.map((p) => esc(x.L.graha[p.lord])).join(", "), age < 0 ? "" : age] };
    }));
    const by = as as By, list = by === "asc" ? timed : all, n = list.length, u = await usual(by); if (n < 2) return `<p class="soft">Keep more births first: press the name at the top of the page, then bring in a file or add one by one.</p>`;
    const count = GRAHAS.map((g) => { const row = new Array<number>(12).fill(0); for (const y of list) { const s = y.c.p[g].sign; row[by === "sign" ? s : houseFrom(by === "asc" ? y.c.ascSign : y.c.p.Mo.sign, s) - 1]++; } return row; });
    // Each cell is one try at standing out. What counts as beyond luck is set by how many tries there are.
    const fair = (i: number) => !(by === "sign" && SLOW.includes(GRAHAS[i])) && !(by === "moon" && GRAHAS[i] === "Mo"), cells = GRAHAS.reduce((s, _g, i) => s + (fair(i) ? 12 : 0), 0), top = Math.max(1, ...count.flat());
    const odd = GRAHAS.flatMap((g, i) => (fair(i) ? count[i].map((k, h) => ({ g, h, k, luck: atLeast(k, n, u[i][h]), want: u[i][h] * n })) : [])).sort((p, q) => p.luck - q.luck), real = odd.filter((q) => q.luck * cells < 0.05), head = (h: number) => (by === "sign" ? esc(x.L.rashi[h]) : String(h + 1));
    const where = (q: { g: Graha; h: number }) => `${esc(x.L.graha[q.g])} in ${by === "sign" ? esc(x.L.rashi[q.h]) : `house ${q.h + 1}`}`;
    return `<div class="verdict ${real.length ? "yes" : ""}"><p><b>${real.length ? `${real.map(where).join(", ")}: more often than luck allows.` : "Nothing stands out beyond luck."}</b></p><p>${n} births, set against 20,000 born at random. With ${cells} places to look at, one or two always look odd; only what would still be odd after allowing for that is named. ${n < 30 ? "Below thirty births, almost nothing can show itself." : ""}</p></div>
      <div class="scroll"><table class="fig heat"><thead><tr><th></th>${Array.from({ length: 12 }, (_, h) => `<th scope="col">${head(h)}</th>`).join("")}</tr></thead><tbody>${GRAHAS.map((g, i) => `<tr><th scope="row">${esc(x.L.graha[g])}</th>${count[i].map((k, h) => `<td style="--v:${Math.round((k / top) * 100)}%"${real.some((q) => q.g === g && q.h === h) ? ` class="odd"` : ""} title="${fair(i) ? `${(u[i][h] * n).toFixed(1)} expected` : "depends on the years of birth"}">${k || ""}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      <h3>The five oddest</h3>${table(["", "Yours", "Expected", "Luck alone gives this"], odd.slice(0, 5).map((q) => ({ cells: [where(q), q.k, q.want.toFixed(1), q.luck < 0.001 ? "under 1 time in 1,000" : `${q.luck >= 0.1 ? Math.round(q.luck * 100) : (q.luck * 100).toFixed(1)} times in 100`] })))}<p class="soft cap">${by === "sign" ? "Jupiter, Saturn, Rahu and Ketu stay in one sign for a year or more, so their signs follow the years your people were born in and are not judged. " : ""}Births that you chose for a reason, such as one family or one trade, are where this is worth asking.</p>`;
  },
  wire(el, x) { el.querySelectorAll<HTMLElement>("[data-open]").forEach((b) => b.addEventListener("click", () => x.show(b.dataset.open!))); },
};
