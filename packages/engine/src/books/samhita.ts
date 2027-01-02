/**
 * Brihat Samhita of Varahamihira: what the sky says for the world. Chapters 4 to 10, 17, 18, 20 and 39 to 41: the Moon's horns, eclipses, the courses of the five planets, their wars, the crops, goods and prices.
 * Given two dates and a place, it lists what happens overhead and what the book reads in it. Our words, from the Sanskrit in `library/samhita.json`, read beside N. Chidambaram Iyer's English of 1884.
 *
 * Where we had to choose:
 * - A planet is first and last seen by the degrees of time the siddhantas give (Surya Siddhanta 9), for the place asked.
 * - Months end at the new Moon. That is the book's own way: rain conceived in the dark half of Pausha falls 195 days on, in the bright half of Shravana (21.7, 21.9), which fits no other count. Where months end at the full Moon, the Sun's eclipse falls in the month that follows; `also` names it.
 * - A star is "gone through" when the planet enters its 13 degrees 20 minutes, not when it touches the star itself.
 * - The loser of a war is the planet to the south (17.9). The next verse lets a large, bright one win even from there; where the southern one is Venus, or Jupiter against anyone but her, the line says so and leaves it to the eye.
 * - An eclipse's extent is what the place asked sees of it, and the world's best where nothing is seen. The shape of the young Moon is the lean of the line through her tips: level within 4 degrees, a boat to 17, a plough from 24 to 37, upright from 72.
 * - "In one rksha" (20.6) is read as one sign. Where 39.2 and 40.13 ask for strong planets, strength is not weighed: to be there, or to look, is enough.
 * - Iyer puts Jyeshtha in Mercury's Papa course and Vishakha in his Tikshna; the Sanskrit (7.10, 7.12) has them the other way, and adds Pausha to the months of 7.17. We follow the Sanskrit.
 * - Colours, haloes, dust, meteors and the rest that an eye must see are not here. Nor are 5.19-25 (seven gods take the eclipse seasons by turns), for the count's beginning is not given.
 * Not yet worked: 5.64-68, 6.8-10, 7.2-7, 8.15, 9.38-43, 20.7 in part and 20.8, which need a planet's path against single stars or the order of its rising.
 *
 * `says` can be read by anyone. `dark` holds what the verse says of war, plague, famine and the fall of rulers; `lands` the peoples it says will suffer. Both are history, shown only when an astrologer asks.
 * Left out: what is said of castes, of women and of the unborn (parts of 5.28-32, 5.37, 5.71-80, 5.83-86, 9.12-17, 10.7-10, 17.17).
 */
import { jdFromMs, msFromJd, mod, norm360, signOf, NAK, nakOf, grahaLon, riseSet, ttFromUt, DEFAULTS, NAKSHATRAS, SIGNS, GRAHAS, type Ephemeris, type Graha, type Settings } from "../index.ts";
import { eclipses, localEclipse, type Eclipse } from "../deep/eclipses.ts";
import { crescent, newMoonAfter, topocentric, visibility, warsBetween, type Spot } from "../deep/sky-deep.ts";
import { entries, lunarMonth, meetings } from "../deep/returns.ts";
import { openSky, stations } from "../deep/search.ts";

export type Tone = "good" | "hard" | "mixed";
export type About = "rain" | "crops" | "prices" | "trade" | "health" | "peace" | "people";
export interface Omen {
  /** Chapter and verse. */ at: string; when: number; /** When it ends, for what lasts. */ till?: number;
  kind: "eclipse" | "war" | "cover" | "turn" | "star" | "seen" | "year" | "meeting" | "crops" | "horns" | "price"; planets: Graha[];
  /** What happens in the sky. */ sky: string; /** What the book says of it, fit for anyone. Empty when all it says is dark. */ says: string; tone: Tone; about: About[];
  /** War, plague, famine, the fall of rulers. */ dark?: string; /** Peoples and lands it names for harm, by their old names. */ lands?: string;
  /** False when the place asked cannot see it. */ here?: boolean; /** The month by the other way of counting. */ also?: string;
}
type Row = [at: string, says: string, tone: Tone, about: string, dark?: string, lands?: string];
const G = Object.fromEntries(Object.entries({ Su: "the Sun", Mo: "the Moon", Ma: "Mars", Me: "Mercury", Ju: "Jupiter", Ve: "Venus", Sa: "Saturn", Ra: "Rahu", Ke: "Ketu" })) as Record<Graha, string>;
export const MONTH_NAMES = ["Chaitra", "Vaishakha", "Jyeshtha", "Ashadha", "Shravana", "Bhadrapada", "Ashwina", "Kartika", "Margashirsha", "Pausha", "Magha", "Phalguna"];

/** 5.69-80: an eclipse in each lunar month, Chaitra first. */
export const ECLIPSE_MONTH: Row[] = [
  ["5.74", "Rain falls in some places and not in others. Hard on painters, writers, singers and dealers in gold.", "mixed", "rain trade", "", "Pundra, Odra, Kekaya, Ashmaka"],
  ["5.75", "Cotton, sesame and green gram suffer; otherwise food is plentiful.", "mixed", "crops", "", "Ikshvaku, Yaudheya, Shaka, Kalinga"],
  ["5.76", "Crops and rain are poor; large companies and gentle people suffer.", "hard", "crops rain people", "", "Shalva, Nishada"],
  ["5.77", "Wells, embankments and streams fail, and rain falls in patches. Hard on those who live by fruit and roots.", "hard", "rain crops", "", "Gandhara, Kashmira, Pulinda, China"],
  ["5.78", "Horses and the autumn crop suffer; elsewhere the earth is full of food and glad people.", "mixed", "crops people", "", "Kashmira, Pulinda, China, Yavana, Kurukshetra, Gandhara, the middle country, Kamboja"],
  ["5.79", "Food is plentiful.", "good", "crops", "", "Kalinga, Vanga, Magadha, Surashtra, Suvira, Darada, Ashmaka"],
  ["5.80", "Food is very plentiful. Hard on surgeons and physicians.", "mixed", "crops people", "", "Kamboja, China, Yavana, Bahlika, the banks of the Sindhu, Anarta, Pundra, Kirata"],
  ["5.69", "Well-being, with plenty of food. Hard on those who live by fire.", "mixed", "crops people", "The king of Kalinga falls with his ministers.", "Magadha, Koshala, Kalmasha, Shurasena, Kashi, the rulers of the east"],
  ["5.70", "Good rain, well-being and plenty. Wild animals suffer.", "good", "rain crops", "", "Kashmira, Koshala, Pundra, Aparanta"],
  ["5.71", "Little rain.", "hard", "rain", "Fear of famine.", "Saindhava, Kukura, Videha"],
  ["5.72", "Rain as the farmers would have it. Elephants and horses suffer, and those who keep to study and duty.", "mixed", "rain crops", "", "Vanga, Anga, Kashi"],
  ["5.73", "Hard on dancers, crops, bow-makers and ascetics.", "hard", "crops people", "", "Vanga, Ashmaka, Avanti, Mekala"],
];
/** 5.35-42: the sign the Sun or Moon is eclipsed in. */
export const ECLIPSE_SIGN: Row[] = [
  ["5.35", "Hard on those who live by arms and by fire.", "hard", "people", "", "Panchala, Kalinga, Shurasena, Kamboja, Odra, Kirata"],
  ["5.36", "Hard on herdsmen, cattle and their owners, and people who have risen high.", "hard", "people"],
  ["5.37", "Hard on rulers, the strong, and those skilled in the arts.", "hard", "people", "", "the banks of the Yamuna, Bahlika, Matsya, Suhma"],
  ["5.38", "Food grain suffers.", "hard", "crops", "", "Abhira, Shabara, Pahlava, Malla, Matsya, Kuru, Shaka, Panchala"],
  ["5.39", "Hard on people of the hills and forests, and on rulers.", "hard", "people", "", "Pulinda, Mekala"],
  ["5.39", "Hard on crops and rice lands, poets, writers and singers.", "hard", "crops people", "", "Ashmaka, Tripura"],
  ["5.40", "Hard on traders and on good people.", "hard", "trade people", "", "Avanti, Aparanta, Dasharna, Maru, Kachchha"],
  ["5.40", "Trees suffer.", "hard", "crops", "", "Udumbara, Madra, Chola, Yaudheya"],
  ["5.41", "Hard on ministers, fine horses, physicians, merchants and masters of arms.", "hard", "people trade", "", "Videha, Malla, Panchala"],
  ["5.41", "Hard on fish, ministers' houses, healers by herb and charm, and old soldiers.", "hard", "people"],
  ["5.42", "Hard on people of the inner hills and the west, carriers and thieves.", "hard", "people", "", "Abhira, Darada, Simhapura, Barbara"],
  ["5.42", "Hard on the goods of sea and shore, the learned, and those who live by water.", "hard", "trade people"],
];
/** 5.28-31: which sixth of its path overhead the eclipsed one stands in when it begins. */
const SIXTH: Row[] = [ // the last sixth names only women and the lowest caste, and is left out
  ["5.28", "Hard on those who live by fire.", "hard", "people"], ["5.29", "Hard on farmers, merchants and captains.", "hard", "people trade"], ["5.29", "Hard on craftsmen and ministers.", "hard", "people"],
  ["5.30", "Grain sells at a fair price.", "good", "prices", "Hard on rulers.", "the middle country"], ["5.30", "Hard on grazing animals, ministers and the inner court.", "hard", "people"],
];
/** 5.60-62: the planets that look on. */
const LOOKS: Partial<Record<Graha, Row>> = {
  Me: ["5.60", "Mercury looks on: ghee, honey and oil run short.", "hard", "trade prices", "Rulers suffer."], Ma: ["5.60", "", "hard", "peace", "Mars looks on: war, fire and thieves."],
  Ve: ["5.61", "Venus looks on: crops are spoilt and troubles are many.", "hard", "crops"], Sa: ["5.61", "Saturn looks on: rain fails.", "hard", "rain", "Famine and thieves."],
  Ju: ["5.62", "Jupiter looks on: whatever ill the other planets' sight brings goes out, as fire does under water.", "good", "people"],
};
/** 17.13-26: what suffers when one planet is beaten by another. WAR[loser][winner]. */
export const WAR: Partial<Record<Graha, Partial<Record<Graha, Row>>>> = {
  Ma: { Ju: ["17.13", "Hard on travellers and those who live by fire.", "hard", "people", "", "Bahlika"], Me: ["17.13", "", "hard", "people", "", "Shurasena, Kalinga, Shalva"], Sa: ["17.14", "Townsmen come out ahead and the common people are worn down.", "mixed", "people"], Ve: ["17.14", "Storehouses suffer.", "hard", "crops trade"] },
  Me: { Ma: ["17.15", "Hard on trees, rivers and ascetics.", "hard", "crops people", "", "Ashmaka, the north"], Ju: ["17.16", "Hard on rich townsmen and on thieves.", "hard", "people", "The earth shakes.", "Trigarta, the hill countries"], Sa: ["17.17", "Hard on boatmen, soldiers, the rich and all that grows in water.", "hard", "people"], Ve: ["17.17", "Fire breaks out; crops, clouds and travellers suffer.", "hard", "crops rain"] },
  Ju: { Ve: ["17.18", "Cattle and crops suffer.", "hard", "crops", "", "Kuluta, Gandhara, Kekaya, Madra, Shalva, Vatsa, Vanga"], Ma: ["17.19", "Cattle suffer.", "hard", "crops", "Rulers suffer.", "the middle country"], Sa: ["17.19", "", "hard", "people", "", "Arjunayana, Vasati, Yaudheya, Shibi"], Me: ["17.20", "Hard on truthful people and those who bear arms.", "hard", "people", "", "the middle country"] },
  Ve: { Ju: ["17.21", "Rain is held back.", "hard", "rain", "The best of those who march out are lost.", "Koshala, Kalinga, Vanga, Vatsa, Matsya, the middle country, Shurasena"], Ma: ["17.23", "", "hard", "peace", "Captains fall and rulers fight."], Me: ["17.23", "Milk is short and rain is light.", "hard", "rain crops", "", "the hill countries"], Sa: ["17.24", "Hard on people of the first merit, those who live by arms, and water creatures.", "hard", "people"] },
  Sa: { Ve: ["17.25", "Prices rise; snakes and birds suffer.", "hard", "prices"], Ma: ["17.25", "", "hard", "people", "", "Tangana, Andhra, Odra, Kashi, Bahlika"], Me: ["17.26", "Hard on traders, birds, cattle and snakes.", "hard", "trade", "", "Anga"], Ju: ["17.26", "", "hard", "people", "", "Mahishaka, Shaka"] },
};
/** 4.22-26: the Moon covers a planet, with the months its effect lasts. */
const COVER: Partial<Record<Graha, [Row, number | null]>> = {
  Ve: [["4.22", "", "hard", "people", "", "Magadha, Yavana, Pulinda, Nepala, Bhringi, Maru, Kachchha, Surashtra, Madra, Panchala, Kekaya, Kuluta, Ushinara"], 7], Ju: [["4.23", "Food grain and the hills suffer.", "hard", "crops", "", "Gandhara, Sauvira, Sindhu, Kira, Dravida"], 10],
  Ma: [["4.24", "", "hard", "peace", "Rulers who march out are lost with their mounts.", "Trigarta, Malava, Kulinda, Shibi, Ayodhya, Kuru, Matsya, Shukti"], 6], Sa: [["4.25", "", "hard", "people", "Ministers suffer.", "Yaudheya, Kuru, Arjunayana, the rulers of the east"], 10],
  Me: [["4.26", "For most of the world a golden age.", "good", "people", "", "Magadha, Mathura, the banks of the Vena"], null],
};
/** 6.1-5: Mars turns back so many stars on from the one in which he was first seen. */
const MARS_TURN: [upTo: number, name: string, row: Row][] = [
  [9, "Ushna, the hot face", ["6.1", "When he is next seen, hard on those who live by fire.", "hard", "people"]], [12, "Ashrumukha, the face in tears", ["6.2", "When he is next seen, juices are spoilt, rain fails and illness spreads.", "hard", "rain crops health"]],
  [14, "Vyala, the beast", ["6.3", "When he next sets, hard on boars, snakes and wild animals, but food is plentiful.", "mixed", "crops"]], [16, "Rudhiranana, the bloody face", ["6.4", "Ailments of the mouth, and some fear, but food is plentiful.", "mixed", "health crops"]], [18, "Asimushala, the sword and club", ["6.5", "As he turns forward again, rain fails and robbers trouble people.", "hard", "rain people", "Fear of arms."]],
];
/** 6.11 and 6.12: stars where Mars drives off the clouds, and stars where his passing and his first sight are praised. Three are in both. */
const MARS_DRY = [3, 21, 18, 11, 20, 25, 17], MARS_GOOD = [21, 9, 6, 12, 18, 24, 0, 15, 3];
/** 7.8-14: Mercury's seven courses by the star he is first seen in, and how many days each holds. */
export const COURSES: [name: string, stars: number[], days: number, tone: Tone][] = [["Prakrita", [14, 1, 3, 2], 40, "good"], ["Mishra", [4, 5, 9, 8], 30, "mixed"], ["Sankshipta", [7, 6, 10, 11], 22, "mixed"], ["Tikshna", [24, 25, 17, 0, 26], 18, "hard"], ["Yogantika", [18, 19, 20], 9, "hard"], ["Ghora", [21, 13, 22, 23], 15, "hard"], ["Papa", [12, 16, 15], 11, "hard"]];
/** 8.1-14: the year takes the name of the star Jupiter is first seen in. */
export const JUPITER_YEAR: Row[] = [
  ["8.8", "Light rain and dear food, yet well-being; rulers are mild, and stores of grain grow. Handsome people suffer.", "mixed", "rain prices people"], ["8.9", "People and rulers are dutiful, fearless and glad; every crop succeeds.", "good", "people crops"],
  ["8.10", "The leading people of every group are troubled; grain suffers, except millet and pulses.", "hard", "people crops"], ["8.11", "Crops in some places, no rain in others; gains are middling and rulers are harried.", "mixed", "crops rain"],
  ["8.12", "Well-being; crops ripen as they should. Cheats and their followers suffer.", "good", "crops people"], ["8.13", "What grows on vines does well, and so does the first crop; the second fails. Plenty here, fear there.", "mixed", "crops"],
  ["8.14", "Rain without a break; people are glad and well, living things grow strong, and there is food for all.", "good", "rain crops people"], ["8.3", "Hard on carters, those who live by fire, and cattle; illness. Red and yellow flowers do well.", "hard", "people health", "Arms are taken up."],
  ["8.4", "Rain fails; animals, rats, locusts and birds eat the crops; illness, and friends among rulers fall out.", "hard", "rain crops health"], ["8.5", "A good year for the world. Rulers give up their quarrels, and grain is two or three times cheaper.", "good", "prices peace"],
  ["8.6", "Forefathers are honoured and hearts are warm. Health, rain and fair prices, and friends are won.", "good", "health rain prices people"], ["8.7", "Well-being, rain and crops only here and there; thieves are strong and rulers harsh.", "mixed", "rain crops people"],
];
/** 8.2: Krittika opens Kartika. Two stars to a year; three to the fifth, eleventh and twelfth. */
const YEAR_OF = (nak: number) => { const k = mod(nak - 2, 27); let n = 0; for (let y = 0; y < 12; y++) { n += y === 4 || y === 10 || y === 11 ? 3 : 2; if (k < n) return (7 + y) % 12; } return 6; };
/** 9.2-3 and 9.9: Venus's nine lanes, from the best to the worst. */
export const LANES: [name: string, meaning: string, stars: number[], says: string, tone: Tone][] = [["Naga", "serpent", [14, 1, 2], "the best of times", "good"], ["Gaja", "elephant", [3, 4, 5], "very good", "good"], ["Airavata", "Indra's elephant", [6, 7, 8], "good", "good"], ["Vrishabha", "bull", [9, 10, 11], "fair", "mixed"], ["Go", "cow", [0, 26, 24, 25], "middling", "mixed"], ["Jaradgava", "old ox", [21, 22, 23], "a little short", "mixed"], ["Mriga", "deer", [16, 17, 18], "poor", "hard"], ["Aja", "goat", [12, 15, 13], "hard", "hard"], ["Dahana", "fire", [19, 20], "the hardest", "hard"]];
/** 9.10-20: the six rounds of stars in which Venus is first seen. */
const ROUNDS: [from: number, count: number, row: Row][] = [
  [1, 4, ["9.10", "Food is plentiful.", "good", "crops", "", "Vanga, Anga, Mahisha, Bahlika, Kalinga"]], [5, 4, ["9.12", "Water and crops beyond measure.", "good", "rain crops"]], [9, 5, ["9.14", "Crops are lost, with hunger and thieves about.", "hard", "crops people"]],
  [14, 3, ["9.16", "Freedom from fear, and plenty. Friends fall out.", "mixed", "people crops"]], [17, 5, ["9.18", "Hunger, thieves and illness.", "hard", "health crops", "", "Kashmira, Ashmaka, Matsya, the banks of the Charudevi, Avanti"]], [22, 6, ["9.20", "Wealth, herds and grain in plenty, with fear in a few places.", "good", "crops people"]],
];
/** 9.24-35: Venus in each star, Ashwini first. */
export const VENUS_STAR: Row[] = [
  ["9.35", "Hard on those who keep horses.", "hard", "people"], ["9.35", "", "hard", "people", "", "Kirata, Yavana"], ["9.24", "Rivers overrun their banks, until high ground and low look one.", "mixed", "rain"], ["9.25", "", "hard", "people", "If she cuts through the cart of Rohini, the earth is strewn with hair and bone, like one under a penance."],
  ["9.26", "Juices and crops are lost.", "hard", "crops"], ["9.26", "Water pours down.", "mixed", "rain", "", "Koshala, Kalinga"], ["9.27", "", "hard", "people", "Great misrule.", "Ashmaka, Vidarbha"], ["9.27", "Full rain; singers and players are harassed.", "mixed", "rain"],
  ["9.28", "Snakes give much trouble.", "hard", "people"], ["9.28", "Plentiful rain. Chief ministers come to harm.", "mixed", "rain"], ["9.29", "Clouds let go their water.", "good", "rain", "", "Shabara, Pulinda"], ["9.29", "It brings rain.", "good", "rain", "", "Kuru, Jangala, Panchala"],
  ["9.30", "Water is held back. Hard on painters.", "hard", "rain", "", "Kuru"], ["9.30", "Fine rain. Hard on well-diggers and birds.", "mixed", "rain"], ["9.31", "Plentiful rain. Envoys, traders and boatmen meet bad dealing.", "mixed", "rain trade"], ["9.31", "Good rain, and fear for traders.", "mixed", "rain trade"],
  ["9.32", "Rain fails.", "hard", "rain", "Warriors quarrel."], ["9.32", "Rain fails.", "hard", "rain", "Chief warriors suffer."], ["9.32", "Rain fails. Hard on root-gatherers and physicians.", "hard", "rain people"],
  ["9.33", "What grows in water suffers.", "hard", "crops"], ["9.33", "Illnesses flare up.", "hard", "health"], ["9.33", "Ailments of the ear.", "hard", "health"], ["9.33", "Fear for false teachers.", "mixed", "people"], ["9.34", "Hard on those who sell drink.", "hard", "trade"], ["9.34", "It brings rain. Hard on gamblers.", "mixed", "rain", "", "Kuru, Panchala"],
  ["9.35", "Fruit and roots wither.", "hard", "crops"], ["9.35", "Hard on travellers.", "hard", "people"],
];
/** 10.1-18: Saturn in each star. `W` marks 10.1, much water; `S` 10.2, well-being without much rain. */
export const SATURN_STAR: Row[] = [
  ["10.3", "Hard on horses and grooms, poets, physicians and ministers.", "hard", "people"], ["10.3", "Much water on the earth. Hard on dancers, players and singers.", "mixed", "rain people"], ["10.4", "Hard on those who live by fire, and on captains.", "hard", "people"], ["10.4", "Hard on carters.", "hard", "people", "", "Koshala, Madra, Kashi, Panchala"],
  ["10.5", "Hard on those who offer sacrifice, and on worthy people.", "hard", "people", "", "Vatsa, the middle country"], ["10.5", "Much water on the earth. Hard on oil-pressers, washermen and thieves.", "mixed", "rain people", "", "Parata, Ramatha"], ["10.6", "", "hard", "people", "", "the five rivers, the borders, Surashtra, Sindhu, Sauvira"], ["10.6", "Hard on bell-ringers, criers, traders, cheats and flowers.", "hard", "people trade", "", "Yavana"],
  ["10.7", "Well-being, without much rain. Hard on snakes and water plants.", "mixed", "rain"], ["10.7", "Hard on storehouses and traders.", "hard", "trade crops", "", "Bahlika, China, Gandhara, Shulika, Parata"], ["10.8", "Much water on the earth. Hard on those who sell juices.", "mixed", "rain trade", "", "Maharashtra"], ["10.8", "Hard on jaggery, salt and water, rulers and those who live by alms.", "hard", "trade people", "", "Takshashila"],
  ["10.9", "Much water on the earth. Hard on barbers, potters and oilmen, physicians, tailors, garland-makers and elephant-catchers.", "mixed", "rain people", "", "Koshala"], ["10.10", "Hard on writers, painters and painted ware.", "hard", "people trade"], ["10.10", "Much water on the earth. Hard on envoys, charioteers, sailors and actors.", "mixed", "rain people", "", "Magadha"], ["10.11", "Saffron, lac, madder, safflower and the crops are lost.", "hard", "crops trade", "", "Trigarta, China, Kuluta"],
  ["10.12", "Friends fall out. Hard on ministers and bell-ringers.", "hard", "people", "", "Kuluta, Tangana, Khasa, Kashmira"], ["10.13", "Well-being, without much rain. Hard on priests of the court, brave men in favour, and guilds.", "mixed", "rain people"], ["10.13", "Hard on fruit, herbs and soldiers.", "hard", "crops people", "Hunger, arms and drought.", "Kashi, Koshala, Panchala"],
  ["10.14", "", "hard", "people", "", "Anga, Vanga, Koshala, Girivraja, Magadha, Pundra, Mithila, Tamralipti"], ["10.15", "", "hard", "people", "", "Dasharna, Yavana, Ujjayini, Shabara, Pariyatra, Kuntibhoja"], ["10.16", "Much water on the earth. Hard on officers of state, physicians and priests.", "mixed", "rain people", "", "Kalinga"], ["10.16", "Those in charge of money prosper.", "good", "trade", "The king of Magadha wins."],
  ["10.17", "Well-being, without much rain. Hard on physicians, poets, and those who live by drink and trade.", "mixed", "rain trade"], ["10.17", "Hard on physicians, poets, and those who live by drink, trade and statecraft.", "hard", "people trade"], ["10.17", "Hard on rivers, cart-makers and gold.", "hard", "trade"], ["10.18", "Hard on servants of the state and the autumn crop.", "hard", "crops people", "", "Krauncha, Shabara, Yavana"],
];
/** 40.2-8: the goods of each sign. */
export const GOODS = ["cloth, wool, lentils, wheat, resin, barley, herbs of dry ground, gold", "cloth, flowers, wheat, rice, barley, buffaloes, cattle", "grain, autumn vines, lotus roots, cotton", "kodo millet, plantain, grass, fruit, bulbs, leaves, bark", "husked grain, juices, hides, jaggery", "linseed, peas, horse gram, wheat, green gram, beans", "black gram, barley, wheat, mustard", "sugar cane, irrigated crops, iron, sheep and goats", "horses, salt, cloth, weapons, sesame, grain, roots", "trees and shrubs, irrigated crops, sugar cane, gold, iron", "water fruits, flowers, gems, painted things", "pearls and shells, diamonds, oils, fish"];
/** 41.3-12: an omen at the new or full Moon, an eclipse among them, while the Sun is in each sign: what to lay in, when to sell, and how much it brings. */
export const STORE: [at: string, goods: string, months: number, gain: string][] = [["41.3", "summer grain", 4, "a gain"], ["41.3", "wild roots and fruit", 4, "a gain"], ["41.4", "juices of every kind, and grain", 6, "a large gain"], ["41.5", "honey, perfume, oil, ghee and treacle", 2, "double, and a loss sooner or later than that"], ["41.6", "gold, gems, leather, armour, arms, pearls and silver", 5, "a gain, and a loss sooner or later than that"], ["41.7", "fly-whisks, donkeys, camels and horses", 6, "double"], ["41.8", "woven goods, gems, blankets, glass, yellow flowers and grain", 6, "double"], ["41.9", "fruit, bulbs, roots and gems", 24, "double"], ["41.10", "saffron, conches, coral, glass and pearls", 6, "double"], ["41.11", "metal vessels and grain", 1, "double"], ["41.11", "metal vessels and grain", 1, "double"], ["41.12", "roots, fruit, bulbs, vessels and gems", 6, "the gain wished for"]];

const KIND: Record<string, Graha> = { mars: "Ma", mercury: "Me", jupiter: "Ju", venus: "Ve", saturn: "Sa" }, BODY = { Ma: "mars", Me: "mercury", Ju: "jupiter", Ve: "venus", Sa: "saturn" } as const, SOFT: Graha[] = ["Ju", "Ve", "Me"], HARD: Graha[] = ["Ma", "Sa", "Ra", "Ke"];
const ord = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? "th"}`, far = (from: number, to: number) => mod(to - from, 12) + 1, STAR = (i: number) => NAKSHATRAS[i].en, SIGN = (i: number) => SIGNS[i].en, cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** Full sight, by sign: all see the 7th; Mars the 4th and 8th, Jupiter the 5th and 9th, Saturn the 3rd and 10th. */
const looks = (g: Graha, from: number, to: number) => { const n = far(from, to); return n === 7 || (g === "Ma" && (n === 4 || n === 8)) || (g === "Ju" && (n === 5 || n === 9)) || (g === "Sa" && (n === 3 || n === 10)); };
const put = (r: Row, o: Pick<Omen, "when" | "kind" | "planets" | "sky"> & Partial<Omen>): Omen => ({ at: r[0], says: r[1], tone: r[2], about: r[3].split(" ") as About[], ...(r[4] ? { dark: r[4] } : {}), ...(r[5] ? { lands: r[5] } : {}), ...o });

export interface Crops { /** The entry that decides it. */ at: number; crop: "summer" | "autumn"; sign: number; for: { at: string; why: string }[]; against: { at: string; why: string }[] }
export interface Goods { sign: number; goods: string; /** Planets that make them plentiful here, and planets that make them dear. */ more: Graha[]; less: Graha[]; /** A kindly planet looks on, and eases the harm (40.13). */ eased: boolean; verdict: "plentiful" | "dear" | "mixed" }

const signsAt = (eph: Ephemeris, jd: number, s: Settings) => Object.fromEntries(GRAHAS.map((g) => [g, signOf(grahaLon(eph, g, jd, s))])) as Record<Graha, number>;
/** Chapter 39, Badarayana's rules: the summer crop from the Sun's entry into Scorpio, the autumn crop from his entry into Taurus. */
export function cropsAt(eph: Ephemeris, at: number, settings: Partial<Settings> = {}): Crops {
  const s = { ...DEFAULTS, ...settings }, S = signsAt(eph, jdFromMs(at) + 1e-4, s), a = S.Su, h = (g: Graha) => far(a, S[g]), out: Crops = { at, crop: a === 7 ? "summer" : "autumn", sign: a, for: [], against: [] }, yes = (n: string, why: string) => out.for.push({ at: "39." + n, why }), no = (n: string, why: string) => out.against.push({ at: "39." + n, why });
  const list = (l: Graha[]) => cap(l.map((g) => G[g]).join(" and ")), seen = (sign: number) => SOFT.filter((g) => looks(g, S[g], sign)), two = HARD.filter((g) => h(g) === 2), seven = HARD.filter((g) => h(g) === 7), six = HARD.filter((g) => h(g) === 6), twelve = HARD.filter((g) => h(g) === 12), round = SOFT.filter((g) => [1, 4, 7, 10].includes(h(g)));
  if (round.length) yes("2", `${list(round)} in a quarter from the Sun`); else if (seen(a).length) yes("2", `${list(seen(a))} looks at the Sun`);
  if ((h("Ju") === 4 && h("Mo") === 10) || (h("Ju") === 10 && h("Mo") === 4)) yes("3", "Jupiter and the Moon in the 4th and 10th from the Sun");
  for (const n of [2, 12]) { const l = (["Ve", "Me"] as Graha[]).filter((g) => h(g) === n); if (l.length) yes("4", `${list(l)} ${ord(n)} from the Sun${looks("Ju", S.Ju, S[l[0]]) ? ", and Jupiter looks on: an abundant crop" : ""}`); }
  if (SOFT.some((g) => h(g) === 2) && SOFT.some((g) => h(g) === 12) && h("Ju") === 7 && h("Mo") === 7) yes("5", "the Sun between kindly planets, Jupiter and the Moon facing him: the fullest crop");
  if (h("Ju") === 2) yes("5", "Jupiter 2nd from the Sun as he enters: half a crop");
  if (h("Ve") === 11 && h("Mo") === 4 && h("Me") === 2) yes("6", `Venus 11th, the Moon 4th and Mercury 2nd from the Sun: the fullest crop${h("Ju") === 10 ? ", and the best for cattle" : ""}`);
  if (h("Ju") === 4 && h("Mo") === 7 && h("Ma") === 3 && h("Sa") === 3) yes("7", "Jupiter 4th, the Moon 7th, Mars and Saturn 3rd: a great crop, with illness and a foreign army after");
  if (two.length && twelve.length) no("8", `the Sun shut between ${G[two[0]]} and ${G[twelve[0]]}`);
  if (seven.length && !six.length && !(seven.length > 1)) no("8", `${list(seven)} faces the Sun: what comes up is lost`);
  if (two.length && !seen((a + 1) % 12).length) no("9", `${list(two)} 2nd from the Sun with no kindly sight: the first sowing is lost, the later one does well`);
  if (seven.length > 1) no("10", `${list(seven)} face the Sun${seen((a + 6) % 12).length ? "; kindly planets look on, so not everywhere" : ""}`);
  if (six.length && seven.length) yes("11", `${list([six[0], seven[0]])} 6th and 7th from the Sun: a crop, and prices fall`);
  return out;
}
/** Chapter 40: which goods the sky of a moment makes plentiful, and which dear. */
export function goodsAt(eph: Ephemeris, at: number, settings: Partial<Settings> = {}): Goods[] {
  const S = signsAt(eph, jdFromMs(at), { ...DEFAULTS, ...settings });
  return GOODS.map((goods, sign) => {
    const h = (g: Graha) => far(sign, S[g]), more: Graha[] = [], less: Graha[] = [];
    if ([4, 10, 2, 11, 7, 9, 5].includes(h("Ju"))) more.push("Ju"); if ([2, 11, 10, 5, 8].includes(h("Me"))) more.push("Me"); ([6, 7].includes(h("Ve")) ? less : more).push("Ve");
    for (const g of ["Su", "Ma", "Sa"] as Graha[]) ([3, 6, 10, 11].includes(h(g)) ? more : less).push(g);
    return { sign, goods, more, less, eased: SOFT.some((g) => looks(g, S[g], sign)), verdict: more.length >= less.length + 2 ? "plentiful" : less.length >= more.length + 2 ? "dear" : "mixed" };
  });
}

/** The Moon's horns on the evening she is first seen: how far one tip stands above the other, as a share of the whole width. Positive when the northern is higher. */
export function hornTilt(eph: Ephemeris, jdUT: number, spot: Spot): number {
  const m = topocentric(eph, "moon", jdUT, spot), u = topocentric(eph, "sun", jdUT, spot), R = Math.PI / 180;
  // Direction from the Moon to the Sun on the face of the sky: x along the horizon to the right (north, for one who faces west), y up.
  const dAz = (norm360(u.az - m.az + 180) - 180) * R, x = Math.cos(u.alt * R) * Math.sin(dAz), y = Math.sin(u.alt * R) * Math.cos(m.alt * R) - Math.cos(u.alt * R) * Math.sin(m.alt * R) * Math.cos(dAz);
  // The line of the tips stands square to that direction; the northern tip is the one to the right.
  return ((y < 0 ? 1 : -1) * x) / Math.hypot(x, y);
}

/** Everything the book reads in the sky between two instants, in order of time. */
export async function worldSigns(eph: Ephemeris, from: number, to: number, spot: Spot, settings: Partial<Settings> = {}): Promise<Omen[]> {
  const s = { ...DEFAULTS, ...settings }, a = jdFromMs(from), b = jdFromMs(to), out: Omen[] = [], lon = (g: Graha, jd: number) => grahaLon(eph, g, jd, s), star = (g: Graha, jd: number) => nakOf(lon(g, jd)).index, sign = (g: Graha, jd: number) => signOf(lon(g, jd));
  await eph.cover(a - 800, b + 60);
  // ---- Eclipses, chapter 5
  let before: Eclipse | null = eclipses(eph, a - 20, a).at(-1) ?? null;
  for (const e of eclipses(eph, a, b)) {
    if (e.kind === "lunar" && e.type === "penumbral") continue;
    const ms = msFromJd(e.jdUT), who: Graha = e.kind === "solar" ? "Su" : "Mo", z = sign(who, e.jdUT), m = await lunarMonth(eph, e.kind === "solar" ? ms - 432e5 : ms, s), here = localEclipse(eph, e, spot), name = `${e.type === "total" ? "Total" : e.type === "annular" ? "Ring" : e.type === "hybrid" ? "Ring and total" : "Partial"} eclipse of ${G[who]}`, base = { when: ms, kind: "eclipse" as const, planets: [who, e.node] as Graha[], here: here.visible };
    const also = e.kind === "solar" ? { also: MONTH_NAMES[(m.index + 1) % 12] } : {}, where = `in ${SIGN(z)}, under ${STAR(star(who, e.jdUT))}`;
    out.push(put(ECLIPSE_MONTH[m.index], { ...base, ...also, sky: `${name} ${where}, in ${m.leap ? "the extra month of " : ""}${MONTH_NAMES[m.index]}` }), put(ECLIPSE_SIGN[z], { ...base, sky: `${name} in ${SIGN(z)}` }));
    const size = here.visible ? here.magnitude : e.magnitude, ring = e.type !== "total" && e.kind === "solar" && e.type !== "partial" && (!here.visible || here.totalBegins !== null), whole = !ring && size >= 1, seenHere = here.visible ? " here" : "";
    if (size >= 0.2 && size <= 0.6) out.push(put(["5.46", "The wealth of thriving rulers falls, and thriving lands are troubled.", "hard", "trade"], { ...base, sky: `${name}: ${Math.round(size * 100)} parts in a hundred of ${who === "Su" ? "his" : "her"} width are covered${seenHere}` }));
    if (whole) out.push(put(["5.48", "", "hard", "peace", "If it stays dark for long, chief rulers and chief lands come to harm."], { ...base, sky: `${name}: nothing of ${who === "Su" ? "him" : "her"} is left${seenHere}` }));
    if (ring) out.push(put(["5.51", "", "hard", "health", "Fear of illness of the belly.", "the middle country"], { ...base, sky: `${name}: dark within, bright all round` }));
    const S = signsAt(eph, e.jdUT, s), onlookers = (["Me", "Ma", "Ve", "Sa", "Ju"] as Graha[]).filter((g) => looks(g, S[g], z));
    for (const g of onlookers) out.push(put(LOOKS[g]!, { ...base, planets: [who, g], sky: `${cap(G[g])} in ${SIGN(S[g])} looks at the eclipse in ${SIGN(z)}` }));
    if (here.visible && here.seenFrom !== null && here.seenTo !== null) {
      const body = e.kind === "solar" ? "sun" : "moon", up = riseSet(eph, body, here.seenFrom - 0.75, spot.lat, spot.lon, "rise"), rises = [up, up === null ? null : riseSet(eph, body, up + 0.5, spot.lat, spot.lon, "rise")].filter((x): x is number => x !== null && x <= here.seenFrom! + 0.003).at(-1), sets = rises === undefined ? null : riseSet(eph, body, rises + 0.05, spot.lat, spot.lon, "set");
      const up_ = here.begins < here.seenFrom - 0.002, down_ = here.ends > here.seenTo + 0.002;
      if (up_ || down_) out.push(put(["5.27", "The autumn grain suffers.", "hard", "crops", `Rulers suffer.${size >= 1 && onlookers.some((g) => g === "Ma" || g === "Sa") ? " Famine and plague, for it is total and a hard planet looks on." : ""}`], { ...base, sky: `${cap(G[who])} ${up_ ? "rises" : "sets"} here while eclipsed` }), put(up_ ? ["5.28", "Hard on cheats, and on every sacrifice.", "hard", "people"] : ["5.31", "Hard on robbers and people of the borders.", "hard", "people"], { ...base, sky: `${cap(G[who])} ${up_ ? "rises" : "sets"} here while eclipsed` }));
      else if (rises !== undefined && sets) { const k = Math.min(5, Math.max(0, Math.floor(((here.begins - rises) / (sets - rises)) * 6))); if (SIXTH[k]) out.push(put(SIXTH[k], { ...base, sky: `It begins here in the ${["first", "second", "third", "fourth", "fifth", "last"][k]} sixth of ${who === "Su" ? "the Sun's" : "the Moon's"} path overhead` })); }
    }
    if (before && e.jdUT - before.jdUT < 17 && !(before.kind === "lunar" && before.type === "penumbral")) out.push(put(e.kind === "solar" ? ["5.97", "People deal badly with one another, and husbands and wives quarrel.", "hard", "people"] : ["5.98", "People are glad, and many rites are kept.", "good", "people"], { ...base, sky: e.kind === "solar" ? "The Sun is eclipsed a fortnight after the Moon" : "The Moon is eclipsed a fortnight after the Sun" }));
    if (before && e.jdUT - before.jdUT < 17 && !(before.kind === "lunar" && before.type === "penumbral")) out.push(put(["5.26", "", "hard", "peace", "Rulers fall through unrest in their own forces, and arms rage."], { ...base, sky: "The Sun and the Moon are both eclipsed within a month" }));
    const store = STORE[sign("Su", e.jdUT)]; out.push(put([store[0], `Lay in ${store[1]}; sold ${store[2] === 24 ? "after two years" : store[2] === 1 ? "after a month" : `in the ${ord(store[2])} month`} they bring ${store[3]}.`, "good", "trade prices"], { ...base, kind: "price", sky: `An eclipse while the Sun is in ${SIGN(sign("Su", e.jdUT))}` }));
    before = e;
  }
  // ---- Wars, chapter 17
  for (const w of warsBetween(eph, a, b)) {
    const A = KIND[w.a], B = KIND[w.b], win = KIND[w.byNorth], lose = win === A ? B : A, when = msFromJd(w.closest), till = msFromJd(w.ends); if (w.gap > 1) continue;
    const r = WAR[lose]?.[win]; if (!r) continue;
    const dark = w.kind === "bheda" ? "Rain is lost; friends and great houses fall out (17.4)." : "Rulers are at war (17.5)."; out.push(put([r[0], r[1], r[2], r[3], [r[4], dark].filter(Boolean).join(" "), r[5]], { when, till, kind: "war", planets: [win, lose], sky: `${cap(G[win])} beats ${G[lose]}, passing ${w.gap < 0.1 ? "almost over" : `${w.gap.toFixed(1)}° north of`} ${lose === "Ve" ? "her" : "him"}${lose === "Ve" || (lose === "Ju" && win !== "Ve") ? `; but ${G[lose]} is the brighter, and 17.10 lets the brighter win even from the south` : ""}` }));
  }
  // ---- The Moon covers a planet, 4.22-26; and passes north or south of it, chapter 18
  for (const g of ["Ma", "Me", "Ju", "Ve", "Sa"] as const) {
    let run: { north: boolean; from: number; to: number; n: number } | null = null;
    const end = () => { if (run && run.n > 2) out.push(put(run.north ? NORTH[g] : SOUTH[g], { when: run.from, till: run.to, kind: "star", planets: ["Mo", g], sky: `Month after month the Moon passes ${run.north ? "north" : "south"} of ${G[g]}` })); };
    for (const x of await meetings(eph, "Mo", g, from, to, s)) {
      const jd = jdFromMs(x.at), tt = ttFromUt(jd), q = eph.at(BODY[g], tt), north = eph.at("moon", tt).lat > q.lat;
      const gap = (t: number) => { const k = topocentric(eph, "moon", t, spot), p = eph.at(BODY[g], ttFromUt(t)); return Math.hypot((norm360(k.lon - p.lon + 180) - 180) * Math.cos((p.lat * Math.PI) / 180), k.lat - p.lat); };
      // Her parallax shifts the meeting by up to two hours; the least gap is closed in on from there.
      let lo = jd - 1 / 6, hi = jd + 1 / 6; { let best = lo; for (let t = lo; t <= hi; t += 1 / 96) if (gap(t) < gap(best)) best = t; lo = best - 1 / 96; hi = best + 1 / 96; } while (hi - lo > 1e-5) { const u = lo + (hi - lo) / 3, v = hi - (hi - lo) / 3; if (gap(u) < gap(v)) hi = v; else lo = u; }
      const near = { t: lo, d: gap(lo), alt: topocentric(eph, "moon", lo, spot).alt }, waxing = norm360(lon("Mo", lo) - lon("Su", lo)) < 180;
      if (near.d < 0.27) { const [row, months] = COVER[g]!; out.push(put([row[0], row[1], row[2], row[3], [row[4], months ? `It lasts ${months} months.` : "", g !== "Me" && waxing ? "In the bright half it is milder (4.21)." : ""].filter(Boolean).join(" "), row[5]], { when: msFromJd(near.t), kind: "cover", planets: ["Mo", g], sky: `The Moon covers ${G[g]}`, here: near.alt > 0 })); }
      if (run && run.north === north) { run.to = x.at; run.n++; } else { end(); run = { north, from: x.at, to: x.at, n: 1 }; }
    }
    end();
  }
  // ---- First and last sights: Mercury 7, Jupiter 8, Venus 9
  const seen = (["mercury", "venus", "jupiter"] as const).flatMap((g) => visibility(eph, g, a, b, spot)), ju0 = visibility(eph, "jupiter", a - 430, a, spot).filter((v) => v.what === "first in the east").at(-1);
  for (const v of seen) {
    const g = KIND[v.body], rise = v.what.startsWith("first"), nk = star(g, v.jdUT), when = msFromJd(v.jdUT), sky = `${cap(G[g])} is ${v.what.startsWith("first") ? "first seen" : "last seen"} ${v.what.slice(rise ? 6 : 5)}, in ${STAR(nk)}`, base = { when, kind: "seen" as const, planets: [g] };
    if (g === "Me") {
      const m = (await lunarMonth(eph, when, s)).index, c = COURSES.find((q) => q[1].includes(nk))!;
      if (rise) { out.push(put(["7.14", c[3] === "good" ? "Health, rain and crops increase." : c[3] === "mixed" ? "A mixture of good and bad." : "Health, rain and crops fall off.", c[3], "health rain crops"], { ...base, till: when + c[2] * 864e5, sky: `${sky}: his ${c[0]} course, for ${c[2]} days` }));
        if ([9, 3, 4, 1, 10].includes(m)) out.push(put(["7.17", "His coming is a cause for fear in this month.", "hard", "people"], { ...base, sky: `${sky}, in ${MONTH_NAMES[m]}` })); if ([7, 6].includes(m)) out.push(put(["7.18", "Thieves, fire, floods, hunger and illness.", "hard", "people health", "Arms."], { ...base, sky: `${sky}, in ${MONTH_NAMES[m]}` })); }
      else if ([9, 3, 4, 1, 10].includes(m)) out.push(put(["7.17", "His going is good for the world in this month.", "good", "people"], { ...base, sky: `${sky}, in ${MONTH_NAMES[m]}` }));
    }
    if (g === "Ve") {
      const k = LANES.findIndex((q) => q[2].includes(nk)), lane = LANES[k], l = Math.floor(norm360(lon("Mo", v.jdUT) - lon("Su", v.jdUT)) / 12); out.push(put(["9.9", `${cap(lane[3])}.`, lane[4], "people"], { ...base, sky: `${sky}: the ${lane[0]} lane, the ${lane[1]}, ${ord(k + 1)} of nine from the north` }));
      if (rise) { const r = ROUNDS.find(([f, n]) => mod(nk - f, 27) < n)!, kind = ((r[0] === 14 || r[0] === 17) && v.what.endsWith("west")) || (r[0] === 9 && v.what.endsWith("east")); out.push(kind ? put(["9.22", "In this half of the sky the round is a good one.", "good", "people"], { ...base, sky }) : put(r[2], { ...base, sky: `${sky}: the ${ord(ROUNDS.indexOf(r) + 1)} round of stars` })); }
      if ([22, 28, 29].includes(l)) out.push(put(["9.36", "The earth looks like one sheet of water.", "mixed", "rain"], { ...base, sky: `${sky}, on the ${l === 22 ? "8th" : l === 28 ? "14th" : "15th"} of the dark half` }));
    }
  }
  for (const { jdUT: jd } of [...(ju0 ? [ju0] : []), ...seen.filter((v) => v.body === "jupiter" && v.what === "first in the east")]) {
    const nk = star("Ju", jd), y = YEAR_OF(nk), next = visibility(eph, "jupiter", jd + 300, jd + 440, spot).find((v) => v.what === "first in the east");
    out.push(put(JUPITER_YEAR[y], { when: msFromJd(jd), ...(next ? { till: msFromJd(next.jdUT) } : {}), kind: "year", planets: ["Ju"], sky: `Jupiter was first seen in ${STAR(nk)}: his year of ${MONTH_NAMES[y]}` }));
    if (next) { const stars = norm360(lon("Ju", next.jdUT) - lon("Ju", jd)) / NAK, half = Math.round(stars * 2) / 2; out.push(put(half <= 2 ? ["8.16", "A year as one would wish it.", "good", "crops people"] : half < 3 ? ["8.16", "A middling year.", "mixed", "crops people"] : ["8.16", "Crops are ruined.", "hard", "crops"], { when: msFromJd(jd), till: msFromJd(next.jdUT), kind: "year", planets: ["Ju"], sky: `From one first sight to the next Jupiter crosses ${stars.toFixed(1)} stars` })); }
  }
  // ---- Mars turns back, 6.1-7
  const sky = openSky(eph, s);
  for (const t of stations(sky, "Ma", a, b).filter((q) => !q.up)) {
    const up = visibility(eph, "mars", t.at - 560, t.at, spot).filter((v) => v.what === "first in the east").at(-1); if (!up) continue;
    const u = star("Ma", up.jdUT), nk = star("Ma", t.at), n = mod(nk - u, 27) + 1, k = n >= 7 ? MARS_TURN.find((q) => n <= q[0]) : undefined, when = msFromJd(t.at);
    if (k) out.push(put(k[2], { when, kind: "turn", planets: ["Ma"], sky: `Mars turns back in ${STAR(nk)}, ${ord(n)} star from ${STAR(u)} where he was first seen: ${k[1]}` }));
    if (u === 21 && nk === 7) out.push(put(["6.7", "", "hard", "peace", "Crowned kings suffer."], { when, kind: "turn", planets: ["Ma"], sky: "First seen in Shravana, Mars turns back in Pushya" }));
  }
  // ---- Stars entered: Mars 6, Venus 9, Saturn 10
  for (const g of ["Ma", "Ve", "Sa"] as const) {
    const list = await entries(eph, g, NAK, from, to, s), first = { at: from, into: star(g, a), forward: true }, all = g === "Sa" ? [first, ...list] : list;
    all.forEach((e, i) => {
      const till = all[i + 1]?.at ?? to, k = e.into, sky_ = `${cap(G[g])} ${e === first ? "is in" : e.forward ? "enters" : "goes back into"} ${STAR(k)}`, base = { when: e.at, till, kind: "star" as const, planets: [g] as Graha[], sky: sky_ };
      if (g === "Ma") { const dry = MARS_DRY.includes(k), good = MARS_GOOD.includes(k); if (dry || good) out.push(put(dry && good ? ["6.11", "He scatters the clouds, though the book praises his passing here too (6.12).", "mixed", "rain"] : dry ? ["6.11", "He scatters the clouds.", "hard", "rain"] : ["6.12", "His passing here is praised.", "good", "people"], base)); }
      else out.push(put((g === "Ve" ? VENUS_STAR : SATURN_STAR)[k], base));
    });
  }
  // ---- Saturn and Jupiter, 10.19; Jupiter and Venus face to face, 9.37; crowds, chapter 20
  for (const x of await meetings(eph, "Ju", "Ve", from, to, s, 180)) out.push(put(["9.37", "No rain is seen, and people are troubled by illness, fear and grief.", "hard", "rain health"], { when: x.at, kind: "meeting", planets: ["Ju", "Ve"], sky: "Jupiter and Venus stand opposite, one in the east and one in the west" }));
  const PAURA: Graha[] = ["Me", "Ju", "Sa"], YAYI: Graha[] = ["Ma", "Ve"]; let was = "", paired = "";
  for (let jd = a; jd < b; jd += 0.5) {
    const S = signsAt(eph, jd, s), when = msFromJd(jd); let now = "", row: Row | null = null, sk = "", who: Graha[] = [];
    for (let z = 0; z < 12; z++) { const p = PAURA.filter((g) => S[g] === z), y = YAYI.filter((g) => S[g] === z), node = (["Ra", "Ke"] as Graha[]).find((g) => S[g] === z), all = [...p, ...y];
      if (all.length >= 4 && p.length && y.length) { who = node ? [...all, node] : all; now = (node ? "sammoha" : "samvarta") + z; row = node ? ["20.9", "A cause for fear.", "hard", "people"] : ["20.9", "Neither good nor bad.", "mixed", "people"]; sk = `${cap(who.map((g) => G[g]).join(", ").replace(/, ([^,]+)$/, " and $1"))} together in ${SIGN(z)}: ${node ? "Sammoha, the bewilderment" : "Samvarta, the gathering"}`; }
      else if (S.Ju === z && S.Sa === z && all.length > 2) { who = all; now = "kosha" + z; row = ["20.9", "A cause for fear.", "hard", "people"]; sk = `${cap(G[all.find((g) => g !== "Ju" && g !== "Sa")!])} joins Jupiter and Saturn in ${SIGN(z)}: Kosha`; } }
    const pair = star("Ju", jd) === star("Sa", jd) ? "one" : star("Ju", jd) === 15 && star("Sa", jd) === 2 ? "far" : "";
    if (pair && pair !== paired) out.push(put(["10.19", "", "hard", "peace", pair === "one" ? "Towns are broken." : "Great misrule among the people."], { when, kind: "meeting", planets: ["Ju", "Sa"], sky: pair === "one" ? `Jupiter and Saturn are both in ${STAR(star("Ju", jd))}` : "Jupiter is in Vishakha while Saturn is in Krittika" })); paired = pair;
    if (now && now !== was && row) out.push(put(row, { when, kind: "meeting", planets: who, sky: sk })); was = now;
  }
  // ---- Crops, chapter 39
  for (const e of await entries(eph, "Su", 30, from, to, s)) {
    const S = signsAt(eph, jdFromMs(e.at) + 1e-4, s), kind = SOFT.filter((g) => S[g] === e.into || looks(g, S[g], e.into)), hard = (["Ma", "Sa"] as Graha[]).filter((g) => looks(g, S[g], e.into)), crop = [0, 1, 2].includes(e.into) ? ["39.13", "The grain of the hot season"] : [8, 9, 10].includes(e.into) ? ["39.14", "The autumn grain"] : null;
    if (crop && (kind.length || hard.length)) out.push(put([crop[0], kind.length && hard.length ? `${crop[1]} is pulled both ways: fair in price by the one, dear by the other.` : kind.length ? `${crop[1]} is fair in price, safe and good to use.` : `${crop[1]} is dear.`, kind.length && hard.length ? "mixed" : kind.length ? "good" : "hard", "prices crops"], { when: e.at, kind: "crops", planets: ["Su", ...kind, ...hard], sky: `The Sun enters ${SIGN(e.into)}${kind.length ? `, with or seen by ${kind.map((g) => G[g]).join(" and ")}` : ""}${hard.length ? `, ${kind.length ? "and " : ""}looked at by ${hard.map((g) => G[g]).join(" and ")}` : ""}` }));
    if (e.into !== 7 && e.into !== 1) continue;
 const c = cropsAt(eph, e.at, s), up = c.for.length, down = c.against.length; out.push({ at: "39.1", when: e.at, kind: "crops", planets: ["Su"], sky: `The Sun enters ${SIGN(e.into)}, which decides the ${c.crop} crop`, says: `${up + down ? `${up || "None"} of the rules speak${up === 1 ? "s" : ""} for the crop and ${down || "none"} against` : "No rule of the chapter holds"}.${up ? ` For: ${c.for.map((q) => q.why).join("; ")}.` : ""}${down ? ` Against: ${c.against.map((q) => q.why).join("; ")}.` : ""}`, tone: up && down ? "mixed" : up ? "good" : down ? "hard" : "mixed", about: ["crops"] }); }
  // ---- Prices at each new and full Moon, 41.14; the horns, 4.8-16
  for (const angle of [0, 180]) for (let t = newMoonAfter(eph, a, angle); t < b; t = newMoonAfter(eph, t + 1, angle)) {
    const S = signsAt(eph, t, s), up = SOFT.filter((g) => S[g] === S.Mo || looks(g, S[g], S.Mo)), down = HARD.filter((g) => S[g] === S.Mo || ((g === "Ma" || g === "Sa") && looks(g, S[g], S.Mo))), when = msFromJd(t), what = angle ? "full" : "new";
    const them = (l: Graha[]) => l.map((g) => G[g]).join(" and "), are = (l: Graha[]) => (l.length > 1 ? "are" : "is");
    if (up.length || down.length) out.push(put(["41.14", up.length && down.length ? "The signs pull both ways." : up.length ? "Prices rise at once." : "Prices fall.", "mixed", "prices"], { when, kind: "price", planets: [...up, ...down], sky: cap(`${up.length ? `${them(up)} ${are(up)} with the ${what} Moon or ${up.length > 1 ? "look" : "looks"} at her` : ""}${up.length && down.length ? ", and so " + are(down) + " " + them(down) : down.length ? `${them(down)} ${are(down)} with the ${what} Moon or ${down.length > 1 ? "look" : "looks"} at her` : ""}`) }));
  }
  for (let t = newMoonAfter(eph, a - 5); t < b; t = newMoonAfter(eph, t + 1)) {
    const f = crescent(eph, t - 0.01, spot).firstSeen; if (!f || f < a || f >= b) continue;
    const k = hornTilt(eph, f, spot), lean = (Math.asin(Math.max(-1, Math.min(1, Math.abs(k)))) * 180) / Math.PI, north = k > 0, m = MONTH_NAMES[(await lunarMonth(eph, msFromJd(t + 1), s)).index], tip = `with her ${north ? "northern" : "southern"} horn higher, the line of the tips leaning ${Math.round(lean)}°`;
    const [row, shape]: [Row, string] = lean < 4 ? [["4.11", "Food, well-being and rain go on through the month as on its first day.", "mixed", "rain crops"], "with both horns level"] : lean >= 72 ? [["4.11", "Cattle suffer, and rulers punish harshly.", "hard", "crops people"], `upright like a staff, leaning ${Math.round(lean)}°`]
      : lean < 17 ? (north ? [["4.8", "The world does well. Sailors have trouble.", "good", "people"], `${tip}: a boat`] : [["4.13", "Hard on leaders of caravans, and rain is held back.", "hard", "rain trade"], `${tip}: a yoke lying on its side`])
      : lean >= 24 && lean <= 37 ? (north ? [["4.9", "Food is plentiful, and rulers are friends for no reason. Hard on those who live by the plough.", "mixed", "crops peace"], `${tip}: a plough`] : [["4.10", "", "hard", "peace", "Armies are made ready.", "the king of the Pandyas"], `${tip}: the bad plough`])
      : north ? [["4.16", "Well-being, growth and rain.", "good", "rain crops"], tip] : [["4.16", "", "hard", "crops", "Fear of famine."], tip];
    out.push(put(row, { when: msFromJd(f), kind: "horns", planets: ["Mo"], sky: `The new Moon of ${m} is seen ${shape}` }));
  }
  return out.sort((x, y) => x.when - y.when || x.at.localeCompare(y.at));
}
const NORTH: Partial<Record<Graha, Row>> & Record<"Ma" | "Me" | "Ju" | "Ve" | "Sa", Row> = { Ma: ["18.2", "Grain is plentiful and the earth is glad; the strong people of the hills win.", "good", "crops"], Me: ["18.3", "Food is plentiful, crops are heaped up, people are kind and treasuries fill.", "good", "crops people"], Ju: ["18.4", "Townsmen, scholars and duty flourish; food is plentiful and people are glad.", "good", "crops people"], Ve: ["18.5", "Treasuries, elephants and horses increase, and the crops are of the best.", "good", "crops trade"], Sa: ["18.6", "Rulers of towns win.", "good", "peace"] };
const SOUTH = { Ma: ["18.8", "The good of a northern passing is reversed: grain is short.", "hard", "crops"], Me: ["18.8", "The good of a northern passing is reversed: food and crops are poor.", "hard", "crops"], Ju: ["18.8", "The good of a northern passing is reversed: scholars and townsmen have a thin time.", "hard", "people crops"], Ve: ["18.8", "The good of a northern passing is reversed: crops and treasuries shrink.", "hard", "crops trade"], Sa: ["18.8", "The good of a northern passing is reversed: rulers of towns lose.", "hard", "peace"] } as Record<"Ma" | "Me" | "Ju" | "Ve" | "Sa", Row>;
/** The rules above that stand in the code and not in a table: chapter and verse of each. */
const LINES = ["4.8", "4.9", "4.10", "4.11", "4.11", "4.13", "4.16", "4.16", "5.26", "5.27", "5.28", "5.31", "5.46", "5.48", "5.51", "5.97", "5.98", "6.7", "6.11", "6.12", "7.14", "7.17", "7.17", "7.18", "8.16", "8.16", "8.16", "9.22", "9.36", "9.37", "10.19", "10.19", "20.9", "20.9", "20.9", "39.2", "39.2", "39.3", "39.4", "39.4", "39.5", "39.5", "39.6", "39.7", "39.8", "39.8", "39.9", "39.10", "39.11", "39.13", "39.13", "39.14", "39.14", "40.9", "40.9", "40.10", "40.10", "40.13", "41.14", "41.14"];
/** Every reading this file knows, by its verse, for the count of what is inside. */
export const EVERY: string[] = [...[ECLIPSE_MONTH, ECLIPSE_SIGN, SIXTH, JUPITER_YEAR, VENUS_STAR, SATURN_STAR, Object.values(LOOKS) as Row[], Object.values(WAR).flatMap((w) => Object.values(w!)) as Row[], Object.values(COVER).map((c) => c![0]), MARS_TURN.map((m) => m[2]), ROUNDS.map((r) => r[2]), Object.values(NORTH) as Row[], Object.values(SOUTH) as Row[]].flat().map((r) => r[0]), ...STORE.map((s) => s[0]), ...COURSES.map(() => "7.14"), ...LANES.map(() => "9.9"), ...LINES];
