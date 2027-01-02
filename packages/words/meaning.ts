/**
 * Every Sanskrit line we quote, in Hindi and in English, each written from the Sanskrit itself.
 * The three texts are held against each other here: a planet, sign, house or number in one must stand in the others.
 */
export interface Meaning { hi: string; en: string }
/** A book of the library with the meaning put beside each verse that has one. */
export function joined<B extends { chapters: { n: number | string; verses: { n: string; mean?: Meaning }[] }[] }>(book: B, means: Record<string, Meaning>): B { for (const c of book.chapters) for (const v of c.verses) { const m = means[`${c.n}.${v.n}`]; if (m) v.mean = m; } return book; }
type Words = [code: string, sanskrit: RegExp | null, hindi: RegExp, english: RegExp];

const any = (...w: string[]) => new RegExp(w.join("|"), "u");
/** The same, unless the word goes on to "born of", "son of" or "sign of": दिनकरज is Saturn, शशिभवन is Cancer. */
const self = (...w: string[]) => new RegExp(`(?:${w.join("|")})(?!ज(?!ी)|जन्म|सुत|पुत्र|तनय|सूनु|नन्दन|आत्मज|ात्मज|भवन|क्षेत्र|गृह|गेह|भे(?![ऀ-ॿ]))`, "u");
/** A Hindi word that stands alone, whatever its ending. */
const hin = (...w: string[]) => new RegExp(`(?<![\\u0900-\\u097f])(?:${w.join("|")})(?![\\u0900-\\u097f])`, "u"), eng = (...w: string[]) => new RegExp(`\\b(?:${w.join("|")})\\b`);

/** Only names that mean nothing else in these books: गुरु may be "heavy" or "teacher", मन्द "slow", इन "lord", so those are not asked for. */
export const PLANETS: Words[] = [
  ["Su", self("सूर्य", "भास्कर", "दिवाकर", "दिनकर", "दिनेश", "आदित्य", "मार्त[ाण]", "दिननाथ", "दिनमणि", "दिवानाथ", "सहस्रांशु", "तिग्मांशु", "उष्णांशु", "तीक्ष्णांशु", "दिनाधिप", "चण्डांशु", "(?<!कु|सु)भानु", "(?<![क-ह्ि])रवि(?!न्द|प्र|ह|ष|क|भ)"), hin("सूर्य", "सूर्यास्त", "सूर्योदय", "रवि"), eng("Sun(?!'s light)", "sunrise", "sunset")],
  ["Mo", self("चन्द्र", "शशाङ्क", "शशि", "हिमांशु", "शीतांशु", "निशाकर", "निशानाथ", "मृगाङ्क", "तुहिनांशु", "शीतगु", "हिमगु", "उडुप", "तारापति", "निशेश", "क्षपाकर", "शीतकर", "शीतरश्मि", "तुहिनरश्मि"), hin("चंद्र", "चंद्रमा", "चंद्रराशि"), eng("Moon", "Moon's")],
  ["Ma", any("मङ्गल(?=ः|े|स्य|यो|ाख्य)", "(?<!सर्व|सार्व)भौम", "अङ्गारक", "अवनिसुत", "भूमिज", "भूमिपुत्र", "भूसुत", "कुजे", "कुजः", "कुजस्य", "क्षितिज(?=ः|े|स्य)", "क्षितिसुत", "महीसुत", "धरासुत", "धरणिज", "लोहित(?=ः|ाङ्ग)", "रुधिर(?=े|ः)"), hin("मंगल"), eng("Mars", "Mars's")],
  ["Me", any("बुधे", "बुधः", "बुधस्य", "सौम्यसुत", "चन्द्रज", "चन्द्रसुत", "शशिज", "शशिसुत", "इन्दुज", "इन्दुसुत", "शशाङ्कसुत", "रौहिणेय", "चान्द्रि", "(?<![ऀ-ॿ])ज्ञे(?![यषक])", "(?<!सु)बोधन"), hin("बुध"), eng("Mercury", "Mercury's")],
  ["Ju", any("जीवे(?![दतन]्)", "जीवः", "जीवस्य", "बृहस्पति", "वाक्पति", "सुरेज्य", "देवेज्य", "सुरगुरु", "देवगुरु(?!भक्त)", "देवपुरोहित", "सुराचार्य", "वाचस्पति", "सुरमन्त्रि", "अमरेज्य", "गीष्पति", "आङ्गिरस", "अङ्गिरस", "धिषण", "वागीश(?!्वर)"), hin("गुरु", "बृहस्पति"), eng("Jupiter", "Jupiter's")],
  ["Ve", any("शुक्र", "भृगु", "भार्गव", "दैत्येज्य", "असुरगुरु", "दैत्यगुरु", "दानवपूजित", "उशन", "काव्ये", "सितः", "दैत्याचार्य", "आस्फुजित"), hin("शुक्र"), eng("Venus", "Venus's")],
  ["Sa", any("शनि(?!सुत|पुत्र|ज|ष|र|व|भे)", "शनैश्चर", "सूर्यज", "सूर्यसुत", "सूर्यपुत्र", "अर्कज", "अर्कसुत", "अर्कपुत्र", "(?<!्)रविज(?!ीव)", "रविसुत", "रविनन्दन", "भानुज", "भानुसुत", "भास्करि", "मन्दे(?![नश])", "असित(?=े|ः)", "सौरि", "सौरे", "कोणः", "दिनेशपुत्र", "दिवाकरसुत", "छायासुत"), hin("शनि"), eng("Saturn", "Saturn's")],
  ["Ra", any("(?<!प्)राहु", "राहो", "राहा", "तमसि", "सैंहिक", "स्वर्भानु", "विधुन्तुद", "अगु"), hin("राहु"), eng("Rahu", "Rahu's")],
  ["Ke", any("केतु", "केतौ", "केतोः", "शिखी", "शिखिनि"), hin("केतु"), eng("Ketu", "Ketu's")],
];
export const SIGNS: Words[] = [
  ["Ar", any("मेषे", "मेषः", "मेषग", "मेषल", "मेषस्थ", "मेषराश"), hin("मेष"), eng("Aries")], ["Ta", any("वृषभे", "वृषराश"), hin("वृष", "वृषभ"), eng("Taurus")], ["Ge", any("मिथुने", "नृयुग्मे", "मिथुनल", "मिथुनराश"), hin("मिथुन"), eng("Gemini")], ["Cn", any("कर्किणि", "कर्कटे", "कुलीर", "कर्कटके"), hin("कर्क"), eng("Cancer")],
  ["Le", any("सिंहे", "मृगेन्द्रे", "सिंहराश"), hin("सिंह(?! की तरह| के समान| जैस[ाेी])"), eng("Leo")], ["Vi", any("कन्यायां", "कन्यारा", "कन्यागत"), hin("कन्या"), eng("Virgo")], ["Li", any("तुलायां", "तुलाधर", "तुलाग"), hin("तुला"), eng("Libra")], ["Sc", any("वृश्चिक"), hin("वृश्चिक"), eng("Scorpio")],
  ["Sg", any("धनुषि", "धन्विनि", "धनुर्धर(?=े|ः)"), hin("धनु"), eng("Sagittarius")], ["Cp", any("मकरे", "मकरल", "मकरराश"), hin("मकर"), eng("Capricorn")], ["Aq", any("कुम्भे", "घटे(?![नश])", "कुम्भल", "कुम्भराश"), hin("कुंभ"), eng("Aquarius")], ["Pi", any("मीने(?![नक])", "मीनल", "मीनराश"), hin("मीन"), eng("Pisces")],
];
const N = [["पहल[ाेी]", "first", "1st"], ["दूसर[ाेी]", "second", "2nd"], ["तीसर[ाेी]", "third", "3rd"], ["चौथ[ाेी]", "fourth", "4th"], ["पाँचव[ाे][ंँ]|पाँचवीं", "fifth", "5th"], ["छठ[ाेी]", "sixth", "6th"], ["सातव[ाे][ंँ]|सातवीं", "seventh", "7th"], ["आठव[ाे][ंँ]|आठवीं", "eighth", "8th"], ["नौव[ाे][ंँ]|नौवीं", "ninth", "9th"], ["दसव[ाे][ंँ]|दसवीं", "tenth", "10th"], ["ग्यारहव[ाे][ंँ]|ग्यारहवीं", "eleventh", "11th"], ["बारहव[ाे][ंँ]|बारहवीं", "twelfth", "12th"]];
/** Ordinals that in Sanskrit are nothing but ordinals. अष्टम may open अष्टमी, and सप्त is a plain seven, so the endings are asked for. */
const ORD: (RegExp | null)[] = [null, null, /तृतीय(?!े?भाग)/u, /चतुर्थ/u, /पञ्चम(?!ी)/u, /षष्ठ(?!ी)/u, /सप्तम(?!ी)/u, /अष्टम(?!ी)|(?<=[ा])ष्टम(?!ी)/u, /(?<!मा)नवम(?!णि|ी|ां|ान्)/u, /दशम(?!ी)/u, /एकादश/u, /द्वादश(?!ांश|भाग)/u];
/** "First" and "second" are left out: outside a house they mean "earlier" and "other". */
export const PLACES: Words[] = N.map(([h, e, n], i): Words => [String(i + 1), ORD[i], hin(h + "(?! भाग (?:में|का|की|के))"), new RegExp(`\\b(?:${e}|${n})\\b(?! parts?\\b)`, "i")]).slice(2);

const named = (t: string, of: Words[], i: 2 | 3) => of.filter((w) => w[i].test(t)).map((w) => w[0]).join(" ");
const figures = (t: string) => (t.match(/\d+/g) ?? []).sort((a, b) => +a - +b).join(" ");
/** Where the three do not agree; empty when they do. `but`: names the verse uses for something else, each with a reason. */
export function apart(sa: string, m: Meaning, but: Record<string, string> = {}): string[] {
  const out: string[] = [], s = sa.normalize("NFC").replace(/\s+/g, " ");
  for (const [what, of] of [["planet", PLANETS], ["sign", SIGNS], ["place", PLACES]] as const) {
    const h = named(m.hi, of, 2), e = named(m.en, of, 3); if (h !== e) out.push(`${what}: Hindi has "${h}", English "${e}"`);
    for (const [code, rx, hi] of of) if (rx?.test(s) && !hi.test(m.hi) && !but[code]) out.push(`${what} ${code}: in the Sanskrit (${rx.exec(s)![0]}), not in the Hindi`);
  }
  if (figures(m.hi) !== figures(m.en)) out.push(`figures: Hindi ${figures(m.hi) || "none"}, English ${figures(m.en) || "none"}`);
  if (/[A-Za-z—–]/.test(m.hi)) out.push("Hindi: a Latin letter or a long dash"); if (/[^\x20-\x7e]/.test(m.en)) out.push("English: a letter or mark that is not plain");
  if (!/[।?]$/.test(m.hi)) out.push("Hindi: no full stop"); if (!/[.?]$/.test(m.en) || !/^[A-Z0-9"]/.test(m.en)) out.push("English: not a sentence");
  if (/[०-९]/.test(m.hi)) out.push("Hindi: figures are written 1 2 3, the page turns them"); const dot = /\S*(?:ङ्(?=[क-घ])|ञ्(?=[च-झ])|ण्(?=[ट-ढ])|न्(?=[त-ध])|म्(?=[प-भ]))\S*/u.exec(m.hi); if (dot) out.push(`Hindi: write the nasal as a dot (${dot[0]})`);
  return out;
}
