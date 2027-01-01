/** The twelve houses on one page: everything that bears on each, side by side. */
import { binduSet } from "../../../engine/src/deep/bindus.ts";
import { bhavaBala, shadbalaLedger } from "../../../engine/src/deep/strength.ts";
import { padaTable } from "../../../engine/src/deep/jaimini-deep.ts";
import { aspects, benefic, GRAHAS, lordOf, type Graha } from "@astroganit/engine";
import { drawing, type Part } from "../part.ts";

const OF = ["Self, body, bearing", "Money, family, speech", "Courage, brothers and sisters, effort", "Home, mother, land, peace", "Children, learning, past merit", "Rivals, debts, service", "The partner, trade", "What is hidden, sudden turns, inheritance", "Fortune, father, teachers, faith", "Work, standing, duty", "Gains, friends, elder ones", "Spending, far places, release"];
const KARAKA: Graha[] = ["Su", "Ju", "Ma", "Mo", "Ju", "Ma", "Ve", "Sa", "Ju", "Me", "Ju", "Sa"];
export const houses: Part = {
  id: "houses", title: "The twelve houses", sa: "द्वादशभावाः",
  lead: "Each house holds a side of life. Its lord, its guests and those who look at it decide how that side goes.",
  data(x) {
    const { c, L } = x, led = x.day ? shadbalaLedger(c, x.day) : null, bb = x.day && led ? bhavaBala(c, x.day, led) : [], ratio = (g: Graha) => (led ? (led.planets as unknown as Record<string, { ratio: number } | undefined>)[g]?.ratio ?? null : null), av = binduSet(c).sarva, pad = padaTable(c);
    const rows = OF.map((of, i) => {
      const h = i + 1, sign = (c.ascSign + i) % 12, lord = lordOf(c, h), lp = c.p[lord], who = GRAHAS.filter((g) => c.p[g].house === h), see = GRAHAS.filter((g) => c.p[g].house !== h && aspects(g).includes(((sign - c.signs[g] + 12) % 12) + 1));
      const helps = [...who, ...see].filter((g) => benefic(c, g)), hurts = [...who, ...see].filter((g) => !benefic(c, g)), b = bb[i], good = (ratio(lord) ?? 1) >= 1, lh = lp.house;
      const marks = [[6, 8, 12].includes(lh) && h !== lh ? -1 : [1, 4, 5, 7, 9, 10, 11, 2].includes(lh) ? 1 : 0, good ? 1 : -1, Math.sign(helps.length - hurts.length), av[sign] >= 30 ? 1 : av[sign] < 25 ? -1 : 0, b ? (b.rank <= 4 ? 1 : b.rank >= 9 ? -1 : 0) : 0], sum = marks.reduce((p, q) => p + q, 0);
      return { h: x.n(h), of, sign: L.rashi[sign], lord: L.graha[lord], g: lord, lordAt: x.n(lh), ratio: ratio(lord), holds: who.map((g) => [L.graha[g], benefic(c, g)]), seen: see.map((g) => [L.tag[g], benefic(c, g)]), karaka: `${L.graha[KARAKA[i]]} in ${x.n(c.p[KARAKA[i]].house)}`, rupas: b ? x.n(b.rupas.toFixed(1)) : "", pts: av[sign], image: L.rashi[pad[i].sign], marks, sum };
    }), best = [...rows].sort((a, b) => b.sum - a.sum);
    return { chart: drawing(c.ascSign, c.signs, c), rows, best: best.filter((r) => r.sum === best[0].sum).map((r) => r.h), worst: best.filter((r) => r.sum === best[11].sum).map((r) => r.h), of: 5 };
  },
};
