/** What the old books prescribe, as written, with nothing to sell. */
import { GRAHAS, type Graha } from "@astroganit/engine";
import { illPlaced, riteBirths, WORSHIP } from "../../../engine/src/deep/remedies.ts";
import quoted from "../../../words/meaning/quoted.json" with { type: "json" };
import type { Part } from "../part.ts";

export const remedies: Part = {
  id: "remedies", title: "What the books prescribe", sa: "ग्रहशान्तिः", short: true,
  lead: "For a planet that stands ill, Parashara's answer is worship: its mantra, its food shared, a gift. He asks for it by one's means, with whatever is at hand. Nothing in this report is for sale.",
  data(x) {
    const { c, L, eph } = x, ill = GRAHAS.filter((g) => illPlaced(c, g)), births = riteBirths(eph, c);
    return {
      rows: GRAHAS.map((g: Graha) => { const w = WORSHIP[g]; return { g, n: L.graha[g], ill: ill.includes(g), house: c.p[g].house, ...w, count: `${w.thousands},000` }; }),
      whole: GRAHAS.map((g) => ({ g, n: L.graha[g], ill: ill.includes(g), sa: L.verse(quoted[g].sa) + " ॥", at: quoted[g].at, en: quoted[g].en })), gift: { sa: L.verse(quoted.gift.sa) + " ॥", at: quoted.gift.at, en: quoted.gift.en },
      ill: ill.map((g) => L.graha[g]), here: births.filter((b) => b.here), not: births.filter((b) => !b.here).map((b) => [b.name, b.test, b.source]),
    };
  },
};
