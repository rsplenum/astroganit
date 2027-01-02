/** Every rule from every book, and what each says of one chart. Loaded only by the report, the workbench and the library: it is large. */
import type { Chart } from "../chart.ts";
import { Kit, type More, type Reason } from "./kit.ts";
import type { BookRule, Topic } from "./rule.ts";
export { BOOKS, TOPICS, type BookRule, type Grave, type Kind, type Topic } from "./rule.ts";
export { Kit, type More, type Reason } from "./kit.ts";

const LOAD: Record<string, () => Promise<{ RULES: BookRule[] }>> = {
  "bphs-yogas": () => import("./bphs-yogas.ts"),
  "bphs-periods": () => import("./bphs-periods.ts"),
  "laghup": () => import("./laghup.ts"),
  "saravali-yogas": () => import("./saravali-yogas.ts"),
  "saravali-signs": () => import("./saravali-signs.ts"),
  "phala": () => import("./phala.ts"),
  "jparijata": () => import("./jparijata.ts"),
  "jaimini": () => import("./jaimini.ts"),
  "custom": () => import("./custom.ts"),
};
let all: Promise<BookRule[]> | undefined;
/** All the rules, in the order of the books. */
export const everyRule = () => (all ??= Promise.all(Object.values(LOAD).map((f) => f())).then((m) => m.flatMap((x) => x.RULES)));
export interface Said { rule: BookRule; reason: Reason }
/** What the books say of this chart. Period rules answer for a planet's condition; `lords` tells whose period they belong to. */
export async function consult(c: Chart, more: More = {}): Promise<Said[]> {
  const k = new Kit(c, more), out: Said[] = [];
  for (const rule of await everyRule()) { const reason = rule.when(k); if (reason) out.push({ rule, reason }); }
  return out;
}
export const chapterOf = (r: BookRule) => r.at.split(".").slice(0, -1).join(".");
export const bookOf = (r: BookRule) => r.id.split(".")[0];
export const about = (said: Said[], t: Topic) => said.filter((s) => s.rule.topics.includes(t));
