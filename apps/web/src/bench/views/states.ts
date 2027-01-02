import { GRAHAS } from "@astroganit/engine";
import { moonMoments, planetStates, shayanadi, shayanaNotes } from "@astroganit/engine/deep/states.ts";
import { esc, table, type View } from "../view.ts";
type Said = { text: string; grave?: true };
export const VIEW: View = {
  id: "states", name: "The state of each planet", about: "", group: "Strength", size: "l",
  options: [{ id: "as", name: "Show", of: [["", "Age, waking and mood"], ["doing", "The twelve doings"], ["moon", "The Moon's own moments"]] }],
  draw(x, o) {
    const c = x.c, n = (g: string) => esc(x.L.graha[g as "Su"]); let left = 0;
    const say = (t: Said) => (t.grave ? (left++, "") : esc(t.text)), note = () => (left ? `<p class="soft cap">${left} ${left === 1 ? "line speaks" : "lines speak"} of death, illness or disgrace, and ${left === 1 ? "is" : "are"} left out.</p>` : "");
    if (o.as === "moon") {
      const m = moonMoments(c), row = (name: string, t: Said & { number: number; of: number }) => ({ cells: [name, `${t.number} of ${t.of}`, say(t)] });
      return `<p>The Moon had crossed ${Math.round(m.gone * 100)} parts in a hundred of ${esc(x.L.nak[m.star])}.</p>` + table(["", "Which", "It gives"], [row("Doing", m.kriya), row("State", m.avastha), row("Hour", m.vela)]) + note();
    }
    if (o.as === "doing") {
      if (x.who.birth.unknown || !x.day) return `<p class="soft">This is counted from sunrise, so it needs the time of birth.</p>`;
      const s = shayanadi(c, { sunrise: c.jdUT < x.day.sunrise ? x.day.sunrise - 1 : x.day.sunrise, name: x.who.name }); if (!s) return `<p class="soft">The Sun does not rise here on that day.</p>`;
      const more = shayanaNotes(c, s).filter((t) => (t.grave ? (left++, false) : true));
      return table(["", "Doing", "", "How much of it", "It gives"], GRAHAS.map((g) => ({ cells: [n(g), s[g].name, esc(s[g].sense), s[g].sub ? esc(s[g].sub.gives) : "", say({ text: s[g].effect, grave: s[g].grave })] }))) + (more.length ? `<h4>What holds besides</h4><ul class="plain-list">${more.map((t) => `<li><b>${n(t.planet)}</b>: ${esc(t.text)}</li>`).join("")}</ul>` : "") + `<p class="cap">Brihat Parashara, chapter 45. How much of it is counted from the first sound of the name.</p>` + note();
    }
    const list = planetStates(c), held = (l: { name: string; sense: string; why: string; grave?: true }[]) => l.map((m) => `<span title="${esc(m.why)}">${m.name}, ${esc(m.sense)}</span>`).join("<br>") || "–";
    return table(["", "Age", "Gives", "Waking", "Gives", "Mood", "Pride and shame"], list.map((p) => ({ cells: [n(p.id), esc(p.age.sense), esc(p.age.gives), esc(p.waking.sense), esc(p.waking.gives), held(p.moods), held(p.lajjita)] }))) + `<p class="cap">Age by the degree in the sign, waking by whose sign it is, mood by strength and company. Brihat Parashara, chapter 45. Hold the pointer on a mood for its reason.</p>`;
  },
};
