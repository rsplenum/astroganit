import { digit, NUMBER_LORD, numbers, yearNumber, type NameNumber } from "@astroganit/engine/deep/numbers.ts";
import { esc, table, type View } from "../view.ts";
export const VIEW: View = {
  id: "numbers", name: "Numbers", about: "", group: "Other schools", size: "m", moves: true,
  draw(x, o) {
    const at = new Date(x.c.ms + x.offset * 1000), now = new Date(x.now + x.offset * 1000), y = at.getUTCFullYear(), m = at.getUTCMonth() + 1, d = at.getUTCDate(), name = o.name ?? x.who.name, n = numbers(y, m, d, name), had = now.getUTCMonth() + 1 > m || (now.getUTCMonth() + 1 === m && now.getUTCDate() >= d), year = now.getUTCFullYear() - (had ? 0 : 1);
    const who = (k: number) => { const g = NUMBER_LORD[k]; return `${esc(x.L.graha[g.graha])}${g.graha === "Ra" || g.graha === "Ke" ? `; ${g.cheiro} in Cheiro` : ""}`; }, sum = (w: NameNumber) => `<div class="tiles">${w.letters.map((l) => `<span><b>${l.c}</b>${l.v}</span>`).join("")}</div>`;
    const rows: [string, number, string][] = [["Root number, from the day", n.birth, `${d}`], ["Fate number, from the whole date", n.fate, `${d}.${m}.${y}`], ...(n.name ? [["Name number", n.name.number, `${n.name.total}`] as [string, number, string]] : []), [`Number of the year from ${d}.${m}.${year}`, yearNumber(m, d, year), `${digit(d)} + ${digit(m)} + ${digit(year)}`]];
    return `<label class="label" for="nm">Name in Roman letters, as it is signed</label><input id="nm" class="field" value="${esc(name)}" autocomplete="off" />${n.name ? sum(n.name) : `<p class="soft">Type the name in Roman letters to count it.</p>`}
${table(["", "Number", "From", "Planet"], rows.map(([a, k, f]) => ({ cells: [a, `<b>${k}</b>`, f, who(k)] })))}
<p class="label">The digits of the date in the square of nine</p><div class="nine">${[4, 9, 2, 3, 5, 7, 8, 1, 6].map((k) => `<span${n.square[k - 1] ? "" : ' class="none"'}>${n.square[k - 1] ? String(k).repeat(n.square[k - 1]) : k}</span>`).join("")}</div>
<p class="cap">After Cheiro's Book of Numbers, 1926. This is a modern scheme: no old book of Jyotish has it, and it takes nothing from the sky. The square is the Chinese Lo Shu.</p>`;
  },
  wire(el, _x, o, set) { const i = el.querySelector<HTMLInputElement>("#nm"); i?.addEventListener("change", () => set({ ...o, name: i.value })); },
};
