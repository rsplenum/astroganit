/**
 * What the old books prescribe, as they give it: the worship of each planet (BPHS 84), its stone (Phaladeepika 2.29), and the births for which Parashara keeps a rite (BPHS 86-94).
 * Parashara asks for these "by one's means, with whatever is at hand" (84.24). Nothing here says a rite is needed; it says what the verse says and whether the chart meets it.
 */
import { diff, mod } from "../angle.ts";
import { grahaLon, type Chart } from "../chart.ts";
import type { Ephemeris } from "../ephemeris.ts";
import { karanaName, limbsAt } from "../panchang.ts";
import type { Graha } from "../zodiac.ts";
import { eclipses, localEclipse } from "./eclipses.ts";
import { gandantas } from "./points.ts";

export interface Worship { /** What the image is made of. */ image: string; /** How the planet is pictured. */ form: string; colour: string; /** Opening words of the Vedic mantra, and where it stands. */ mantra: string; veda: string; /** How many times it is said, in thousands. */ thousands: number; wood: string; food: string; gift: string; stone: string }
export const WORSHIP: Record<Graha, Worship> = {
  Su: { image: "copper", form: "on a lotus, a lotus in the hand, in a car of seven horses", colour: "red", mantra: "आ कृष्णेन रजसा", veda: "Rig Veda 1.35.2", thousands: 7, wood: "arka", food: "rice with jaggery", gift: "a milch cow", stone: "ruby" },
  Mo: { image: "crystal", form: "white, in white, with ten horses and a mace", colour: "white", mantra: "इमं देवा असपत्नम्", veda: "Yajur Veda 9.40", thousands: 11, wood: "palasha", food: "rice in milk", gift: "a conch", stone: "pearl" },
  Ma: { image: "red sandalwood", form: "in red, with spear, trident and mace, on a ram", colour: "red", mantra: "अग्निर्मूर्धा दिवः ककुत्", veda: "Rig Veda 8.44.16", thousands: 10, wood: "khadira", food: "plain food fit for offering", gift: "a bull", stone: "coral" },
  Me: { image: "gold", form: "in yellow, with sword, shield and mace, on a lion", colour: "yellow", mantra: "उद्बुध्यस्वाग्ने", veda: "Yajur Veda 15.54", thousands: 9, wood: "apamarga", food: "sixty-day rice in milk", gift: "gold", stone: "emerald" },
  Ju: { image: "gold", form: "yellow, with staff, beads and water pot", colour: "yellow", mantra: "बृहस्पते अति यदर्यः", veda: "Rig Veda 2.23.15", thousands: 19, wood: "pippala", food: "rice with curds", gift: "cloth", stone: "yellow sapphire" },
  Ve: { image: "silver", form: "white, with staff, beads and water pot", colour: "white", mantra: "अन्नात्परिस्रुतो रसम्", veda: "Yajur Veda 19.75", thousands: 16, wood: "udumbara", food: "an offering with ghee", gift: "a horse", stone: "diamond" },
  Sa: { image: "iron", form: "blue as a sapphire, with trident and bow, on a vulture", colour: "dark blue", mantra: "शं नो देवीरभिष्टये", veda: "Rig Veda 10.9.4", thousands: 23, wood: "shami", food: "ground sesame", gift: "a black cow", stone: "blue sapphire" },
  Ra: { image: "lead", form: "dark blue, with sword, shield and trident, on a lion", colour: "dark blue", mantra: "कया नश्चित्र आ भुवत्", veda: "Rig Veda 4.31.1", thousands: 18, wood: "durva grass", food: "meat", gift: "iron", stone: "hessonite" },
  Ke: { image: "bronze", form: "smoke-coloured, two-armed, with a mace, on a vulture", colour: "smoke", mantra: "केतुं कृण्वन्नकेतवे", veda: "Rig Veda 1.6.3", thousands: 17, wood: "kusha grass", food: "rice of many colours", gift: "a goat", stone: "cat's eye" },
};
/** 84.26: "whichever planet stands ill for a person, let them worship that one". Ill-standing (duhstha) is taken in its plain sense: in the sixth, eighth or twelfth house. */
export const illPlaced = (c: Chart, g: Graha) => [6, 8, 12].includes(c.p[g].house);

export interface RiteBirth { id: string; name: string; here: boolean; /** What was tested, and how near it came. */ test: string; rite: string; source: string }
/** The births for which Parashara keeps a rite, tested one by one. His words on what they bring are not repeated here. */
export function riteBirths(eph: Ephemeris, c: Chart): RiteBirth[] {
  const l = limbsAt(eph, c.jdUT, c.settings), elong = mod(l.moon - l.sun, 360), g = gandantas(c), sixth = Math.floor(((elong % 12) / 12) * 6) + 1, star = g.star, knot = star.ghatis;
  // Surya Siddhanta 14.11: the holy time of the Sun's entry into a sign is, on either side, half the time he takes to move his own width.
  const speed = diff(grahaLon(eph, "Su", c.jdUT + 0.5, c.settings), grahaLon(eph, "Su", c.jdUT - 0.5, c.settings)), edge = Math.abs(diff(l.sun, Math.round(l.sun / 30) * 30)) / speed, width = 0.5332 / speed / 2;
  const spot = { lat: c.lat, lon: c.lon }, near = eclipses(eph, c.jdUT - 0.6, c.jdUT + 0.6).map((q) => localEclipse(eph, q, spot)).find((q) => q.visible && q.begins <= c.jdUT && q.ends >= c.jdUT);
  const ghati = (v: number) => `${Math.abs(v).toFixed(1)} ghatis ${v < 0 ? "before" : "after"}`, bathed = "the parents and the child are bathed from the consecrated pot";
  return [
    { id: "darsha", name: "On the new moon", here: l.tithi === 29, test: "the thirtieth lunar day", rite: `The Moon and the Sun are worshipped with an oblation, and ${bathed}.`, source: "BPHS 86" },
    { id: "chaturdashi", name: "On the dark fourteenth", here: l.tithi === 28 && sixth > 1, test: l.tithi === 28 ? `part ${sixth} of six; the first is good` : "the lunar day before the new moon, past its first sixth", rite: "Shiva is worshipped with the three-eyed mantra.", source: "BPHS 87" },
    { id: "bhadra", name: "In Bhadra", here: karanaName(l.karana) === "Vishti", test: "the half lunar day called Vishti", rite: "A lamp of ghee at Shiva's temple, his bathing, and a walk round the sacred fig.", source: "BPHS 88" },
    { id: "vyatipata", name: "In Vyatipata or Vaidhriti", here: l.yoga === 16 || l.yoga === 26, test: "the seventeenth or the last of the twenty-seven yogas", rite: "The same as for Bhadra.", source: "BPHS 88" },
    { id: "sankranti", name: "As the Sun changes sign", here: edge <= width, test: `within ${(width * 60).toFixed(0)} ghatis of the change, by Surya Siddhanta 14.11; the nearest was ${edge < 1.5 ? `${(edge * 60).toFixed(0)} ghatis` : `${Math.round(edge)} days`} away`, rite: "A rite to the nine planets, with three heaps of grain, rice and sesame.", source: "BPHS 90" },
    { id: "grahana", name: "During an eclipse", here: !!near, test: "while the Sun or Moon was seen eclipsed at the birthplace", rite: "The lord of the birth star, the eclipsed light and Rahu are worshipped.", source: "BPHS 91" },
    { id: "tithi-knot", name: "At a knot of lunar days", here: g.tithi.here, test: `two ghatis either side of the end of the 5th, 10th or 15th; the nearest was ${ghati(g.tithi.ghatis)}`, rite: "The gift of a bull.", source: "BPHS 92" },
    { id: "star-knot", name: "At a knot of stars", here: star.here, test: `two ghatis either side of ${star.knot.replace("-", " and ")}; the Moon was ${Math.abs(knot) > 90 ? "far from any" : ghati(knot)}`, rite: "The gift of a cow.", source: "BPHS 92" },
    { id: "lagna-knot", name: "At a knot of rising signs", here: g.lagna.here, test: `half a ghati either side of the end of a watery sign; it was ${Math.abs(g.lagna.deg).toFixed(0)}° away`, rite: "The gift of gold.", source: "BPHS 92" },
    { id: "abhukta-mula", name: "At the edge of Mula", here: star.knot === "Jyeshtha-Mula" && knot >= -5 && knot < 8, test: "the last five ghatis of Jyeshtha and the first eight of Mula", rite: "The Mula rite, on the twelfth day, or when the star returns, or in the eighth year. Where there is no means for it, the gift of a cow or its price is enough (94.7, 94.9).", source: "BPHS 93" },
  ];
}
