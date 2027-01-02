/** Conditions a reader writes by choosing: who, does what, where. One set of rows serves both a yoga at birth and a question to the moving sky. */
import { aspects, EXALT, GRAHAS, houseFrom, LORDS, signOf, type Chart, type Graha } from "@astroganit/engine";
import type { Query } from "@astroganit/engine/deep/search.ts";
import { esc, type Ctx } from "./view.ts";

export type Does = "house" | "sign" | "star" | "with" | "sees" | "state" | "near";
/** `who` is a planet, or "L7" for the lord of the seventh. `what` is a list: houses 1-12, signs 0-11, stars 0-26, planets, states. */
export interface Term { who: string; does: Does; what: string[]; from: "As" | "Mo" | "Su"; not?: boolean }
export interface Rule { join: "all" | "any"; terms: Term[] }
export const blank = (): Rule => ({ join: "all", terms: [{ who: "Ju", does: "house", what: ["1", "4", "7", "10"], from: "Mo" }] });
export const readRule = (s: string | undefined, or = blank()): Rule => { try { const r = JSON.parse(s ?? "") as Rule; return Array.isArray(r.terms) && r.terms.every((t) => typeof t.who === "string" && Array.isArray(t.what)) ? { join: r.join === "any" ? "any" : "all", terms: r.terms.slice(0, 12) } : or; } catch { return or; } };

const STATES: [string, string][] = [["high", "exalted or in its own sign"], ["fallen", "fallen"], ["back", "going backward"], ["burnt", "hidden by the Sun"]];
/** What is needed of a birth to test a rule: the same whether it came from a full chart or from the packed twenty thousand. */
export interface Plain { asc: number; lon: Record<Graha, number>; back: (g: Graha) => boolean }
export const plain = (c: Chart): Plain => ({ asc: c.asc, lon: Object.fromEntries(GRAHAS.map((g) => [g, c.p[g].lon])) as Record<Graha, number>, back: (g) => c.p[g].retro && g !== "Ra" && g !== "Ke" });
const BURN: Partial<Record<Graha, [number, number]>> = { Mo: [12, 12], Ma: [17, 17], Me: [14, 12], Ju: [11, 11], Ve: [10, 8], Sa: [15, 15] }, apart = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
export const person = (b: Plain, who: string): Graha => (who[0] === "L" && who.length > 1 ? LORDS[(signOf(b.asc) + Number(who.slice(1)) - 1) % 12] : (who as Graha));
function one(b: Plain, t: Term): boolean {
  const g = person(b, t.who), lon = b.lon[g], s = signOf(lon), from = signOf(t.from === "As" ? b.asc : b.lon[t.from]);
  switch (t.does) {
    case "house": return t.what.includes(String(houseFrom(s, from)));
    case "sign": return t.what.includes(String(s));
    case "star": return t.what.includes(String(Math.floor(lon / (360 / 27)) % 27));
    case "with": return t.what.some((o) => person(b, o) !== g && signOf(b.lon[person(b, o)]) === s);
    case "near": return t.what.some((o) => person(b, o) !== g && apart(b.lon[person(b, o)], lon) <= 5);
    case "sees": return t.what.some((o) => { const q = person(b, o); return q !== g && aspects(g).includes(houseFrom(signOf(b.lon[q]), s)); });
    case "state": return t.what.some((k) => (k === "high" ? EXALT[g][0] === s || LORDS[s] === g : k === "fallen" ? (EXALT[g][0] + 6) % 12 === s : k === "back" ? b.back(g) : !!BURN[g] && apart(b.lon.Su, lon) < BURN[g]![b.back(g) ? 1 : 0]));
  }
}
export const meets = (b: Plain, r: Rule) => r.terms.length > 0 && r.terms[r.join === "all" ? "every" : "some"]((t) => t.what.length > 0 && one(b, t) !== !!t.not);
/** The same rule asked of the sky as it moves, against the birth chart. */
export function toQuery(r: Rule, c: Chart): Query {
  const b = plain(c), list = r.terms.filter((t) => t.what.length).map((t): Query => {
    const planet = person(b, t.who), q: Query = t.does === "house" ? { planet, in: { house: t.what.map(Number), from: t.from } } : t.does === "sign" ? { planet, in: { sign: t.what.map(Number) } } : t.does === "star" ? { planet, in: { star: t.what.map(Number) } }
      : t.does === "with" ? { any: t.what.map((o) => ({ planet, joins: person(b, o) })) } : t.does === "near" ? { any: t.what.map((o) => ({ planet, joins: person(b, o), orb: 1 })) } : t.does === "sees" ? { any: t.what.map((o) => ({ planet, sees: person(b, o) })) }
      : { any: t.what.map((k) => (k === "high" ? { planet, dignity: ["exalted", "own", "moolatrikona"] } : k === "fallen" ? { planet, dignity: "debilitated" } : k === "back" ? { planet, retro: true } : { planet, combust: true })) as Query[] };
    return t.not ? { not: q } : q;
  });
  return r.join === "all" ? { all: list } : { any: list };
}
/** The rule as a sentence. */
export function sentence(x: Ctx, r: Rule, sky: boolean): string {
  const who = (w: string) => (w[0] === "L" && w.length > 1 ? `the lord of house ${w.slice(1)}` : x.L.graha[w as Graha]), or = (l: string[]) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " or " + l[l.length - 1]), yours = sky ? "your " : "";
  return r.terms.map((t) => { const no = t.not ? "not " : ""; return `${who(t.who)} is ${no}${t.does === "house" ? `in house ${or(t.what)} from ${sky ? "your " : "the "}${t.from === "As" ? "ascendant" : t.from === "Mo" ? "Moon" : "Sun"}` : t.does === "sign" ? `in ${or(t.what.map((s) => x.L.rashi[+s]))}` : t.does === "star" ? `in the star ${or(t.what.map((s) => x.L.nak[+s]))}` : t.does === "with" ? `in the same sign as ${yours}${or(t.what.map(who))}` : t.does === "near" ? `within ${sky ? "1°" : "5°"} of ${yours}${or(t.what.map(who))}` : t.does === "sees" ? `looking at ${yours}${or(t.what.map(who))}` : or(t.what.map((s) => STATES.find(([k]) => k === s)![1]))}`; }).join(r.join === "all" ? ", and " : ", or ");
}
const DOES: [Does, string][] = [["house", "stands in house"], ["sign", "stands in sign"], ["star", "stands in star"], ["with", "shares a sign with"], ["near", "is close to"], ["sees", "looks at"], ["state", "is"]];
/** The rows, as HTML. */
export function rows(x: Ctx, r: Rule, sky: boolean): string {
  const opt = (l: [string, string][], v: string) => l.map(([k, n]) => `<option value="${k}"${k === v ? " selected" : ""}>${esc(n)}</option>`).join(""), people: [string, string][] = [...GRAHAS.map((g) => [g, x.L.graha[g]] as [string, string]), ...(sky ? [] : Array.from({ length: 12 }, (_, i) => [`L${i + 1}`, `Lord of house ${i + 1}`] as [string, string]))];
  const all = (t: Term): [string, string][] => (t.does === "house" ? Array.from({ length: 12 }, (_, i) => [String(i + 1), String(i + 1)]) : t.does === "sign" ? x.L.rashi.map((s, i) => [String(i), s]) : t.does === "star" ? x.L.nak.map((s, i) => [String(i), s]) : t.does === "state" ? STATES.filter(([k]) => !((t.who === "Ra" || t.who === "Ke") && (k === "back" || k === "burnt"))) : GRAHAS.map((g) => [g, x.L.graha[g]])) as [string, string][];
  return `<div class="rules">${r.terms.map((t, i) => `<fieldset data-i="${i}"><legend class="sr-only">Condition ${i + 1}</legend><div class="who"><select data-k="who" aria-label="Who">${opt(people, t.who)}</select><select data-k="does" aria-label="Does what">${opt(DOES, t.does)}</select>${t.does === "house" ? `<select data-k="from" aria-label="Counted from">${opt([["As", "from the ascendant"], ["Mo", "from the Moon"], ["Su", "from the Sun"]], t.from)}</select>` : ""}<label class="not"><input type="checkbox" data-k="not"${t.not ? " checked" : ""}> not</label>${r.terms.length > 1 ? `<button type="button" data-k="off" aria-label="Remove this condition">✕</button>` : ""}</div><div class="what">${all(t).map(([k, n]) => `<label class="tick"><input type="checkbox" data-k="what" value="${k}"${t.what.includes(k) ? " checked" : ""}><span>${esc(n)}</span></label>`).join("")}</div></fieldset>`).join("")}<p class="join"><button type="button" class="btn-quiet tiny" data-k="add">Add a condition</button>${r.terms.length > 1 ? `<label><select data-k="join" aria-label="How the conditions join">${opt([["all", "All of them together"], ["any", "Any one of them"]], r.join)}</select></label>` : ""}</p></div>`;
}
/** Listens to the rows and gives back the changed rule. */
export function wireRows(el: HTMLElement, r: Rule, change: (r: Rule) => void) {
  const at = (e: Event) => Number((e.target as HTMLElement).closest("fieldset")?.dataset.i ?? -1);
  el.querySelector(".rules")!.addEventListener("change", (e) => {
    const t = e.target as HTMLInputElement, k = t.dataset.k, i = at(e), n = structuredClone(r);
    if (k === "join") n.join = t.value as Rule["join"]; else if (k === "what") n.terms[i].what = [...el.querySelectorAll<HTMLInputElement>(`fieldset[data-i="${i}"] [data-k=what]:checked`)].map((c) => c.value); else if (k === "not") { if (t.checked) n.terms[i].not = true; else delete n.terms[i].not; }
    else if (k === "does") { n.terms[i].does = t.value as Does; n.terms[i].what = { house: ["1"], sign: ["0"], star: ["0"], with: ["Mo"], near: ["Mo"], sees: ["Mo"], state: ["high"] }[t.value as Does]; } else if (k) (n.terms[i] as unknown as Record<string, string>)[k] = t.value;
    change(n);
  });
  el.querySelector(".rules")!.addEventListener("click", (e) => { const k = (e.target as HTMLElement).dataset.k, n = structuredClone(r); if (k === "add") n.terms.push({ who: "Mo", does: "house", what: ["1"], from: "As" }); else if (k === "off") n.terms.splice(at(e), 1); else return; change(n); });
}
