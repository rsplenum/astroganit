/** Every pane there is. The names stand here so that the list can be shown without loading the panes. */
import type { View } from "../view.ts";
const v = (name: string, about: string, group: string, size: "s" | "m" | "l", load: () => Promise<{ VIEW: View }>) => ({ name, about, group, size, load: async () => (await load()).VIEW });
export const VIEWS = {
  chart: v("Chart", "Any of 300 divisions, from any point, with today's sky round it", "The chart", "s", () => import("./chart.ts")),
  positions: v("Positions", "Every planet to the minute, with its star, lord and state", "The chart", "m", () => import("./positions.ts")),
  sky: v("The sky over the birthplace", "The seen half and the unseen half, at birth or at the needle", "The chart", "l", () => import("./sky.ts")),
  divisions: v("All divisions", "The sixteen charts of Parashara side by side, coloured by strength", "The chart", "l", () => import("./divisions.ts")),
  steady: v("How sure is each chart", "How many minutes the birth time can be out before each chart changes", "The chart", "m", () => import("./steady.ts")),
  points: v("Special points", "Gulika, Hora Lagna, Yogi, arrows and shadows, and the nine groups of stars", "The chart", "m", () => import("./points.ts")),
  birthday: v("Day of birth", "The star, its marks, the hour and the sounds for a name", "The chart", "m", () => import("./birthday.ts")),
  running: v("Running now", "The periods running at the needle, six levels deep", "Time", "s", () => import("./running.ts")),
  periods: v("Periods", "58 systems, opened level by level", "Time", "m", () => import("./periods.ts")),
  told: v("Periods in the books", "What three old books say of the period at the needle, its parts, and those ahead", "Time", "l", () => import("./told.ts")),
  agree: v("Where the systems agree", "Every system asked about marriage, work, home and the rest at once", "Time", "l", () => import("./agree.ts")),
  annual: v("Annual chart", "The Tajika year at the needle: its lord, Muntha, yogas, periods and points", "Time", "l", () => import("./annual.ts")),
  transit: v("Sky at the needle", "Where the planets stand against this birth, and what blocks them", "Time", "m", () => import("./transit.ts")),
  strength: v("Strength", "Shadbala with every part shown, for planets and houses", "Strength", "m", () => import("./strength.ts")),
  bindus: v("Ashtakavarga", "Points by sign, before and after reduction, and who gave them", "Strength", "m", () => import("./bindus.ts")),
  jaimini: v("Jaimini", "Moving significators, images of houses, the soul's sign, argala", "Other schools", "m", () => import("./jaimini.ts")),
  kp: v("Krishnamurti", "Cusps, sub lords, who speaks for what, what is promised and when", "Other schools", "l", () => import("./kp.ts")),
  lalkitab: v("Lal Kitab", "The chart without signs, its debts, and all 120 year charts", "Other schools", "l", () => import("./lalkitab.ts")),
  pakshi: v("Pancha Pakshi", "The bird of this birth and its hours, day by day", "Other schools", "l", () => import("./pakshi.ts")),
  wheels: v("The old wheels", "Sarvatobhadra, the fort, the fires, and six more, with today's planets on them", "Other schools", "l", () => import("./wheels.ts")),
  siddhanta: v("Surya Siddhanta", "The sky as the old sums give it, beside the sky as it is", "Other schools", "l", () => import("./siddhanta.ts")),
  books: v("What the old books say", "Each verse that holds for this birth, with the facts that make it hold", "Reading", "l", () => import("./books.ts")),
  notes: v("Notes", "Your own words on this birth", "Reading", "s", () => import("./notes.ts")),
  rectify: v("Find the birth time", "Dates of things that happened, tested against every minute", "Finding", "l", () => import("./rectify.ts")),
  couple: v("Two people", "North and South side by side, one chart on the other, both lives on one line", "Finding", "l", () => import("./couple.ts")),
  question: v("A question", "Asked now: what four schools say, each by its own book, side by side", "Finding", "l", () => import("./question.ts")),
  ask: v("Ask the sky", "When did this happen, and when will it again", "Finding", "m", () => import("./ask.ts")),
  yoga: v("Make your own yoga", "Write a rule, see whether it holds here, and in how many births", "Finding", "m", () => import("./yoga.ts")),
} satisfies Record<string, { name: string; about: string; group: string; size: "s" | "m" | "l"; load: () => Promise<View> }>;
export type ViewId = keyof typeof VIEWS;
