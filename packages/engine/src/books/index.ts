/** Every rule from every book, and what each says of one chart. Loaded only by the report, the workbench and the library: it is large. */
import type { Graha } from "../zodiac.ts";
import type { Chart } from "../chart.ts";
import { Kit, type More, type Reason } from "./kit.ts";
import { marked, unsaid } from "./marks.ts";
import type { BookRule, Topic } from "./rule.ts";
export { BOOKS, TOPICS, type BookRule, type Grave, type Kind, type Topic } from "./rule.ts";
export { Kit, type More, type Reason } from "./kit.ts";

const LOAD: Record<string, () => Promise<{ RULES: BookRule[] }>> = {
  "bphs-yogas": () => import("./bphs-yogas.ts"),
  "bphs-houses": () => import("./bphs-houses.ts"),
  "bphs-periods": () => import("./bphs-periods.ts"),
  "laghup": () => import("./laghup.ts"),
  "bj": () => import("./bj.ts"),
  "lj": () => import("./lj.ts"),
  "saravali-yogas": () => import("./saravali-yogas.ts"),
  "saravali-signs": () => import("./saravali-signs.ts"),
  "phala": () => import("./phala.ts"),
  "phala-periods": () => import("./phala-periods.ts"),
  "jparijata": () => import("./jparijata.ts"),
  "jaimini": () => import("./jaimini.ts"),
  "bhavartha": () => import("./bhavartha.ts"),
  "chamatkar": () => import("./chamatkar.ts"),
  "bhrigu": () => import("./bhrigu.ts"),
  "uttarak": () => import("./uttarak.ts"),
  "horasara": () => import("./horasara.ts"),
  "jtattva": () => import("./jtattva.ts"),
  "jbharana": () => import("./jabharana.ts"),
  "sarvartha": () => import("./sarvartha.ts"),
  "mansagari": () => import("./mansagari.ts"),
  "prasna": () => import("./prasna.ts"),
  "custom": () => import("./custom.ts"),
};
let all: Promise<BookRule[]> | undefined;
/** All the rules, in the order of the books. */
export const everyRule = () => (all ??= Promise.all(Object.values(LOAD).map((f) => f())).then((m) => m.flatMap((x) => x.RULES).map(marked)));
export interface Said { rule: BookRule; reason: Reason }
/** What the books say of this chart. Period rules answer for a planet's condition; `lords` tells whose period they belong to. */
export async function consult(c: Chart, more: More = {}): Promise<Said[]> {
  const k = new Kit(c, more), out: Said[] = [];
  for (const rule of await everyRule()) { if (unsaid(rule)) continue; const reason = rule.when(k); if (reason) out.push({ rule, reason }); }
  return out;
}
export const chapterOf = (r: BookRule) => r.at.split(".").slice(0, -1).join(".");
/** Of what holds for this chart, what the books say of one period: the lords of the chain running then, longest first. `level` picks the main period, its part, or the part's part. */
export const during = (all: Said[], chain: Graha[], level?: 1 | 2 | 3): Said[] => all.filter(({ rule: r }) => r.kind === "period" && r.lords && (!level || r.lords.length === level) && r.lords.length <= chain.length && r.lords.every((g, i) => g === chain[i]));
export const bookOf = (r: BookRule) => r.id.split(".")[0];
export const about = (said: Said[], t: Topic) => said.filter((s) => s.rule.topics.includes(t));
