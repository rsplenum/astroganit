/** Jataka Parijata of Vaidyanatha (fifteenth century), rule by rule. Chapters 4 to 8 are in jparijata-a.ts, 9 to 18 in jparijata-b.ts. */
import type { BookRule } from "./rule.ts";
import { bind } from "./jparijata-words.ts";
import { PART_A } from "./jparijata-a.ts";

export const RULES: BookRule[] = bind("jparijata", [...PART_A]);
