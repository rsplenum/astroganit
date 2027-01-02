/** Jataka Parijata of Vaidyanatha (fifteenth century), rule by rule. Chapters 4, 6 and 7 are in jparijata-a.ts; the rest is not written down yet. */
import type { BookRule } from "./rule.ts";
import { bind } from "./jparijata-words.ts";
import { PART_A } from "./jparijata-a.ts";

export const RULES: BookRule[] = bind("jparijata", [...PART_A]);
