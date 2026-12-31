import { readFile } from "node:fs/promises";
import { Ephemeris } from "../src/ephemeris.ts";
export const eph = new Ephemeris((f) => readFile(new URL("../data/eph/" + f, import.meta.url)));
