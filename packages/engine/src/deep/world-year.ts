/**
 * The lunar year as almanacs open it: its council of planets, and what two old books say of the year.
 *   The council: each office goes to the lord of the weekday on which the Sun makes a certain entry. The day runs from sunrise to sunrise. Almanacs that turn the day at midnight name
 *   another planet when the entry falls between midnight and sunrise, and `midnight` gives that one, which is why printed almanacs differ.
 *   Krishi Parashara 1.11-28: the king, minister, cloud and rain of the year, by arithmetic on the Shaka year and the Moon's place when the Sun enters Cancer.
 *   Brihat Samhita 19: the year, month and day of each planet.
 */
import { mod } from "../angle.ts";
import { DEFAULTS, grahaLon, type Settings } from "../chart.ts";
import type { Ephemeris } from "../ephemeris.ts";
import { whenReaches } from "../sky.ts";
import { jdFromMs, msFromJd } from "../time.ts";
import { signOf, type Graha } from "../zodiac.ts";
import { crossing } from "./sky-deep.ts";
import { lunarNewYear } from "./returns.ts";
import { AGE_DAYS, BIJA, KALI_JD, REVS } from "./siddhanta.ts";

const LORDS7: Graha[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa"];
/** id, office, what it looks after, the Sun's place that fixes it. Order of the almanac. */
const OFFICES: [id: string, name: string, over: string, at: number, event: string][] = [
  ["mantri", "Minister", "counsel and government", 0, "the Sun enters Aries"], ["megha", "Lord of clouds", "the rains", 200 / 3, "the Sun enters the star Ardra"], ["sasya", "Lord of crops", "the standing crop", 90, "the Sun enters Cancer"],
  ["sena", "Commander", "arms and safety", 120, "the Sun enters Leo"], ["dhana", "Lord of wealth", "treasure and trade", 150, "the Sun enters Virgo"], ["rasa", "Lord of juices", "sugar, oil, milk, salt", 180, "the Sun enters Libra"],
  ["dhanya", "Lord of grain", "the winter grain", 240, "the Sun enters Sagittarius"], ["nirasa", "Lord of dry goods", "metals, cloth, dry stores", 270, "the Sun enters Capricorn"], ["phala", "Lord of fruit", "fruit and flowers", 330, "the Sun enters Pisces"],
];
export interface Office { id: string; name: string; over: string; event: string; ms: number; planet: Graha; /** The planet of the civil weekday, where it differs. */ midnight: Graha | null }
export interface WorldYear {
  shaka: number; vikram: number; /** Place in the cycle of sixty, 0 = Prabhava: by the south's unbroken count, and the north's that follows Jupiter; `northTurns` is when the next name begins. */ south: number; north: number; northTurns: number;
  /** The new moon that opens the year, the sunrise of its first day, and the next such new moon. */ opens: number; firstDay: number; ends: number; leap: boolean;
  king: Graha; council: Office[];
  krishi: { king: Graha; minister: Graha; cloud: 0 | 1 | 2 | 3; /** Measures of rain (adhaka), and the Moon's sign that gives them. */ rain: number; moon: number; rains: string; people: string };
  samhita: string;
}
export const SIXTY = ("Prabhava Vibhava Shukla Pramoda Prajapati Angirasa Shrimukha Bhava Yuva Dhatri Ishvara Bahudhanya Pramathi Vikrama Vrisha Chitrabhanu Subhanu Tarana Parthiva Vyaya Sarvajit Sarvadhari Virodhi Vikriti Khara Nandana Vijaya Jaya Manmatha Durmukha " +
  "Hevilambi Vilambi Vikari Sharvari Plava Shubhakrit Shobhakrit Krodhi Vishvavasu Parabhava Plavanga Kilaka Saumya Sadharana Virodhikrit Paridhavi Pramadicha Ananda Rakshasa Nala Pingala Kalayukta Siddharthi Raudra Durmati Dundubhi Rudhirodgari Raktakshi Krodhana Kshaya").split(" ");
export const CLOUDS = [["Drona", "the earth has water in plenty"], ["Avarta", "rain in one region and not another"], ["Samvarta", "rain everywhere"], ["Pushkara", "water is hard to come by"]] as const;
/** Krishi Parashara 1.13-21, in our words: the rain under each king, and how the land and its people fare. */
export const KRISHI_KING: Record<Graha, [rain: string, people: string]> = {
  Su: ["middling rain", "little rain and steady wind, sore eyes and fevers about"], Mo: ["hard rain", "the earth is full of crops and people are well"], Ma: ["slow rain", "crops fail and there is sickness"], Me: ["the best of rain", "people are well, food is plenty and every crop comes up"],
  Ju: ["good rain", "people are steady in duty and mind, and the whole earth is rich"], Ve: ["the best of rain", "rulers prosper and there is money and grain"], Sa: ["no rain to speak of", "dust, wind, quarrels and sickness"], Ra: ["", ""], Ke: ["", ""],
};
/** Brihat Samhita 19.1-21, in our words. Varahamihira adds (19.22) that a planet weak, low or beaten in war gives less of its good. */
export const SAMHITA_YEAR: Record<Graha, string> = {
  Su: "Crops are thin, rivers run low and the heat is sharp even in winter. Great clouds give little rain, and rulers go to war.", Mo: "The sky fills with dark clouds and the land with clear water. Gardens flower, cows give much milk, and wheat, rice, barley and cane stand thick.",
  Ma: "Wind drives fires through villages and woods. Rain falls in some places only, the crop dries where it stands, and rulers do not look after their people.", Me: "Artists, writers, reckoners, players and the quick-witted do well. Learning and trade are in earnest, rulers give gifts to one another, and herbs are plenty.",
  Ju: "Worship is heard everywhere, the earth is rich in crops, cattle and horses, and high clouds give it all the water it wants.", Ve: "Rice and cane cover the ground, the tanks are full of lotus, good people are glad, and there is music and feasting among friends.",
  Sa: "Robbers and quarrels trouble the land. Wind breaks the trees, dust dims the Sun and Moon, the tanks dry, and rain is slow and falls in patches.", Ra: "", Ke: "",
};
/** The weekday's planet for the day that holds an instant: from its sunrise, and by the civil date at the place's mean time or the zone given. */
function dayLords(eph: Ephemeris, jd: number, lat: number, lon: number, zoneHours: number): { sun: Graha; civil: Graha } {
  const spot = { lat, lon }, lord = (t: number) => LORDS7[mod(Math.floor(t + 0.5 + zoneHours / 24) + 1, 7)]; let r = crossing(eph, "sun", jd - 1.05, spot, "rise", -0.8333);
  // Where the Sun does not rise there is only the civil day.
  while (r !== null) { const n = crossing(eph, "sun", r + 0.3, spot, "rise", -0.8333); if (n === null || n > jd) break; r = n; }
  return { sun: r === null ? lord(jd) : lord(r), civil: lord(jd) };
}
/** The year running at an instant, for a place. `zoneHours` is the clock's distance from Greenwich there; India's if left out. */
export async function worldYear(eph: Ephemeris, at: number, place: { lat: number; lon: number }, o: { settings?: Settings; zoneHours?: number } = {}): Promise<WorldYear> {
  const s = o.settings ?? DEFAULTS, zone = o.zoneHours ?? 5.5, { lat, lon } = place, y = await lunarNewYear(eph, at, s), open = jdFromMs(y.start); await eph.cover(open - 30, open + 400);
  const elong = (t: number) => mod(grahaLon(eph, "Mo", t, s) - grahaLon(eph, "Su", t, s), 360), rise = crossing(eph, "sun", open, { lat, lon }, "rise", -0.8333) ?? open, sun = (t: number) => grahaLon(eph, "Su", t, s);
  // The first lunar day is kept on the day whose sunrise it holds; when it holds none, on the day it lies in.
  const first = elong(rise) < 12 ? rise : (crossing(eph, "sun", rise - 1.1, { lat, lon }, "rise", -0.8333) ?? rise), king = dayLords(eph, first + 0.001, lat, lon, zone).sun;
  // Aries may be entered a little before or after the new moon of Chaitra's end: the year's own is the one within its span.
  const entry = (deg: number) => { const gone = mod(deg - sun(open), 360); return whenReaches(sun, deg, open + gone * 1.0147 - 6, 0.9856); };
  const council = OFFICES.map(([id, name, over, deg, event]): Office => { const t = entry(deg), d = dayLords(eph, t, lat, lon, zone); return { id, name, over, event, ms: msFromJd(t), planet: d.sun, midnight: d.civil === d.sun ? null : d.civil }; });
  const shaka = new Date(msFromJd(first) + zone * 36e5).getUTCFullYear() - 78, num = mod(shaka * 3 + 2, 7), ruler = LORDS7[mod(num - 1, 7)], minister = LORDS7[mod(num + 2, 7)], cloud = mod(shaka + 3, 4) as 0 | 1 | 2 | 3, moon = signOf(grahaLon(eph, "Mo", entry(90), s));
  // 1.27-28: Gemini, Aries, Taurus, Pisces a hundred measures; Leo and Sagittarius half of that; Virgo and Capricorn eighty; Cancer, Aquarius, Scorpio, Libra ninety-six.
  const rain = [100, 100, 100, 96, 50, 80, 96, 96, 50, 80, 96, 100][moon];
  // Surya Siddhanta 1.55: Jupiter's mean signs since the age began, counted from Vijaya, the 27th of the sixty, with the correction of about 1500 that almanacs keep. The year has the name running when it opens.
  const signs = ((jdFromMs(y.start) - KALI_JD) * (REVS.Ju + BIJA.Ju!) * 12) / AGE_DAYS, north = mod(Math.floor(signs) + 26, 60), northTurns = msFromJd(KALI_JD + (Math.ceil(signs) * AGE_DAYS) / ((REVS.Ju + BIJA.Ju!) * 12));
  return { shaka, vikram: shaka + 135, south: mod(shaka + 11, 60), north, northTurns, opens: y.start, firstDay: msFromJd(first), ends: y.end, leap: !!y.leap, king, council, krishi: { king: ruler, minister, cloud, rain, moon, rains: KRISHI_KING[ruler][0], people: KRISHI_KING[ruler][1] }, samhita: SAMHITA_YEAR[king] };
}
