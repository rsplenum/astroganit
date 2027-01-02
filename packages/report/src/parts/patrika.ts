/** The birth written out as a pandit opens a handwritten janma-patrika. The Sanskrit is the form Manasagari gives in its first chapter, with "amuka", such and such, in every blank; the blanks are filled from this chart.
 *  Its lines on the father, the clan and the caste ask what this report does not, and are left out. Every blank is one compound, as in the form, so no ending has to be guessed. */
import { figures, fullMoonNear, type Limb } from "@astroganit/engine/deep/starman.ts";
import { STAR_TABLE } from "@astroganit/engine/deep/points.ts";
import { GRAHAS, karanaName, LORDS, norm360, tithiName, vimshottari, YOGAS_27, type Graha } from "@astroganit/engine";
import { SANSKRIT as S } from "../../../words/sanskrit.ts";
import type { Ctx, Part } from "../part.ts";
import quoted from "../../../words/meaning/quoted.json" with { type: "json" };
import { tongue } from "../said.ts";
import { dayLine } from "./glance.ts";

/** Words of the form, and the blanks filled in it. */
export type Run = [text: string, filled?: 1];
const MONTHS = ["Chaitra", "Vaishakha", "Jyeshtha", "Ashadha", "Shravana", "Bhadrapada", "Ashwina", "Kartika", "Margashirsha", "Pausha", "Magha", "Phalguna"], DAYS = ["रवि", "सोम", "भौम", "बुध", "गुरु", "शुक्र", "शनि"], DAY_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SEASONS: Record<string, [string, string]> = { Vasanta: ["वसन्तर्तौ", "spring"], Grishma: ["ग्रीष्मर्तौ", "summer"], Varsha: ["वर्षर्तौ", "the rains"], Sharad: ["शरदृतौ", "autumn"], Hemanta: ["हेमन्तर्तौ", "early winter"], Shishira: ["शिशिरर्तौ", "late winter"] };
const QUARTER = ["प्रथम", "द्वितीय", "तृतीय", "चतुर्थ"], ORD = ["first", "second", "third", "fourth"];
export const KARANA_EN = ["Bava", "Balava", "Kaulava", "Taitila", "Gara", "Vanija", "Vishti", "Shakuni", "Chatushpada", "Naga", "Kimstughna"];
// A few names change their last letters before another word.
const STAR: Record<number, string> = { 4: "मृगशीर्ष", 14: "स्वाती" }, YOGA: Record<number, string> = { 2: "आयुष्मद्", 6: "सुकर्म", 17: "वरीयो" }, KARANA = ["बव", "बालव", "कौलव", "तैतिल", "गर", "वणिज", "विष्टि", "शकुनि", "चतुष्पाद", "नाग", "किंस्तुघ्न"];
const IN: Record<Graha, string> = { Su: "श्रीसूर्ये", Mo: "चन्द्रे", Ma: "भौमे", Me: "बुधे", Ju: "गुरौ", Ve: "शुक्रे", Sa: "शनौ", Ra: "राहौ", Ke: "केतौ" }, STEM: Record<Graha, string> = { Su: "सूर्य", Mo: "चन्द्र", Ma: "भौम", Me: "बुध", Ju: "गुरु", Ve: "शुक्र", Sa: "शनि", Ra: "राहु", Ke: "केतु" };
export const YONI: Record<string, string> = { Horse: "अश्व", Elephant: "गज", Sheep: "मेष", Serpent: "सर्प", Dog: "श्वान", Cat: "मार्जार", Rat: "मूषक", Cow: "गो", Buffalo: "महिष", Tiger: "व्याघ्र", Deer: "मृग", Monkey: "वानर", Mongoose: "नकुल", Lion: "सिंह" }, GANA: Record<string, [string, string]> = { Deva: ["देव", "the gods"], Manushya: ["मनुष्य", "human beings"], Rakshasa: ["राक्षस", "the rakshasas"] }, NADI: Record<string, [string, string]> = { Adi: ["आद्यनाड्याम्", "first"], Madhya: ["मध्यनाड्याम्", "middle"], Antya: ["अन्त्यनाड्याम्", "last"] };
const LIMB: Partial<Record<Limb, string>> = { head: "मस्तके", mouth: "मुखे", shoulders: "स्कन्धयोः", arms: "बाह्वोः", hands: "हस्तयोः", heart: "हृदये", navel: "नाभौ", loins: "गुह्ये", knees: "जान्वोः", feet: "पादयोः" };
const LIMB_HI: Partial<Record<Limb, string>> = { head: "सिर", mouth: "मुख", shoulders: "कंधों", arms: "बाँहों", hands: "हाथों", heart: "हृदय", navel: "नाभि", loins: "गुह्य भाग", knees: "घुटनों", feet: "पैरों" };
/** Dhanus joins in its own way: dhanurashi with a long u, and an r before the rest. */
const sign = (i: number, next: "राशि" | "लग्न" | "नवांश") => (i !== 8 ? S.rashis[i] + next : next === "राशि" ? "धनूराशि" : next === "लग्न" ? "धनुर्लग्न" : "धनुर्नवांश");
const dev = (x: number | string) => String(x).replace(/\d/g, (d) => "०१२३४५६७८९"[+d]);

export const patrika: Part = {
  id: "patrika", title: "As a pandit writes it", sa: "जन्मपत्रिका", short: true,
  lead: "Manasagari gives a form for opening a birth chart by hand, with “such and such” in every blank. Here it is, filled from this birth.",
  async data(x: Ctx) {
    if (x.sunless) return { none: true };
    const { c, L, n } = x, { limbs: l, p, karana } = dayLine(x), f = (s: string): Run => [s, 1], star = c.p.Mo.nak, info = STAR_TABLE[star], sound = info.syllables[c.p.Mo.pada - 1], lord = LORDS[c.p.Mo.sign], nav = Math.floor((c.asc * 9) / 30) % 12;
    // A ghati is 24 minutes, a pala 24 seconds. Ends of the limbs are told from sunrise, as an almanac does.
    const split = (ms: number) => { const v = Math.round(ms / 24e3); return [Math.floor(v / 60), v % 60] as const; }, sa = (ms: number) => { const [g, q] = split(ms); return `घटी ${dev(g)} पल ${dev(q)}`; }, en = (ms: number) => { const [g, q] = split(ms); return `${n(g)} ghati ${n(q)} pala`; };
    const end = (list: { start: number; end: number }[]) => { const q = list.find((s) => c.ms >= s.start && c.ms < s.end); return q ? q.end - p.sunrise : null; }, ends = { tithi: end(p.tithi), star: end(p.nakshatra), yoga: end(p.yoga), karana: end(p.karana) }, till = (ms: number | null) => (ms === null ? "" : ` (${sa(ms)})`), to = (ms: number | null) => (ms === null ? "" : ` (to ${en(ms)})`);
    const north = norm360(c.p.Su.lon + c.ayan) < 180, up = p.ayana === "Uttarayana", season = SEASONS[p.ritu.split(" ")[0]], month = MONTHS.indexOf(p.month.amanta), other = p.month.purnimanta === p.month.amanta ? -1 : MONTHS.indexOf(p.month.purnimanta), bright = l.tithi < 15;
    const tithi = l.tithi === 14 ? S.tithis[14] : l.tithi === 29 ? S.tithis[15] : l.tithi % 15 === 0 ? "प्रतिपत्" : S.tithis[l.tithi % 15], day = p.sunset - p.sunrise, night = p.nextSunrise - p.sunset, week = x.day?.weekday ?? p.weekday;
    const v = vimshottari(c)[0], rest = (v.end - c.ms) / 864e5, years = Math.floor(rest / 365.25), months = Math.floor((rest - years * 365.25) / 30.4375), days = Math.floor(rest - years * 365.25 - months * 30.4375);
    const jb = 2440587.5 + c.ms / 864e5; await x.eph.cover(jb - 32, jb + 32);
    const full = Math.round((fullMoonNear(x.eph, jb) - 2440587.5) * 864e5), limb = figures(c, x.cast(full).p.Mo.nak).find((q) => q.graha === "Su")!.laid.limb;
    const since = c.ms - p.sunrise, yogaSa = `${YOGA[l.yoga] ?? S.yogas[l.yoga]}योगे`, karanaSa = `${KARANA[KARANA_EN.indexOf(karana)] ?? ""}करणे`;
    const places = (s: (g: Graha) => Run[]) => GRAHAS.flatMap((g, i) => [...(i ? [[", "] as Run] : []), ...s(g)]), pays = L.verse, join = (r: Run[]): Run[] => r.map(([t, k]) => (k ? [pays(t), k] : [pays(t)]));
    const sanskrit: Run[][] = [
      [["अथ श्रीमन्नृपविक्रमार्कराज्यात् "], f(dev(p.vikram)), [" संवत्सरे, "], f(dev(p.shaka)), [" शाके, "], f(up ? "उत्तरायणे" : "दक्षिणायने"), [", "], f(north ? "उत्तरगोलगते" : "दक्षिणगोलगते"), [" भानौ, "], f(season[0]), [", "], f(`${p.month.extra ? "अधिक" : ""}${S.lunarMonths[month]}मासे`), ...(other >= 0 ? [[" ("] as Run, f(`पूर्णिमान्ते ${S.lunarMonths[other]}मासे`), [")"] as Run] : []), [", "], f(bright ? "शुक्लपक्षे" : "कृष्णपक्षे"), [", "], f(`${tithi}तिथौ`), [till(ends.tithi) + ", "], f(`${DAYS[week]}वारे`), [", "],
        f(`${STAR[star] ?? S.nakshatras[star]}नक्षत्रे`), [till(ends.star) + ", "], f(yogaSa), [till(ends.yoga) + ", "], f(karanaSa), [till(ends.karana) + ", अत्र दिने सूर्योदयाद् "], f(`दिनगत${sa(since)}`), [", "], ...places((g) => [f(`${sign(c.p[g].sign, "राशि")}स्थिते`), [` ${IN[g]}`]]), [", एवं पुण्यतिथौ कल्याणवत्यां वेलायां तत्काले "], f(`${sign(c.ascSign, "लग्न")}ोदये`), [", "], f(`${sign(nav, "नवांश")}े`), [" जन्म।"]],
      [["संक्रान्तिगतांशाः "], f(dev(x.deg(c.p.Su.deg, false))), ["। अयनांशाः "], f(dev(x.deg(c.ayan, false))), ["। दिनप्रमाणं "], f(sa(day)), ["। रात्रिप्रमाणं "], f(sa(night)), ["। उभयमीलनेऽहोरात्रप्रमाणं "], f(sa(day + night)), ["। सूर्यपुरुषाकारे जन्मनक्षत्रं "], f(LIMB[limb] ?? "हृदये"), [" पतितम्।"]],
      [["तत्र कैलासगिरिशिखरे उमामहेश्वरसंवादे विंशोत्तरीदशाप्रमाणेन "], f(`${STEM[v.lord]}दशामध्ये`), [" जन्म। तस्या भोग्यं "], f(`वर्ष ${dev(years)} मास ${dev(months)} दिन ${dev(days)}`), ["।"]],
      [["अत्र होराशास्त्रप्रमाणेन "], f(`${STAR[star] ?? S.nakshatras[star]}नक्षत्रे`), [" "], f(`${QUARTER[c.p.Mo.pada - 1]}चरणे`), [" “"], f(sound.dev), ["” इत्यक्षरे, "], f(`${YONI[info.yoni!.animal]}योनौ`), [", "], f(NADI[info.nadi!][0]), [", "], f(`${GANA[info.gana!][0]}गणे`), [", "], f(`${sign(c.p.Mo.sign, "राशि")}`.replace(/राशि$/, "राशौ")), [", "], f(IN[lord].replace("श्री", "")), [" राश्यधिपतौ।"]],
    ].map((r) => join(r as Run[]));
    const english: Run[][] = [
      [["In the year "], f(n(p.vikram)), [" from the reign of King Vikrama, and "], f(n(p.shaka)), [" of the Shaka count; in the Sun’s "], f(up ? "northward" : "southward"), [" course, the Sun in the "], f(north ? "northern" : "southern"), [" half of the sky; in "], f(season[1]), ["; in the month of "], f(`${p.month.extra ? "the extra " : ""}${p.month.amanta}`), ...(other >= 0 ? [[" ("] as Run, f(p.month.purnimanta), [" where months end at the full Moon)"] as Run] : []), [", the "], f(bright ? "bright" : "dark"), [" half; on the lunar day "], f(tithiName(l.tithi)), [to(ends.tithi) + "; on a "], f(DAY_EN[week]),
        ["; under the star "], f(L.nak[star]), [to(ends.star) + "; in the yoga "], f(YOGAS_27[l.yoga]), [to(ends.yoga) + " and the karana "], f(karana), [to(ends.karana) + "; when "], f(en(since)), [" of the day had passed since sunrise; "], ...places((g) => [[`${L.graha[g]} in `], f(L.rashi[c.p[g].sign])]), ["; on this good day, at this kindly hour, as "], f(L.rashi[c.ascSign]), [" rose, in its "], f(L.rashi[nav]), [" ninth part: the birth."]],
      [["The Sun had gone "], f(x.deg(c.p.Su.deg, false)), [" past its crossing into the sign. Ayanamsa "], f(x.deg(c.ayan, false)), [". Day "], f(en(day)), [", night "], f(en(night)), [", together "], f(en(day + night)), [". On the man of the Sun the birth star falls on the "], f(limb), ["."]],
      [["As Maheshvara told Uma on the peak of Kailasa, by the measure of Vimshottari the birth is in the period of "], f(L.graha[v.lord]), [", with "], f(`${n(years)} years, ${n(months)} months and ${n(days)} days`), [" of it still to run."]],
      [["By the books of the hour: the "], f(ORD[c.p.Mo.pada - 1]), [" quarter of "], f(L.nak[star]), [", whose sound is "], f(sound.roman), ["; its creature the "], f(info.yoni!.animal.toLowerCase()), [", its nadi the "], f(NADI[info.nadi!][1]), [", its company "], f(GANA[info.gana!][1]), ["; the Moon’s sign "], f(L.rashi[c.p.Mo.sign]), [", under "], f(L.graha[lord]), ["."]],
    ] as Run[][];
    const say = tongue(x), q = quoted.bless;
    return { name: x.who.name ?? "", sanskrit, english: say === "hi" ? hindi() : say ? english : null, bless: x.pick.invocation === false ? null : { sa: pays(q.sa), en: say ? q[say] : "", at: q.at } };
    /** The same text in Hindi, sentence by sentence. */
    function hindi(): Run[][] {
      const w = L.patra!, hm = (ms: number) => { const [g, q] = split(ms); return `${n(g)} घटी ${n(q)} पल`; }, upto = (ms: number | null) => (ms === null ? "" : ` (${hm(ms)} तक)`);
      return [
        [["राजा विक्रमादित्य के राज्य से "], f(`संवत् ${n(p.vikram)}`), [", "], f(`शक ${n(p.shaka)}`), ["; सूर्य "], f(up ? "उत्तरायण" : "दक्षिणायन"), [" में और आकाश के "], f(north ? "उत्तरी" : "दक्षिणी"), [" गोल में; "], f(w.ritus[Math.max(0, Object.keys(SEASONS).indexOf(p.ritu.split(" ")[0]))]), [" ऋतु, "], f(`${p.month.extra ? "अधिक " : ""}${w.lunarMonths[month]}`), [" मास"], ...(other >= 0 ? [[" (पूर्णिमा पर मास पूरा मानें तो "] as Run, f(w.lunarMonths[other]), [")"] as Run] : []), [", "], f(bright ? "शुक्ल पक्ष" : "कृष्ण पक्ष"), [", "], f(w.tithis[l.tithi === 29 ? 15 : l.tithi % 15]), [" तिथि" + upto(ends.tithi) + ", "], f(w.weekdays[week]), [", "], f(L.nak[star]), [" नक्षत्र" + upto(ends.star) + ", "], f(w.yogas[l.yoga]), [" योग" + upto(ends.yoga) + ", "], f(w.karanas[KARANA_EN.indexOf(karana)] ?? ""), [" करण" + upto(ends.karana) + "। सूर्योदय से "], f(hm(since)), [" बीतने पर, जब "], ...places((g) => [[`${L.graha[g]} `], f(L.rashi[c.p[g].sign]), [" में"]]), [" थे, उस पुण्य तिथि की शुभ घड़ी में "], f(L.rashi[c.ascSign]), [" लग्न के उदय में, "], f(L.rashi[nav]), [" के नवांश में जन्म हुआ।"]],
        [["सूर्य अपनी राशि में "], f(x.deg(c.p.Su.deg, false)), [" चल चुका था। अयनांश "], f(x.deg(c.ayan, false)), ["। दिन "], f(hm(day)), [", रात्रि "], f(hm(night)), [", दोनों मिलाकर "], f(hm(day + night)), ["। सूर्य-पुरुष के आकार में जन्म का नक्षत्र "], f(LIMB_HI[limb] ?? "हृदय"), [" पर पड़ा।"]],
        [["कैलास पर्वत के शिखर पर शिव ने उमा से जो विंशोत्तरी दशा कही, उसके मान से जन्म "], f(L.graha[v.lord]), [" की दशा में हुआ। उसके "], f(`${n(years)} वर्ष ${n(months)} मास ${n(days)} दिन`), [" भोगने बाकी थे।"]],
        [["होरा शास्त्र के मान से जन्म "], f(L.nak[star]), [" नक्षत्र के "], f(["पहले", "दूसरे", "तीसरे", "चौथे"][c.p.Mo.pada - 1]), [" चरण में, “"], f(sound.dev), ["” अक्षर में हुआ। योनि "], f(YONI[info.yoni!.animal]), [", नाड़ी "], f({ Adi: "आद्य", Madhya: "मध्य", Antya: "अंत्य" }[info.nadi!]!), [", गण "], f(GANA[info.gana!][0]), ["; राशि "], f(L.rashi[c.p.Mo.sign]), [", जिसका स्वामी "], f(L.graha[lord]), [" है।"]],
      ] as Run[][];
    }
  },
};
