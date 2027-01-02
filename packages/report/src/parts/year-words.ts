export { TARAS as AS_TARAS, type TajikaYoga } from "../../../engine/src/deep/tajika.ts";
export const HOUSE = ["the self", "money and family", "courage, brothers and sisters", "home and mother", "children and learning", "rivals, debts and service", "the partner", "hidden things", "fortune and father", "work and standing", "income and friends", "spending and journeys"];
export const VERDICT: Record<string, [string, string]> = { yes: ["comes of itself", "good"], strained: ["comes with effort", "plain"], through: ["comes through a third person", "good"], broken: ["promised, then spoiled", "hard"], past: ["already passing", "plain"], none: ["no tie this year", "plain"] };

/** What the wheel of three flags says of a year, in one line. */
export const FLAGS: Record<"kind" | "hard" | "mixed" | "none", string> = { kind: "Only gentle planets touch the Moon: success, comfort and gain.", hard: "Only hard planets touch the Moon: a year to go gently.", mixed: "Gentle and hard planets both touch the Moon: the stronger of them sets the year.", none: "No planet touches the Moon: the wheel says nothing for or against the year." };
