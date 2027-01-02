/** What a verse says, written short: "- mind: Grief. || illness- health: Fever." is one piece for each subject, each with its tone, its subjects and, where it needs one, its warning. */
import { marked } from "./marks.ts";
import type { Grave, Topic } from "./rule.ts";
export type Tone = "good" | "hard" | "mixed";
/** What a verse says, without the place it speaks of. */
export interface Told { at: string; tone: Tone; grave?: Grave; topics: Topic[]; says: string }
const TONES: Record<string, Tone> = { "+": "good", "-": "hard", "~": "mixed" };
export const tell = (at: string, text: string): Told[] => text.split(" || ").map((x) => {
  const m = /^(death|illness|loss|conduct|birth|women)?([-+~]) ([a-z ]+): (.+)$/.exec(x.trim()); if (!m) throw new Error(`${at}: ${x}`);
  return marked<Told>({ at, tone: TONES[m[2]], ...(m[1] ? { grave: m[1] as Grave } : {}), topics: m[3].split(" ") as Topic[], says: m[4] });
});
