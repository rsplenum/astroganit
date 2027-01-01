import type { Part } from "../part.ts";
import { combinations } from "./combinations.ts";
import { glance } from "./glance.ts";
import { life } from "./life.ts";
import { reading } from "./reading.ts";
/** In the order they are printed. */
export const PARTS: Part[] = [glance, reading, life, combinations];
/** The short report, for a family. */
export const SHORT = PARTS.filter((p) => p.short).map((p) => p.id);
