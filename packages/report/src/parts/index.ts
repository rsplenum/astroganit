import type { Part } from "../part.ts";
import { glance } from "./glance.ts";
import { life } from "./life.ts";
/** In the order they are printed. */
export const PARTS: Part[] = [glance, life];
/** The short report, for a family. */
export const SHORT = PARTS.filter((p) => p.short).map((p) => p.id);
