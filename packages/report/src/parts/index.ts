import type { Part } from "../part.ts";
import { combinations } from "./combinations.ts";
import { concord } from "./concord.ts";
import { glance } from "./glance.ts";
import { life } from "./life.ts";
import { planets } from "./planets.ts";
import { reading } from "./reading.ts";
/** In the order they are printed: one line each, so that two people can add a part at once. */
export const PARTS: Part[] = [
  // The person
  glance,
  reading,
  life,
  // What the old books say
  concord,
  planets,
  combinations,
  // houses, birthday
  // Where everything stands: positions, points, divisions, states
  // How strong it is: strength, bindus
  // When: periods, signperiods, transits, year
  // Other schools: jaimini, kp, lalkitab, pakshi, wheels
  // How it was made: method, glossary
];
/** The short report, for a family. */
export const SHORT = PARTS.filter((p) => p.short).map((p) => p.id);
