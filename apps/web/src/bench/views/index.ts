/** Every pane there is. The names stand here so that the list can be shown without loading the panes. */
import type { View } from "../view.ts";
const v = (name: string, about: string, group: string, size: "s" | "m" | "l", load: () => Promise<{ VIEW: View }>) => ({ name, about, group, size, load: async () => (await load()).VIEW });
export const VIEWS = {
  chart: v("Chart", "Any of 300 divisions, from any point, with today's sky round it", "The chart", "s", () => import("./chart.ts")),
  positions: v("Positions", "Every planet to the minute, with its star, lord and state", "The chart", "m", () => import("./positions.ts")),
  divisions: v("All divisions", "The sixteen charts of Parashara side by side, coloured by strength", "The chart", "l", () => import("./divisions.ts")),
  steady: v("How sure is each chart", "How many minutes the birth time can be out before each chart changes", "The chart", "m", () => import("./steady.ts")),
  running: v("Running now", "The periods running at the needle, six levels deep", "Time", "s", () => import("./running.ts")),
  periods: v("Periods", "58 systems, opened level by level", "Time", "m", () => import("./periods.ts")),
  agree: v("Where the systems agree", "Every system asked about marriage, work, home and the rest at once", "Time", "l", () => import("./agree.ts")),
  transit: v("Sky at the needle", "Where the planets stand against this birth, and what blocks them", "Time", "m", () => import("./transit.ts")),
  strength: v("Strength", "Shadbala with every part shown, for planets and houses", "Strength", "m", () => import("./strength.ts")),
  bindus: v("Ashtakavarga", "Points by sign, before and after reduction, and who gave them", "Strength", "m", () => import("./bindus.ts")),
  books: v("What the old books say", "Each verse that holds for this birth, with the facts that make it hold", "Reading", "l", () => import("./books.ts")),
  notes: v("Notes", "Your own words on this birth", "Reading", "s", () => import("./notes.ts")),
  rectify: v("Find the birth time", "Dates of things that happened, tested against every minute", "Finding", "l", () => import("./rectify.ts")),
  ask: v("Ask the sky", "When did this happen, and when will it again", "Finding", "m", () => import("./ask.ts")),
  yoga: v("Make your own yoga", "Write a rule, see whether it holds here, and in how many births", "Finding", "m", () => import("./yoga.ts")),
} satisfies Record<string, { name: string; about: string; group: string; size: "s" | "m" | "l"; load: () => Promise<View> }>;
export type ViewId = keyof typeof VIEWS;
