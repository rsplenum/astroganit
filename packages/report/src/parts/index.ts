import type { Part } from "../part.ts";
import { bindus } from "./bindus.ts";
import { combinations } from "./combinations.ts";
import { concord } from "./concord.ts";
import { divisions } from "./divisions.ts";
import { fears } from "./fears.ts";
import { glance } from "./glance.ts";
import { patrika } from "./patrika.ts";
import { glossary } from "./glossary.ts";
import { hours } from "./hours.ts";
import { houses } from "./houses.ts";
import { jaimini } from "./jaimini.ts";
import { kp } from "./kp.ts";
import { lalkitab } from "./lalkitab.ts";
import { life } from "./life.ts";
import { method } from "./method.ts";
import { nadi } from "./nadi.ts";
import { pakshi } from "./pakshi.ts";
import { periods } from "./periods.ts";
import { planets } from "./planets.ts";
import { positions } from "./positions.ts";
import { reading } from "./reading.ts";
import { remedies } from "./remedies.ts";
import { signperiods } from "./signperiods.ts";
import { sky } from "./sky.ts";
import { states } from "./states.ts";
import { strength } from "./strength.ts";
import { ties } from "./ties.ts";
import { timing } from "./timing.ts";
import { told } from "./told.ts";
import { transits } from "./transits.ts";
import { wheels } from "./wheels.ts";
import { rounds } from "./rounds.ts";
import { working } from "./working.ts";
import { year } from "./year.ts";
/** In the order they are printed: one line each, so that two people can add a part at once. */
export const PARTS: Part[] = [
  // The person
  glance, patrika,
  reading,
  life,
  timing,
  hours,
  told,
  fears,
  remedies,
  // What the old books say
  concord,
  planets,
  combinations,
  // Where everything stands
  houses,
  sky,
  positions,
  ties,
  divisions,
  states,
  // How strong it is
  strength,
  bindus,
  // When
  periods,
  signperiods,
  transits,
  year,
  rounds,
  // Other schools
  jaimini,
  kp,
  lalkitab,
  nadi,
  pakshi,
  wheels,
  // How it was made
  working,
  method,
  glossary,
];
/** The short report, for a family. */
export const SHORT = PARTS.filter((p) => p.short).map((p) => p.id);
