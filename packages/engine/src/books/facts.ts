/**
 * Conditions written as short lines, so a page of rules reads like the verses it comes from. Every clause gives its own evidence.
 *   "L5 in bad; Ke Me in 5"          the 5th lord in the 6th, 8th or 12th, and Ketu and Mercury both in the 5th
 *   "L1 in 1 | L1 in 5; L1 seen Ju"  either of two; and Jupiter looks at the 1st lord
 * Who: a planet (Su to Ke), a house's lord (L5), a house (H5), the ascendant (As). Several: each of them. With a stroke (Me/Ju/Ve): any one.
 * What: in HOUSES [from WHO]; with, seen, touch (joined or seen), lone, unseen, untouch BY WHOM; sign SIGNS; nav SIGNS; host WHO; navhost WHO; or one word of condition.
 * By whom: planets and lords must all do it; of soft (gentle) or hard planets one is enough. "only soft" after seen or with lets no other planet do it.
 * A node counts where it stands and is given no sight. A planet is never with itself.
 */
import { aspects } from "../chart.ts";
import { EXALT, GRAHAS, ORDINAL, SEVEN, SIGNS, LORDS, mod, yes, type Graha, type Kit } from "./kit.ts";
import { scribe, type Extra, type When } from "./phala.ts";
import type { BookId, Kind } from "./rule.ts";

export interface Fact { text: string; by: Graha[] }
export type Found = Fact | null | false | undefined;
export type Part = string | ((k: Kit) => Found);
export const say = (is: unknown, text: string, ...by: Graha[]): Found => !!is && { text, by };

interface Who { g?: Graha; s: number; label: string; place: string }
const SIGN = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];
const HOUSES: Record<string, number[]> = { angle: [1, 4, 7, 10], trine: [1, 5, 9], bad: [6, 8, 12], good: [1, 2, 4, 5, 7, 9, 10, 11], rise: [3, 6, 10, 11], next: [2, 5, 8, 11], last: [3, 6, 9, 12] };
const who = (t: string): ((k: Kit) => Who) => {
  if (t === "As") return (k) => ({ s: k.sign("As"), label: "the ascendant", place: `${k.signName(k.sign("As"))} rises` });
  if ((GRAHAS as string[]).includes(t)) { const g = t as Graha; return (k) => ({ g, s: k.sign(g), label: k.name(g), place: k.put(g) }); }
  const m = /^([LH])(\d+)$/.exec(t), n = m ? +m[2] : 0;
  if (!m || n < 1 || n > 12) throw new Error(`who is "${t}"?`);
  return m[1] === "H" ? (k) => ({ s: k.at(n), label: `house ${n}`, place: `house ${n} is ${k.signName(k.at(n))}` }) : (k) => { const g = k.lord(n); return { g, s: k.sign(g), label: `the ${ORDINAL[n]} lord, ${k.name(g)},`, place: k.putLord(n) }; };
};
const deep = (k: Kit, g: Graha) => k.exalted(g) && Math.abs(k.deg(g) - EXALT[g][1]) <= 1;
const STATE: Record<string, [(k: Kit, g: Graha) => boolean, string]> = {
  strong: [(k, g) => k.strong(g) && !k.combust(g), "is exalted or at home"], able: [(k, g) => k.able(g), "is strong"], weak: [(k, g) => k.unable(g), "is without strength"], exalted: [(k, g) => k.exalted(g), "is exalted"],
  deep: [deep, "is within a degree of its highest point"], fallen: [(k, g) => k.fallen(g), "is in its fall"], own: [(k, g) => k.own(g), "is at home"], high: [(k, g) => k.exalted(g) || k.own(g), "is exalted or at home"], combust: [(k, g) => k.combust(g), "is lost in the Sun's light"],
  foe: [(k, g) => k.inFoeSign(g), "is in a foe's sign"], friend: [(k, g) => k.befriended(g), "is in a friend's sign"], soft: [(k, g) => k.soft(g), "is gentle in this chart"], hard: [(k, g) => k.hard(g), "is hard in this chart"],
  navown: [(k, g) => k.navOwn(g), "is at home in the ninth-part chart"], navhigh: [(k, g) => k.navExalted(g), "is exalted in the ninth-part chart"], navfallen: [(k, g) => k.navFallen(g), "is in its fall in the ninth-part chart"],
};
const WORD: Record<string, [(s: number) => boolean, string]> = { movable: [(s) => s % 3 === 0, "a movable sign"], fixed: [(s) => s % 3 === 1, "a fixed sign"], dual: [(s) => s % 3 === 2, "a dual sign"], odd: [(s) => s % 2 === 0, "an odd sign"], even: [(s) => s % 2 === 1, "an even sign"] };
const VERB = new Set(["in", "with", "seen", "touch", "lone", "unseen", "untouch", "sign", "nav", "host", "navhost", "vargottama", ...Object.keys(STATE), ...Object.keys(WORD)]);

/** The planets that join or look at a sign, themselves apart. */
const near = (k: Kit, w: Who, how: "with" | "seen" | "touch", among: Graha[]) => among.filter((g) => g !== w.g && ((how !== "seen" && k.sign(g) === w.s) || (how !== "with" && SEVEN.includes(g) && aspects(g).includes(mod(w.s - k.sign(g), 12) + 1))));
const SAY = { with: "joined by", seen: "seen by", touch: "joined or seen by" } as const;
type Test = (k: Kit, w: Who) => Found;

function verb(v: string, rest: string[]): Test {
  if (STATE[v]) return (k, w) => say(w.g && STATE[v][0](k, w.g), `${w.label} ${STATE[v][1]}${STATE[v][1].endsWith("chart") ? "" : ` in ${k.signName(w.s)}`}`, ...(w.g ? [w.g] : []));
  if (WORD[v]) return (k, w) => say(WORD[v][0](w.s), `${w.label} ${w.g ? "is in" : "is"} ${k.signName(w.s)}, ${WORD[v][1]}`, ...(w.g ? [w.g] : []));
  if (v === "vargottama") return (k, w) => say(k.vargottama(w.g ?? "As"), `${w.label} holds ${k.signName(w.s)} in the ninth-part chart too`, ...(w.g ? [w.g] : []));
  if (v === "sign" || v === "nav") {
    const list = rest.map((x) => { const i = SIGN.indexOf(x); if (i < 0) throw new Error(`what sign is "${x}"?`); return i; });
    return (k, w) => { const s = v === "sign" ? w.s : k.nav(w.g ?? "As"); return say(list.includes(s), v === "sign" ? w.place : `${w.label} is in ${k.signName(s)} in the ninth-part chart`, ...(w.g ? [w.g] : [])); };
  }
  if (v === "in") {
    const i = rest.indexOf("from"), list = (i < 0 ? rest : rest.slice(0, i)).flatMap((x) => HOUSES[x] ?? [+x]), from = i < 0 ? null : who(rest[i + 1]);
    if (!list.length || list.some((n) => !(n >= 1 && n <= 12))) throw new Error(`which houses are "${rest.join(" ")}"?`);
    return (k, w) => { const f = from?.(k), h = mod(w.s - (f ? f.s : k.sign("As")), 12) + 1; return say(list.includes(h), f ? `${w.label} is in house ${h} from ${f.label.replace(/,$/, "")}` : w.place, ...(w.g ? [w.g] : []), ...(f?.g ? [f.g] : [])); };
  }
  const only = rest[0] === "only", args = only ? rest.slice(1) : rest, kind = args.find((x) => x === "soft" || x === "hard"), others = args.filter((x) => x !== kind).map((x) => x.split("/").map(who));
  if (!args.length) throw new Error(`${v} by whom?`);
  if (v === "host" || v === "navhost") return (k, w) => { const s = v === "host" ? w.s : k.nav(w.g ?? "As"), l = LORDS[s]; return say((kind && (kind === "soft" ? k.soft(l) : k.hard(l))) || others.some((o) => o.some((x) => x(k).g === l)), `${w.label} ${w.g ? "is in" : "is"} ${k.signName(s)}${v === "host" ? "" : " in the ninth-part chart"}, a sign of ${k.name(l)}`, w.g ?? l); };
  const no = v === "lone" || v === "unseen" || v === "untouch", how = ({ lone: "with", unseen: "seen", untouch: "touch" } as const)[v as "lone"] ?? (v as "with" | "seen" | "touch");
  return (k, w) => {
    const met: Graha[] = [], all = near(k, w, how, GRAHAS);
    if (kind) { const x = all.filter((g) => (kind === "soft" ? k.soft(g) : k.hard(g))); if (no) return say(!x.length, `no ${kind === "soft" ? "gentle" : "hard"} planet ${how === "with" ? "joins" : how === "seen" ? "looks at" : "joins or looks at"} ${w.label.replace(/,$/, "")}`, ...(w.g ? [w.g] : [])); if (!x.length) return null; met.push(...x); }
    for (const o of others) { const x = o.map((f) => f(k).g!).filter((g) => all.includes(g)); if (no ? x.length : !x.length) return null; met.push(...x); }
    if (only && all.some((g) => !met.includes(g))) return null;
    return no ? say(true, `${w.label.replace(/,$/, "")} is not ${SAY[how]} ${k.names([...new Set(others.flatMap((o) => o.map((f) => f(k).g!)))])}`, ...(w.g ? [w.g] : [])) : say(true, `${w.label} ${!w.g && how === "with" ? "holds" : `is ${SAY[how]}`} ${k.names([...new Set(met)])}`, ...(w.g ? [w.g] : []), ...met);
  };
}

function clause(text: string): (k: Kit) => Found {
  const words = text.trim().split(/\s+/), not = words[0] === "not"; if (not) words.shift();
  const i = words.findIndex((x) => VERB.has(x)); if (i < 1) throw new Error(`cannot read "${text}"`);
  const subjects = words.slice(0, i).map((x) => x.split("/").map(who)), test = verb(words[i], words.slice(i + 1));
  return (k) => {
    const out: Fact[] = [];
    for (const s of subjects) { let f: Found = null; for (const w of s) if ((f = test(k, w(k)))) break; if (!f) return not ? { text: `${subjects[0][0](k).place}`, by: subjects.flatMap((s) => s[0](k).g ?? []) } : null; out.push(f); }
    return not ? null : { text: [...new Set(out.map((f) => f.text))].join("; "), by: out.flatMap((f) => f.by) };
  };
}
/** Every part must hold. A string holds clauses parted by ";", each with its choices parted by "|". */
export function cond(...parts: Part[]): When {
  const all = parts.flatMap((p) => (typeof p !== "string" ? [p] : p.split(";").filter((x) => x.trim()).map((c) => { const either = c.split("|").map(clause); return (k: Kit): Found => { for (const e of either) { const f = e(k); if (f) return f; } return null; }; })));
  return (k) => { const got: Fact[] = []; for (const t of all) { const f = t(k); if (!f) return null; got.push(f); } return yes(got.flatMap((f) => f.by), ...new Set(got.map((f) => f.text))); };
}
/** A condition made of one clause speaks of one thing in one place; anything longer is a combination. */
const sort = (c: Part[]): Kind => { const t = c.length === 1 && typeof c[0] === "string" && !/[;|]/.test(c[0]) ? c[0].trim() : ""; return /^L\d+ in [^f]*$/.test(t) ? "lord" : /^\w\w in [^f]*$/.test(t) ? "house" : /^\w\w sign /.test(t) ? "sign" : "yoga"; };
/** A book's page: `w(verse, topics, text, ...condition)`, in the same hand as Phaladeepika's `scribe`. The kind is read off the condition unless set with `as`. */
export function pen(book: BookId) {
  const b = scribe(book); let fixed: Kind | null = null;
  return {
    w: (at: string, topics: string, text: string, ...c: Part[]) => { b.as(fixed ?? sort(c)); try { b.put(at, topics, text, cond(...c)); } catch (e) { throw new Error(`${book}.${at}: ${(e as Error).message}`); } },
    named: (name: string, at: string, topics: string, text: string, ...c: Part[]) => { b.as(fixed ?? "yoga"); b.put(at, topics, text, cond(...c), { name } as Extra); },
    /** What the main period of one planet brings. */
    period: (g: Graha, at: string, topics: string, text: string, ...c: Part[]) => { b.as("period"); b.put(at, topics, text, cond(...c), { lords: [g] }); },
    as: (x: Kind | null) => { fixed = x; }, done: b.done,
  };
}
export { SIGN, SIGNS };
