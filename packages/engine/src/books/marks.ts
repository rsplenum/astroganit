/**
 * The last look at every rule before anyone reads it. Each book's own file marks its grave verses; this finds the ones a hand missed.
 *
 * 1. A line that speaks of illness or of harm to the body, and carries no mark, is marked `illness`, so the ordinary report leaves it out.
 *    One that says a person stays without children, or loses a partner, is marked `loss` in the same way.
 * 2. A line that speaks of anyone taking their own life is never laid against a person's chart, whatever is switched on. The library keeps the rule
 *    with its verse, because that is what the book says; nobody is told it about themselves.
 * 3. The same holds for what the books say of chastity and desire, of who fathered whom, and of a birth being low. A client could be harmed by it and no one is served.
 */
import type { Grave } from "./rule.ts";

export interface Line { says: string; tone: string; grave?: Grave }
const ILL = /\b(ill health|illness|illnesses|sick|sickness|sickly|unwell|disease|diseases|diseased|leprosy|fever|fevers|lame|crippled|paralysed|boils|ulcers|night-blind|deaf(?! to)|blind(?! in judgement)|indigestion|injuries|wounded|(?<!no )wounds(?! the father's heart)|a wound|hurt (?:to the (?:feet|body|eyes)|by (?:vehicles|fire|stones|blades|poison|weapons))|body is hurt|struck by a stone)\b/i;
const THREAT = /\b(danger|dangers|fear|fears|harm|trouble|troubled|torment|torments|pain|hurt|blows|mishaps|afraid|hostility|bitten)\b[^.;]*\b(weapons?|arms|snakes?|serpents?|poison|a fall|wild beasts|boils)\b/i;
const AWAY = /\b(no danger|no more fear|no fear|turned away|does not come|does not stay|goes away|cures?|thrown off|ends? in comfort|free (?:of|from)|freedom from|melt away|(?:is|are) destroyed|(?:illness|foes)[a-z ,]* (?:leave|go)\b|in battle|battlefield|sick with desire|the house is hurt|illness (?:suffer|give))/i;
export const ills = (r: Line) => !AWAY.test(r.says) && (THREAT.test(r.says) || (r.tone !== "good" && ILL.test(r.says)) || /\bwounded\b/i.test(r.says));
const ALONE = /\b(without (?:a child|children|(?:wife|partner|spouse) or children)|has no child(?:ren)?|(?:may )?have no children|grief over a wife)\b/i;
export const alone = (r: Line) => r.tone !== "good" && ALONE.test(r.says);
/** The same line, marked if it should have been. */
export const marked = <T extends Line>(r: T): T => (r.grave ? r : ills(r) ? { ...r, grave: "illness" as const } : alone(r) ? { ...r, grave: "loss" as const } : r);
/** Never told to anyone of themselves. */
export const unsaid = (r: Line) => (r.grave === "death" && /\b(own hand|own life|by hanging|noose|by a rope|suicide)\b/i.test(r.says)) || slur(r);
const SLUR = /\b(wife|wives|wom[ae]n|actress(?:es)?|(?:un)?faithful|unchaste|paramour|prostitutes?|courtesans?|adulterer|lust(?:ful)?|sexual|desires?|partners|another man(?:'s)?|other than the mother's|born of the lowest|fathers another|eunuch|low birth|affairs?|impotent|very passionate|loose (?:in|living|morals)|of loose morals|secret love|the union was)\b/i;
const PLAIN = /\b(other (?:men's|people's) wives|others' wives|another's wife|paramour|prostitutes?|courtesans?|adulterer|unfaithful|unchaste|bad wom[ae]n|low wom[ae]n|bad wife|lustful|own organ|low birth|(?:love|many) affairs|castes?|outcaste?|shudra|chandala)\b/i;
/** Chastity, desire, doubtful birth: kept with its verse, said to nobody. Lines on a woman's widowhood are `loss` or `death` and go by those marks. */
export const slur = (r: Line) => (r.grave === "conduct" || r.grave === "women" || r.grave === "birth") && SLUR.test(r.says) || PLAIN.test(r.says);
