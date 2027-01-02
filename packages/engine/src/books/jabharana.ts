/**
 * Jatakabharana of Dhundhiraja (Partha-pura on the Godavari, 16th century): the calendar of birth, the twelve houses, planets in houses and signs and who looks at them,
 * royal, sky-shape, solar and lunar yogas, planets together, childhood dangers and the periods.
 * Read from the Bombay print with Shyamasundarlal's Hindi and compared with the Benares print of 1951 where the page was not clear. Neither numbers its chapters,
 * and the verses start again at 1 under each head, so the chapters are numbered here in the order of the book:
 *   1 the sixty years, 2 the Sun's two courses, 3 seasons, 4 months, 5 halves of the month, 6 day and night, 7 tithis, 8 weekdays, 9 birth stars, 10 the rising navamsa, 11 yogas of Sun and Moon,
 *   12 karanas, 13 knots between stars, 14 ganas, 15 the rising sign, 16 the figure of the man counted from the Sun's star,
 *   17 to 28 the twelve houses, 29 hard combinations that touch the houses, 30 to 38 the Sun to Ketu in the twelve houses,
 *   39 to 45 the Sun to Saturn in the signs of each lord, and who looks at them there, 46 each of the seven in the twelve signs,
 *   47 two and 48 three planets together, 49 royal yogas, 50 what breaks them, 51 the five great persons, 52 planets that help each other,
 *   53 shapes of the whole sky (Nabhasa), 54 states of a planet, 55 strength, 56 yogas of the Sun, 57 of the Moon, 58 leaving the world,
 *   59 dangers in childhood, 60 and 61 what undoes them, 62 to 69 main periods, 70 periods by a planet's state, 71 to 78 sub-periods, 79 the manner of death, 80 the Moon's sign after the Yavanas.
 * Years, months, seasons, tithis, weekdays, yogas and karanas are read from the almanac given with the chart. The Sun's northward course is his stay from Capricorn to Gemini.
 * The print is an extended text: a leap month (4.13) is left out, because the almanac given here does not tell one.
 */
import { vargaSign } from "../vargas.ts";
import { eyes } from "./saravali-signs.ts";
import { cond, say, type Found, type Part } from "./facts.ts";
import { EXALT, GRAHAS, KENDRA, LORDS, mod, ORDINAL, SEVEN, TRIKONA, yes, type From, type Graha, type Kit } from "./kit.ts";
import { inHouse, scribe, th, type When } from "./phala.ts";
import type { BookRule, Kind } from "./rule.ts";

const NAMES: Record<Graha, string> = { Su: "Sun", Mo: "Moon", Ma: "Mars", Me: "Mercury", Ju: "Jupiter", Ve: "Venus", Sa: "Saturn", Ra: "Rahu", Ke: "Ketu" };
const b = scribe("jbharana"), FIVE: Graha[] = ["Ma", "Me", "Ju", "Ve", "Sa"], FOUL: Graha[] = ["Su", "Ma", "Sa"], KIND: Graha[] = ["Me", "Ju", "Ve"];
/** One line, one verse: "topics: text", or "12 topics: text" when the count jumps. */
const table = (ch: string, kind: Kind, rows: string, when: (i: number) => When, first = 1) => {
  let v = first; b.as(kind);
  for (const [i, line] of rows.trim().split("\n").entries()) {
    const m = /^(?:(\d+) )?([a-z ]+): (.+)$/.exec(line.trim()); if (!m) throw new Error(`jbharana ${ch}: cannot read "${line}"`);
    if (m[1]) v = +m[1];
    b.put(`${ch}.${v}`, m[2], m[3], when(i)); v++;
  }
};
const born = (is: (k: Kit) => unknown, text: (k: Kit) => string, ...by: Graha[]): When => (k) => (is(k) ? yes(by, text(k)) : null);
const list = (t: string) => t.split(" ");

// ================================================================ 1. the sixty years
const YEARS = list("Prabhava Vibhava Shukla Pramoda Prajapati Angiras Shrimukha Bhava Yuva Dhatri Ishvara Bahudhanya Pramathin Vikrama Vrisha Chitrabhanu Subhanu Tarana Parthiva Vyaya Sarvajit Sarvadharin Virodhin Vikriti Khara Nandana Vijaya Jaya Manmatha Durmukha Hemalamba Vilamba Vikarin Sharvari Plava Shubhakrit Shobhana Krodhin Vishvavasu Parabhava Plavanga Kilaka Saumya Sadharana Virodhakrit Paridhavin Pramadin Ananda Rakshasa Nala Pingala Kalayukta Siddharthin Raudra Durmati Dundubhi Rudhirodgarin Raktaksha Krodhana Kshaya");
table("1", "day", `
wealth children: + Gathers goods of every kind, loves the children, has a good mind and every enjoyment. || death+ Lives long.
self learning: + Enjoys what comes, pleasant to look at, strong, clever, learned and versed in the arts, a king within the family.
wealth marriage: + Always glad, very generous, with a good spouse and good children, wealth, good fortune, learning and modesty.
character children: ~ Gives freely, is glad in the children, truthful, handsome and able; cunning, proud, and does other people's work.
character: + Free of pride, very kind, of good nature and modest; keeps the ways of the family and honours the gods and the learned.
self children: + Handsome, happy, with many enjoyments and many children; proud, sweet of speech, keeps plans hidden. || death+ Lives long.
wealth learning fame: + Wealthy, commanding, strong, versed in many sciences, fond of friends, of good fame and very generous.
fame character: + Large of heart, famous, full of virtues, given to giving, modest, always glad and liked by many.
character health: + Cheerful, full of virtues, modest, calm, content and always giving; wise, with a firm body. || death+ Lives long.
learning fame: + Honoured by all for virtue, very handsome, devoted to the teacher, skilled in crafts and sciences, and well behaved.
character learning: ~ Quick to great anger; cheerful, virtuous, commanding, able and skilled in the arts.
wealth work: + Able in trade, honoured by the ruler, proud of giving, knows the sciences, and has grain and money from many sources.
work rivals learning: + Has vehicles, banners and horses, loves the sciences, destroys enemies, advises a ruler and knows the scriptures.
rivals character: + Given to fierce work, very able in attacking enemies, brave, steady, generous and full of valour.
character: - Talks of work to be done, keeps bad company, works for others while supporting many; unclean, lazy and very greedy. || conduct- Of blameworthy ways.
self mind: + Set on fine clothes and flowers, full of wishes, with a pleasing nature and graceful arts.
self wealth rivals: + Curly-haired, straightforward, bright, wise, modest and cheerful; overcomes enemies and has shining wealth.
character wealth: ~ Cunning, brave, restless and versed in the arts; enjoys what comes and has money. || conduct- Harsh, and does blameworthy work.
character learning family: + Devoted to duty, master of good sciences, skilled in the arts, fond of pleasure, and first in the family.
wealth character: - Too fond of comfort, overcome by bad habits, unafraid of borrowing and so in debt; unsteady, and always spending.
fame rivals: + Greatly honoured by rulers, pure, large of body, a lord of land, always ready to defeat enemies.
wealth self: + Has many servants and many enjoyments, good looks and sweet food; steady and of great endurance.
travel family: - A speaker who wanders in other countries, gives the family no comfort, is very cunning and loses friends.
wealth character: - Poor, harsh to look at, full of pride, without good sense and without friends.
self character: - Grey of skin, very tall, long-haired, with a loud harsh voice and empty words, and ruled by desire. || conduct- Without shame.
home marriage children: + Builds tanks, wells and houses, loves to give food, is pure, and is glad in spouse and children.
rivals fame: + Steady in battle, well behaved, honoured by rulers, the best of speakers, generous, kind, and a destroyer of enemies.
learning rivals: + Debates the sciences with the learned, is honoured and generous, destroys enemies, wants victory and loves pleasure.
self learning: + Finely adorned, fond of the company of the other sex, sweet of speech, given to song and dance, and full of enjoyments.
character self: - Overbearing, greedy, of crooked face, arms and feet, contrary, and of many bad acts. || conduct- Cruel, and fond of wrong.
wealth marriage children: + Has horses, gold, clothes, grain and gems, joy from spouse and children, and a mind set on gathering everything.
character health: - Cunning, very greedy, lazy, phlegmatic, without strength, and full of idle talk about work begun.
character learning: ~ Stubborn, skilled in every art, good at gathering, restless of mind, cunning, talkative, and doubtful of friends.
work learning: ~ Skilled in trade, fond of pleasure, given to many studies, but not helpful to good friends.
wealth marriage: ~ Given to desire, rich, respected for service, ruled by the spouse and troubled by it; secretive and restless.
wealth fortune children: + Fortunate, learned, modest, of countless merits, and rich in children and money. || death+ Lives long.
character self: + High in every virtue, kind, a doer of good, victorious, bright, modest, able and with fine eyes.
character: - Proud as a mountain, dear to the other sex, and a hindrance to other people's work. || conduct- Of cruel look and cruel nature.
marriage children character: + Has a good spouse and children, is very generous, steady, of good conduct and every virtue, and eats sweet food.
wealth character: - Stores no money or grain, speaks very harshly and does not keep good conduct. || conduct- Deceitful.
character self: - Restless, never drawn to good work, cunning, careless of right conduct, and thin.
self rivals: ~ Of middling looks, sweet of speech, kind, fond of water, strong, and a spike in the side of enemies.
wealth character: + Learned, rich, full of enjoyments, devoted to gods and guests, pure, good and slight of body.
travel learning: ~ Loves to move about, skilled in writing and of good judgement; angry, pure, and withdrawn from pleasures.
father rivals: ~ Devoted to the worship of Shiva, angry, at odds with many, and deaf to the father's word.
learning fame work: + Learned, well behaved, skilled in the arts, honoured by rulers, and of great standing won through trade.
character: - Proud, quarrelsome, greedy, tied to family and poor in sense. || conduct- Wicked, and does blameworthy work.
children marriage learning: + Filled with joy by the children, clever, very able, wise, grateful, modest and generous; married more than once.
character: - Fond of quarrel, daring, without pity, and done with good conduct and good thought. || conduct- Does cruel work.
wealth work: ~ Of good mind, prospers by water and crops, skilled in trade, well behaved; has little money, supports many, and is restless.
character wealth: - Tawny-eyed, overbearing, very harsh of speech, a giver whose wealth does not stay. || conduct- Does blameworthy work, and deceives.
character: - Talks much, is not liked, lacks good sense and luck, is fierce as fate in a quarrel, and is thin.
fame work: + Large of heart, cheerful, famed on the battlefield, well dressed, a ruler's adviser, much honoured and capable.
character work: - Frightening, a keeper of cattle, always slandering others, very cunning and of bad name. || conduct- Of wicked mind and very savage.
character: - Very proud of keeping a promise, without cheer, and ruled by desire. || conduct- Of bad mind, and drawn to wrong.
fame wealth: + Always honoured by rulers, with elephants, horses, land, houses and gold, and a deep love of music and dance.
character: - Red-eyed, very thin and very angry. || illness- Has attacks of jaundice, bad nails on hands or feet, and hurt from weapons.
character: ~ Devoted to right conduct and duty, strong in desire, and unable to bear another's rise. || illness- Troubled by disease of the eyes.
character: - Gets in the way of other people's work, is dark of mood and feared, and leads others' judgement astray.
wealth character: - Spends all that is earned, is devoted to service, harsh of mind, and little drawn to good work.`,
  (i) => born((k) => k.more.samvatsara === i, () => `born in the year ${YEARS[i]}, ${i + 1} of the sixty`, "Ju"));

// ================================================================ 2 to 6. course, season, month, half, day and night
const course = (north: boolean) => born((k) => (k.sign("Su") >= 9 || k.sign("Su") <= 2) === north, (k) => `the Sun in ${k.signName(k.sign("Su"))} is on his ${north ? "northward" : "southward"} course`, "Su");
table("2", "day", `
self marriage children: + Always cheerful, glad in spouse and children, of excellent conduct, generous and steady. || death+ Lives very long.
work character: ~ Very proud, a farmer, rich in cattle, hard of heart, and not borne by others. || conduct- Deceitful.`, (i) => course(!i));
const SEASONS = ["spring (Vasanta)", "summer (Grishma)", "the rains (Varsha)", "autumn (Sharad)", "early winter (Hemanta)", "late winter (Shishira)"];
table("3", "day", `
self learning: + Handsome as the god of love, intelligent, commanding, skilled in music and mathematics, clear of mind through study, and cheerful.
wealth learning: + Has power, learning, money and grain; a speaker with long dark hair, full of enjoyments and fond of water.
self rivals: + Steady in battle, intelligent, commanding, fond of horses, good-looking, of phlegm and wind, and playful with the other sex.
wealth work: + Slow to anger, of windy constitution, proud, rich, fond of work, pure, fond of battle, and has vehicles.
work character: + A ruler's adviser, clever, generous, of fine virtues, devoted to good work and duty, spirited and always modest.
marriage children: ~ Loves sweets and drinks, has a great appetite, joy from spouse and children, good work and dress, a temper, and much strength.`,
  (i) => born((k) => k.more.season === (i + 1) % 6, () => `born in ${SEASONS[i]}`, "Su"));
const MONTHS = list("Chaitra Vaishakha Jyeshtha Ashadha Shravana Bhadrapada Ashvina Karttika Margashirsha Pausha Magha Phalguna");
table("4", "day", `
work learning: + Does good work, is learned and modest, full of enjoyments, eats sweet food, loves good friends, and advises a ruler.
fortune family: + Of good marks, merit and virtue, strong, devoted to gods and the learned, amorous, and happy in relatives. || death+ Lives long.
travel character: ~ Forgiving, restless of mind, drawn to life abroad, sharp, of an unusual mind, slow to finish, yet among the best.
wealth character: ~ Spends much, talks much, is careless, loves the teacher, does good work and is very proud. || illness- Always of weak digestion.
children marriage father fame: + Happy in children, grandchildren, spouse and friends; obeys the father; famous, generous, phlegmatic and virtuous.
wealth marriage children: + Rich, thin, a giver, with joy from spouse and children, and the same in joy and in sorrow.
learning wealth children: + Learned, rich, dear to the ruler's house, a doer of good with many servants, many children, horses and plenty.
work wealth: + Does good work, speaks much, is rich, with fine curled hair and strong desires, and lives by buying and selling.
travel learning: + Goes on pilgrimages, well behaved, skilled in the arts, fond of pleasure, helpful, on the good path, and well off.
wealth learning father: ~ Helps others, gets no wealth from the father, spends what was hard to earn, knows the rules, keeps secrets, studies, and is thin.
learning rivals: + Knows good mantras, keeps company with holy people, loves the study of yoga, and defeats enemies by wit; free of fault.
character self: + Helps others, is able, kind, strong and soft of body, playful with the other sex, and light of speech.`,
  (i) => born((k) => k.more.month === i, () => `born in the month of ${MONTHS[i]}`, "Su", "Mo"));
table("5", "day", `
wealth children self: + Well behaved, with wealth and children, a soft and bright body, always glad and modest. || death+ Lives long.
character family: - Hot of temper, weak, restless, fond of quarrel, insolent to the family, and strong in desire.`,
  (i) => born((k) => k.waxing === !i, () => `born in the ${i ? "dark" : "bright"} half of the month`, "Mo"));
table("6", "day", `
self fame wealth: + Bright, like the father, with fine eyes, dear to rulers, respected by relatives, and rich.
character: - Strong in desire and unclean. || illness- Weak of sight, and prone to wasting disease. || conduct- Cruel, and hides wrongs done.`,
  (i) => born((k) => k.day === !i, () => `born ${i ? "at night" : "by day"}`, "Su"));

// ================================================================ 7, 8. tithi and weekday
const TITHI = ["full Moon", "new Moon"];
table("7", "day", `
family learning wealth: + Has many people around, fine learning, judgement, gold and gems, a good nature, good looks, and money from a ruler.
character fame: + A giver, kind, virtuous, of good judgement and conduct, cheerful, and much praised.
learning wealth travel: + Strong in desire, of faultless learning, strong, with money from a ruler's house; often away, clever, playful and proud.
wealth character: - Falls into debt, very daring, able in a fight, miserly, fond of gambling, restless and quarrelsome.
self marriage children: + Sound of limb, with spouse, children and friends, kind to all beings, honoured by rulers, and generous.
character wealth children: + True to a promise, with wealth and children, long thighs and knees, great vigour and fame; clever. || illness- Marked with scars.
learning rivals: + Wise, sees merit, large-eyed, honours good people and the gods, and destroys enemies. || conduct- Takes other people's money.
wealth children marriage: + Has wealth of many kinds and happiness in children, is kind, holds power from a ruler, loves the spouse, and is restless.
character family: - Turns away from the family's affairs, speaks harshly, opposes the learned and does not respect right conduct.
learning wealth: + Set on duty, prosperous, long-necked, reads many sciences, generous, very modest, charming and amorous.
character: + Worships, keeps vows and gives; pure of heart, able, set on merit, a doer of the best work, and cheerful.
home wealth children: + Loves water and business, enjoys living at home, always gives food, and has money from a ruler, and children.
self character: ~ Handsome, long-necked, with children, very brave and very clever.
character: - Very brave, clever, full of laughter, ruled by desire, hard to bear, contrary in speech, and angry. || conduct- Cruel.
self wealth: + Very handsome, with money justly earned, much company of the other sex, always glad, playful, kind, and full of virtues.
mother father wealth: ~ Calm, spirited, devoted to father and mother; money comes with trouble, and more is wanted; honoured, yet pale and thin.`,
  (i) => born((k) => k.more.tithi !== undefined && (i === 15 ? k.more.tithi === 30 : i === 14 ? k.more.tithi === 15 : k.more.tithi !== 15 && k.more.tithi % 15 === i + 1), (k) => (i > 13 ? `born at the ${TITHI[i - 14]}` : `born on the ${th(i + 1)} tithi of the ${k.more.tithi! > 15 ? "dark" : "bright"} half`), "Su", "Mo"));
const DAYS = list("Sunday Monday Tuesday Wednesday Thursday Friday Saturday");
table("8", "day", `
character rivals: + Brave, thin-haired, victorious in battle, dark and ruddy, of excess bile, a giver, and full of energy and vigour.
learning work: + Wise, calm, sweet of speech, knows the rules, lives by a ruler's support, and is the same in joy and sorrow.
work character: ~ Crooked of speech, very fond of battle, a ruler's adviser, lives by land, strong and sharp-tempered.
work learning: + Good-looking, soft of speech, wealthy, skilled in the arts, expert in trade, wise, and sees merit in others.
learning wealth fame: + Learned, rich, full of virtues, pleasing, gets every wish from a ruler, a foremost teacher, and liked by people.
self character: + Has dark curled hair and bright clothes, is intelligent, fond of white, and keeps to the good path.
character: - Without steadiness, and dark of mood. || illness- Ages early, and has a weak body. || conduct- Given to cruel acts.`,
  (i) => born((k) => k.more.weekday === i, () => `born on a ${DAYS[i]}`, SEVEN[i]));

// ================================================================ 9. birth star
const STARS = list("Ashwini Bharani Krittika Rohini Mrigashira Ardra Punarvasu Pushya Ashlesha Magha Purva-Phalguni Uttara-Phalguni Hasta Chitra Swati Vishakha Anuradha Jyeshtha Mula Purva-Ashadha Uttara-Ashadha Shravana Dhanishtha Shatabhisha Purva-Bhadrapada Uttara-Bhadrapada Revati").map((x) => x.replace("-", " "));
/** How far the Moon has crossed its star, in ghatis of sixty to the star. */
const ghati = (k: Kit) => (((k.lon("Mo") * 27) / 360) % 1) * 60;
const star = (n: number, and: (k: Kit) => unknown = () => true, more: (k: Kit) => string = () => ""): When => born((k) => k.star("Mo") === n && and(k), (k) => `the Moon is in ${STARS[n]}${more(k)}`, "Mo");
table("9", "star", `
work wealth marriage children: + Rises through service, is modest and truthful, gets every kind of wealth, and is glad in spouse, ornaments and children.
fame character: - Always in bad repute and scandal, passes time in amusements, fears water, and is restless. || conduct- Wicked.
wealth character: - Without truth or money, of great hunger, given to idle wandering, and harsh of speech. || conduct- Ungrateful, and does blameworthy work.
work self: + Able in good works, a farmer, of good nature and fine body, who wins every aim by speech.
character work: + Practises archery, is modest, drawn to the virtues of good people, full of enjoyments, loved by rulers, and on the good path.
character family: - Of great hunger, with a rough body, dear to relatives, and angry. || conduct- Ungrateful, and without pity.
wealth learning: + Has many friends, studies the sciences, has gems, gold, ornaments, land and money, and gives.
character wealth father mother: + Cheerful, devoted to father and mother, firm in duty, modest, and blessed with honours, money and vehicles.
character wealth: - Wanders idly, gives trouble to people without cause, wastes good money, and is hot with desire. || conduct- Very wicked.
father rivals learning: + Hard of heart, devoted to the father, sharp of nature, of faultless learning and good mind, and always able to destroy enemies.
character: ~ Brave, generous, daring, keeps many dependants, is troubled by desire, veined, very able, cunning and very proud.
character fame work: + A giver, kind, very well behaved, of wide fame, first among a ruler's people, steady and very gentle.
fame wealth character: + A giver, of strong spirit, very famous, careful in honouring the gods and the learned; every kind of wealth comes to hand.
rivals learning: + Burns up enemies by sheer force, is very able in policy, wears varied clothes, and has a wonderful mind for the sciences.
self marriage wealth: + Handsome as the god of love, bright, very fond of the spouse, very cheerful, and given wealth by rulers.
work family: ~ Always devoted to the rites of fire and the gods, and to work with metals; now harsh, now mild, and no one's friend.
fame wealth rivals: + Bright and of good fame, always in festivity, defeats enemies, skilled in the arts, with great and varied wealth.
fame wealth: + Of good looks and fame, with power, wealth and great force, of the best standing, and the best of speakers.
44 wealth character rivals: + Happy, rich in money and vehicles, strong, of steady work, able, and a scourge of enemies. || conduct- Harmful to others.
wealth character: + Loves drinking water again and again, is full of enjoyments, graceful in speech, well behaved, and of great wealth.
character marriage children: + A giver, kind, victorious, modest, a doer of good work, powerful, happy through spouse and children, well dressed, and proud.
48 learning children rivals: + Devoted to study, with many children and friends, honours worthy people, defeats enemies, and knows the old stories well.
wealth character fame: + Of good conduct, respectful, of fine nature, very rich, strong, kind, and of great standing.
character rivals: ~ Afraid of cold, very daring, harsh, clever, and very hard on enemies.
learning rivals: + Master of the senses, able in every art, always victorious over enemies, and of matchless judgement.
family work: + The ornament of the family, not very tall, a doer of good work, blessed, rich in honour, and generous.
character wealth: + Of fine nature and means, master of the senses, set on guarding honest money, and of great mind.`,
  (i) => star(i));
b.as("star");
b.put("9.20", "father", "birth- Born in the barren knot where Jyeshtha meets Mula: a danger to the father, who is not to see the child's face for eight years.", (k) => { const g = ghati(k); return (k.star("Mo") === 17 && g >= 59) || (k.star("Mo") === 18 && g < 2) ? yes(["Mo"], `the Moon is in ${STARS[k.star("Mo")]}, ${g.toFixed(1)} of 60 parts across`) : null; });
// 9.25. The quarters of Mula, and of Ashlesha the other way about.
([["father", "loss- Harm to the father."], ["mother", "loss- Harm to the mother."], ["wealth", "loss- Loss of money."], ["fortune", "+ This quarter is wholly good."]] as const).forEach(([t, text], i) =>
  b.put("9.25", t, text, born((k) => (k.star("Mo") === 18 && k.quarter("Mo") === i + 1) || (k.star("Mo") === 8 && k.quarter("Mo") === 4 - i), (k) => `the Moon is in quarter ${k.quarter("Mo")} of ${STARS[k.star("Mo")]}`, "Mo")));
b.put("9.26", "family", "loss- Uproots the family.", (k) => { const t = k.more.tithi, d = k.more.weekday; return k.star("Mo") === 18 && ((t === 18 && d === 2) || (t === 25 && d === 6) || (t === 14 && d === 3)) ? yes(["Mo"], `the Moon is in Mula on the ${th(t > 15 ? t - 15 : t)} tithi of the ${t > 15 ? "dark" : "bright"} half, a ${DAYS[d!]}`) : null; });
// 9.27. Mula by the time of day: twilight is taken as the Sun within twelve degrees of the horizon.
const dusk = (k: Kit) => { const d = mod(Math.round(k.lon("Su") - k.lon("As")), 360); return d <= 12 || d >= 348 ? 3 : d >= 168 && d <= 192 ? 1 : k.day ? 0 : 2; };
([["father", "day", "Harm to the father."], ["mother", "dusk", "Harm to the mother's brother."], ["wealth", "night", "Harm to cattle."], ["family", "dawn", "Harm to friends."]] as const).forEach(([t, at, text], i) => b.put("9.27", t, `loss- ${text}`, star(18, (k) => dusk(k) === i, () => `, and the birth was by ${at}`)));
// 9.30 to 9.33. Mula laid on the figure of a man, sixty ghatis from the crown to the feet; Ashlesha runs from the feet to the crown.
const LIMBS = [[5, "crown"], [5, "mouth"], [8, "shoulders"], [8, "arms"], [2, "hands"], [8, "heart"], [2, "navel"], [10, "hips"], [6, "thighs"], [6, "feet"]] as const;
const limb = (k: Kit) => { let g = k.star("Mo") === 8 ? 60 - ghati(k) : ghati(k); return LIMBS.findIndex(([n]) => (g -= n) < 0); };
(["30 fame+: + Comes to a ruler's umbrella.", "30 father: loss- Harm to the father.", "30 work: ~ Bears burdens.", "30 work: conduct- Does wrongful work.", "31 character: conduct- A killer.", "31 work: + Comes to rule.", "31 longevity: death- Lives a short life.", "31 self: + Wonderful happiness.", "32 travel: ~ Fond of wandering.", "32 longevity: death- Lives a short life."]).forEach((x, i) => {
  const [, v, t, text] = /^(\d+) ([a-z]+)\+?: (.+)$/.exec(x)!;
  b.put(`9.${v}`, t, text, born((k) => [8, 18].includes(k.star("Mo")) && limb(k) === i, (k) => `the Moon is in ${STARS[k.star("Mo")]}, ${ghati(k).toFixed(1)} of 60 parts across: the ${LIMBS[i][1]} of the figure`, "Mo"));
});
b.put("9.47", "self fame", "+ Of most graceful looks, liked by good people, modest, of fine fame and form, devoted to the gods and the learned, clear of speech, and a ruler in the family.", born((k) => k.lon("Mo") >= 276 + 2 / 3 && k.lon("Mo") < 280 + 8 / 9, () => "the Moon is in Abhijit, between Uttara Ashadha and Shravana", "Mo"));

// ================================================================ 10. the rising navamsa
const ninth = (i: number): When => (k) => (Math.floor(k.deg("As") / (30 / 9)) === i ? yes([LORDS[k.nav("As")]], `the ${ORDINAL[i + 1]} of the nine parts of ${k.signName(k.sign("As"))} rises`) : null);
table("10", "division", `
character learning: ~ Modest, dutiful and truthful, firm in resolve, and always given to study.
wealth rivals: ~ Enjoys what comes, is defeated in battle, and is drawn to the women of music.
marriage children character: - Ruled by the spouse, weak in vigour, and knows the lore of heroes. || loss- Without children. || conduct- Deceitful.
fame wealth work: + Fortunate in love, honoured, fond of water, rich, in service of a ruler or a minister.
fame family: + Has many friends, is a ruler's minister, happy in relatives and friends, and gains great standing.
rivals work: + Defeats groups of enemies, is brave, firm in friendship, and comes to rule a district.
work fame: + Of orders never resisted, with a ruler's graces, and becomes a commander.
character fame: ~ Large of mind, known in the land, far from money and grain, angry, and troubled by bad people.
learning wealth: + Cheerful, given to study, always happy, wise, dutiful, rich and honoured. || death+ Lives long.`,
  ninth);

// ================================================================ 11, 12. yoga and karana
const YOGAS = list("Vishkambha Priti Ayushman Saubhagya Shobhana Atiganda Sukarman Dhriti Shula Ganda Vriddhi Dhruva Vyaghata Harshana Vajra Siddhi Vyatipata Variyan Parigha Shiva Siddha Sadhya Shubha Shukla Brahma Aindra Vaidhriti");
table("11", "day", `
marriage children family: + Always happy in spouse, children and friends, independent in all work, and intent on the care of the body.
wealth character: + A speaker, of bright looks and wealth, a generous giver, cheerful, fond of good amusements, and drawn to duty.
wealth character: + Has money and daring, enjoys many places, gardens and drinks, and is proud. || death+ Lives long.
learning wealth fortune: + Wise, rich, truthful, of good conduct, strong, of good judgement, praised for good fortune, and very proud.
character: + Quick, very clever, ready with a good answer, dignified, of good mind, and always busy with pleasing things.
character self: - Always excited, angry, with large hands and feet and a long jaw, cunning, quarrelsome, and false in faith. || illness- Has disease of the throat.
learning character: + Always glad, skilled in every art, daring and energetic, helpful to others, and a doer of good work.
learning character: + Wise, generous, always glad, the best in an assembly, restless, well behaved, and guided by policy and rule.
wealth character: - Fearful, poor, and without good work, learning or modesty. || illness- Sickly, and at times has sharp pain in the belly.
character: - Cunning, turns away from a friend's need, meets trouble, is very harsh and fiercely angry.
wealth fortune: + Loves to gather, very able, rich by buying and selling, and fortune keeps growing.
wealth fame: + Wealth stays firm in the home, speech is blessed, and good fame is steady.
character self: - Weak of sight, large-jawed, given to slander and fond of untruth. || conduct- Cruel, without pity, and a killer.
self rivals: + Smooth of body, studious, fond of red ornaments and clothes, and a scourge of enemies.
learning wealth: + Wise, with good relatives, virtuous, vigorous, truthful, a judge of gems, and adorned with diamonds.
fortune learning: + Large of heart, clever, well behaved, devoted to study, and of fortune that always grows.
father mother character: ~ Heeds the father and mother, is hard of heart, and spoils other people's work. || illness- Sickly of body.
wealth character: + Enjoys what comes, is modest, spends little money yet spends it well, and is best for good work and kindness.
character rivals: ~ Stands surety for many, tells all of any deed, is unforgiving, able, eats little, and defeats enemies. || conduct- A false witness.
learning self: + Always devoted to mantras and the sciences, master of the senses, fine of body, and ever fortunate by the grace of Shiva.
character work: + Master of the senses, truthful, very fair, expert at any task, and every work begun succeeds.
learning rivals work: + Modest, clever, full of laughter, able at the task, victorious over enemies, and gains all by good mantras.
character fortune: + Of good conduct and good speech, a doer of good, of good marks, and one who gives people good advice.
character fame rivals: + Master of the senses, truthful, vigorous, victorious in debate and battle, fond of honours and white clothes, and powerful.
learning character: + Very fond of study, thoughtful, always careful of truth and conduct, calm, restrained, and a doer of fine work.
wealth family: + Wise, strong, of great clean wealth, phlegmatic, vigorous, and like a ruler in the family.
character: - Restless, crooked, without love of the sciences, low in heart, and without courage in fear. || conduct- Keeps wicked friends.`,
  (i) => born((k) => k.more.yoga === i, () => `the yoga of Sun and Moon is ${YOGAS[i]}`, "Su", "Mo"));
const KARANAS = list("Bava Balava Kaulava Taitila Gara Vanija Vishti Shakuni Chatushpada Naga Kimstughna");
table("12", "day", `
wealth character: + Amorous, kind, strong, well behaved, wise, quick of step, fortunate, and of many kinds of wealth.
self learning: + Brave, very strong, graceful, a maker of poems, given to giving, pure of mind, and versed in the arts.
character family: + Amorous, bold, liked by many, independent, of many friends, strong, soft of speech, and the best of the family.
self learning: + Graceful and soft of body, playful, clever, versed in the arts, a fine speaker, well behaved, pure of mind, with lively eyes.
character rivals: + Always careful to help others, thoughtful, clever, victorious over enemies, brave, very steady, generous, and fine of body.
wealth work learning: + Skilled in the arts, full of laughter, wise, honoured, and gets money from trade.
rivals character: ~ Of fine face, restless, strong, crushes enemies with ease, and sleeps much. || conduct- Of wicked mind.
learning fortune: + Of fine mind, skilled in mantras, virtuous, always careful, friendly with people, fortunate in all, and a reader of omens.
wealth character: ~ Turned away from good conduct, saves nothing, is thin, and has comfort from cattle.
rivals family: ~ Crooked of speech, strong, with a mind burnt by anger, and firm on the battlefield. || conduct- Of bad conduct, wicked, quarrelsome, and brings ruin on the family.
character: - Makes no difference between right and wrong, is weak in body and desire, and steady neither in friendship nor in enmity.`,
  (i) => born((k) => k.more.karana === (i + 1) % 11, () => `the karana is ${KARANAS[i]}`, "Su", "Mo"));

// ================================================================ 13. knots: where a star, a tithi or a sign of water ends and the next begins
const near = (x: number, step: number, reach: number) => { const d = mod(Math.round(x * 1e6), Math.round(step * 1e6)) / 1e6; return Math.min(d, step - d) <= reach; };
const KNOT: [string, string, (k: Kit) => boolean, string][] = [
  ["father", "the father", (k) => near(k.lon("Mo"), 120, 4 / 9), "the Moon is within two ghatis of the join of two stars at the end of a sign of water"],
  ["mother", "the mother", (k) => near(k.lon("Mo") - k.lon("Su"), 60, 0.4), "the birth is within two ghatis of the join of a 5th, 10th or 15th tithi and the next"],
  ["siblings", "the elder brother or sister", (k) => near(k.lon("As"), 120, 1.5), "the ascendant is within a degree and a half of the end of a sign of water"]];
b.as("day");
for (const [t, who, is, text] of KNOT) b.put("13.1", t, `birth- Not good for ${who}.`, born(is, () => text, "Mo"));

// ================================================================ 14. the three ganas of the birth star
const GANA = "DMRMDMDDRRMMDRDRDRRMMDRRMMD";
table("14", "star", `
character wealth learning: + Of good voice, simple in speech and mind, a light eater, sees merit in others, praised by the wise, and rich.
wealth character fame: + Honours the gods and the learned, is proud, rich, kind, strong, versed in the arts, wise, bright, and a comfort to many.
character: - Talks much, is hard of heart, daring, quick to anger, overbearing, quarrelsome, strong, and contrary. || conduct- Of bad conduct.`,
  (i) => born((k) => GANA[k.star("Mo")] === "DMR"[i], (k) => `the birth star, ${STARS[k.star("Mo")]}, is of the ${["gods'", "human", "demons'"][i]} gana`, "Mo"));

// ================================================================ 15. the rising sign
table("15", "sign", `
character fame: ~ Fiercely proud, virtuous, angry, at odds with friends yet a friend to others, and famous for valour.
wealth character: + First in virtue, full of wealth, devoted to elders, fond of battle, steady, brave, kind of speech and calm.
wealth children fame: + Full of enjoyments, generous, with many children and friends, keeps secrets, is rich, well behaved, and lives near a ruler.
character: + Eats sweet food, loves good people, is modest, contrary of mind, fond of water play, of the best strength, and very generous.
self children: ~ Slender of waist, of fine valour, full of enjoyments, with few children, a light eater, intelligent and proud.
wealth character: + Given to play, virtue, learning, strength and skill, very cheerful, and always blessed with wealth.
wealth work family: + Gains money by great virtue, is most skilled in trade, has wealth that does not stray, and is an ornament of the family.
character learning: ~ Brave, very thoughtful, of much faultless learning, and always in some quarrel.
learning work: + Wise, knows how to serve a ruler, true to a promise, charming, versed in the arts, and a master of the bow.
character children: ~ Hard of body, does as the heart says, has many children, is very clever, greedy, and a leader. || conduct- Very deceitful.
character family: ~ Restless of mind, very strong in desire, fine of body, loving to friends, and full of pretence.
character wealth: ~ Able, eats little, has little desire, owns gems and gold, is restless, very cunning, and makes many kinds of things.`,
  (i) => (k) => (k.sign("As") === i ? yes([k.lord(1)], `${k.signName(i)} rises`) : null));

// ================================================================ 16. the figure of a man, laid out from the Sun's star to the star of birth
const FIGURE = [[3, "head"], [3, "face"], [2, "shoulders"], [2, "arms"], [2, "hands"], [5, "chest"], [1, "navel"], [1, "loins"], [2, "knees"], [6, "feet"]] as const;
const figure = (k: Kit) => { let n = mod(k.star("Mo") - k.star("Su"), 27); return FIGURE.findIndex(([m]) => (n -= m) < 0); };
table("16", "star", `
3 wealth self: + Shines with gems, gold, fine clothes and the umbrella of rank.
wealth self: + Enjoys sweet food, beds and seats, speaks well, and is always cheerful and smiling.
family fame: + Broad-shouldered, an ornament of the family, known for great festivals, commanding, very brave and very generous.
travel fame: + Leaves the homeland, is strong, proud and brave, and wins great standing by living abroad.
character work: ~ Without the gift of giving or other good virtues, a judge of gems and the like, who mixes truth with lies.
work learning: + Like a ruler in the family, well behaved, of great and wide fame, and expert in the sciences.
character learning: + Forgiving, afraid of battle, skilled in the arts, devoted to duty, and very generous.
character fame: ~ Ruled by desire, done with good work, fond of song and dance, versed in the arts, and of matchless fame.
travel character: - Moves about many countries in many ways, is without energy, restless, thin, and untruthful.
work: - Works the land, has little sense of duty, and does service for others.`,
  (i) => born((k) => figure(k) === i, (k) => `the Moon's star, ${STARS[k.star("Mo")]}, is ${mod(k.star("Mo") - k.star("Su"), 27) + 1} from the Sun's, ${STARS[k.star("Su")]}: the ${FIGURE[i][1]} of the figure`, "Su", "Mo"));
// ================================================================ words for the conditions that follow
const when = (c: Part[]): When => { const t = cond(...c); return (k) => { const r = t(k); return r && (r.by.length ? r : yes([k.lord(1)], ...r.because)); }; };
const sort = (c: Part[]): Kind => { const t = c.length === 1 && typeof c[0] === "string" && !/[;|]/.test(c[0]) ? c[0] : ""; return /^L\d+ in [^f]*$/.test(t) ? "lord" : /^\w\w in [^f]*$/.test(t) ? "house" : /^\w\w sign /.test(t) ? "sign" : "yoga"; };
const w = (at: string, topics: string, text: string, ...c: Part[]) => { b.as(sort(c)); b.put(at, topics, text, when(c)); };
const named = (name: string, at: string, topics: string, text: string, ...c: Part[]) => { b.as("yoga"); b.put(at, topics, text, when(c), { name }); };
const put = (k: Kit, g: Graha[]) => g.map((x) => k.put(x)).join("; ");
/** All of these in such houses. */
const allIn = (g: Graha[], h: number[], from: From = "As") => (k: Kit): Found => say(g.every((x) => h.includes(k.h(x, from))), put(k, g) + (from === "As" ? "" : `, counted from ${k.name(from as Graha)}`), ...g);
/** At least so many hard (or gentle) planets in a house. */
const hards = (h: number, n = 1, from: From = "As") => (k: Kit): Found => { const g = k.in(h, from, k.hards); return say(g.length >= n, put(k, g), ...g); };
const softs = (h: number, n = 1, from: From = "As") => (k: Kit): Found => { const g = k.in(h, from, k.softs); return say(g.length >= n, put(k, g), ...g); };
const house = (k: Kit, h: number) => `house ${h} is ${k.signName(k.at(h))}`;
/** The sign of a house is ruled by one of these. */
const ruled = (h: number, by: Graha[]) => (k: Kit): Found => say(by.includes(k.lord(h)), `${house(k, h)}, a sign of ${k.name(k.lord(h))}`, k.lord(h));
/** The middle of a house lies as far into its sign as the ascendant does; the parts of the sign are read there. */
const cusp = (k: Kit, n: number, h: number) => LORDS[vargaSign(n, mod(k.c.ascSign + h - 1, 12) * 30 + k.deg("As"))];
/** A house touched by a planet and in one of its six parts: its sign, half, third, ninth, twelfth or thirtieth. */
const mine = (h: number, g: Graha) => (k: Kit): Found => say([1, 2, 3, 9, 12, 30].some((n) => cusp(k, n, h) === g) && k.touch(g, k.at(h)), `${house(k, h)}, in a part of ${k.name(g)}'s, and ${k.name(g)} ${k.h(g) === h ? "stands in it" : "looks at it"}`, g);
const waning = (k: Kit): Found => say(!k.waxing, "the Moon is waning", "Mo"), waxing = (k: Kit): Found => say(k.waxing, "the Moon is waxing", "Mo"), full = (k: Kit): Found => say(k.light > 0.93, "the Moon is full or nearly so", "Mo");
/** Who looks at a house or a planet: the full sight alone. */
const seers = (k: Kit, h: number) => k.seenBy(k.at(h));
const either = (...sets: string[]): Part => { const all = sets.map((s) => when([s])); return (k) => { for (const t of all) { const r = t(k); if (r) return { text: r.because.join("; "), by: r.by }; } return null; }; };

// ================================================================ 17. the first house
w("17.3", "self rivals", "+ Playful, strong, a ruler in the family, free of fear, and a destroyer of enemies. || death+ Lives long.", (k) => say(seers(k, 1).length === 7, `all seven planets look at the ascendant: ${put(k, SEVEN)}`, ...SEVEN));
w("17.4", "work character", "+ A ruler, and a modest one.", softs(1, 3));
w("17.4", "wealth mind", "- Full of pain, poverty and grief, and a great eater.", hards(1, 3));
named("Lagnadhi", "17.5", "work health marriage", "+ A minister, a commander or a lord of land, married more than once, free of illness and fear, handsome, with friends, of good conduct and always cheerful. || death+ Lives long.", allIn(KIND, [6, 7, 8]), "Me Ju Ve untouch Su Ma Sa Ra Ke");
// 17.7 to 17.14. The build follows the lord of the navamsa that rises; the figures of the planets are those of verses 7 to 13.
const BUILD: [Graha, string][] = [["Su", "brave, deep and clever, good-looking, dark and ruddy, thin-haired, well rounded, honey-eyed, strong in bone, of bile, and not tall"], ["Mo", "fine of speech, clear of mind, well built, full-blooded, with dark curled hair and lotus eyes, of phlegm and wind, and very fair"], ["Ma", "strong in marrow, red and fair, very generous, fierce, brave, of bile, tawny-eyed, youthful, proud and short"],
  ["Me", "dark, veined, skilled in the arts, curious, soft of speech, mixed in humours, of middling looks, with coppery eyes"], ["Ju", "short, golden, strong in fat, of good voice and large mind, able, tawny-eyed, phlegmatic and stout"], ["Ve", "dark as a rain cloud, of phlegm and wind, with petal eyes and curled dark hair, long straight arms, passionate, and of a proud walk"], ["Sa", "dark, veined, lazy, with rough hair, thin and tall, with large teeth and nails, tawny eyes, and much wind"]];
for (const [g, text] of BUILD) { b.as("division"); b.put("17.14", "self", `~ In build like ${g === "Su" || g === "Mo" ? "the " : ""}${NAMES[g]}: ${text}.`, (k) => (LORDS[k.nav("As")] === g ? yes([g], `the navamsa that rises is ${k.signName(k.nav("As"))}, of ${k.name(g)}`) : null)); }
([["+ Of a clear and good temper (sattva).", ["Su", "Mo", "Ju"]], ["~ Of a passionate temper (rajas).", ["Me", "Ve"]], ["- Of a dark temper (tamas).", ["Ma", "Sa"]]] as [string, Graha[]][]).forEach(([t, g]) => { b.as("division"); b.put("17.15", "character", t, (k) => { const l = LORDS[k.varga(30, "Su")]; return g.includes(l) ? yes(["Su", l], `the Sun is in the thirtieth part of ${k.name(l)}`) : null; }); });
// 17.16 to 17.20. The body laid over the houses by the third of the sign that rises: houses 2 to 6 the right side, 12 to 8 the left.
const BODY = [["head", "eye", "ear", "side of the nose", "cheek", "jaw", "mouth"], ["neck", "shoulder", "upper arm", "side", "side of the heart", "side of the belly", "navel"], ["lower belly", "side of the loins", "groin", "thigh", "knee", "shin", "feet"]];
for (let t = 0; t < 3; t++) for (let h = 1; h <= 12; h++) {
  const part = h === 1 ? BODY[t][0] : h === 7 ? BODY[t][6] : `${h < 7 ? "right" : "left"} ${BODY[t][h < 7 ? h - 1 : 13 - h]}`, on = (soft: boolean): When => (k) => { const g = k.in(h, "As", soft ? k.softs : k.hards); return k.third("As") === t + 1 && g.length ? yes(g, `the ${ORDINAL[t + 1]} third of ${k.signName(k.sign("As"))} rises`, ...g.map((x) => k.put(x))) : null; };
  b.as("house"); b.put("17.18", "self", `illness- A wound or scar on the ${part}.`, on(false)); b.put("17.18", "self", `~ A mole or birthmark on the ${part}.`, on(true));
}
(["Su|wood or a four-footed animal", "Mo|a horned or a water animal", "Ma|poison, fire or a weapon", "Me|earth or a person", "Sa|stone or a disorder of wind"]).forEach((x) => { const [g, by] = x.split("|"); w("17.19", "self", `illness- A wound or scar made by ${by}.`, `${g} in 6; ${g} hard`); });
w("17.20", "self", "illness- A wound or scar.", hards(6), "H6 untouch soft");
w("17.20", "self", "~ A mole or birthmark, and no wound.", hards(6), "H6 touch soft");
w("17.20", "self", "illness- A wound or scar is certain on the limb where three planets stand with Mercury.", (k) => { const g = k.with("Me", SEVEN); return say(g.length >= 3, `${k.put("Me")}, with ${k.names(g)}`, "Me", ...g); });
w("17.21", "father wealth", "~ Never lives on the father's money; rises high by own strength.", "Mo sign Ar; Sa sign Aq; Su sign Sg; Ve sign Cp");
w("17.22", "wealth family", "- Very poor, and a terror to the family.", hards(1), hards(4), hards(7), hards(10), hards(2));
w("17.23", "character mind", "+ Austere, master of the senses, and shining with a kingly mind.", "Ju in 1 5; Mo in 10");
w("17.25", "character", "conduct- Given to stealing, with the power to do great harm to others' hands and feet.", "Me Ma Sa in 6");
w("17.26", "rivals", "loss- Loses a hand or foot to the harsh punishment of theft.", "Sa sign Cn; Ma sign Cp");
w("17.27", "longevity", "death- Dies by a thunderbolt. || conduct- Of bad acts.", "Su Ma Sa sign Ge Sg Aq Pi");
w("17.28", "travel mind", "+ Visits many holy places, and is of good mind.", (k) => { const g = k.in(8, "As", k.softs).filter((x) => k.seenBy(x).some((y) => k.soft(y))); return say(g.length, `${put(k, g)}, seen by ${k.names([...new Set(g.flatMap((x) => k.seenBy(x).filter((y) => k.soft(y))))])}`, ...g); });
w("17.29", "character", "conduct- Does low work, even if born in a good family.", (k) => say(LORDS[k.varga(3, "As")] === "Me", "the third that rises is Mercury's", "Me"), "Mo in 7");
w("17.30", "self", "illness- Of defective body.", "Su Sa in 2; Mo in 10; Ma in 7");
w("17.31", "health", "illness- Troubled by asthma, wasting, disease of the spleen and growths.", (k) => say(k.hemmed("Mo"), `${k.put("Mo")}, between hard planets`, "Mo"), "Sa in 7");
w("17.32", "wealth", "- Without wealth.", "Su with Mo", (k) => say(k.nav("Mo") === 4 && k.nav("Su") === 3, "each is in the other's ninth part", "Su", "Mo"));
w("17.33", "health", "illness- The eyes lose their light through excess of wind.", "Su Mo Ma Sa in 2 6 8 12");
w("17.34", "health", "illness- Loses hearing.", "Su Ma Sa in 3 5 11; Su Ma Sa unseen Mo Me Ju Ve");
w("17.34", "health", "illness- Hurt to the ears.", hards(7, 2), "H7 unseen soft; H7 lone soft");
w("17.35", "health", "illness- Disease of the ears.", "Ve in 2 12 | Ma in 2 12");
w("17.35", "health", "illness- A defect of sight.", "Mo in 2 12");

// ================================================================ 18. the second house
w("18.2", "wealth", "- Without money.", "H2 touch Su Ma Sa");
w("18.2", "wealth", "- Without money beyond any doubt.", "H2 touch Su Ma Sa Mo", waning);
w("18.3", "wealth", "+ Very great wealth.", "Su in 2; Su unseen Sa");
w("18.3", "wealth gains", "+ Money comes from many sides.", softs(2));
w("18.4", "wealth", "+ Wealth.", "Ju in 2; Ju seen soft");
w("18.4", "wealth", "- Loses money.", "Me in 2; Me seen Mo");
w("18.5", "wealth", "- Loses money gathered before, and new money is held back.", "Mo in 2; Mo seen Me", waning);
w("18.6", "wealth", "+ Money comes in.", "Ve in 2", (k) => { const e = eyes(k, "Me", "Ve"); return say(e, e ?? "", "Me"); });
w("18.6", "wealth", "+ Gains very great wealth.", "Ve in 2; Ve touch soft");

// ================================================================ 19. the third house
w("19.2", "siblings", "loss- Without brothers and sisters.", ruled(3, FOUL), "H3 touch Su Ma Sa");
w("19.2", "siblings", "+ Has brothers and sisters.", ruled(3, KIND), "H3 touch soft; H3 untouch hard");
w("19.3", "siblings", "loss- Elder brothers and sisters are lost.", "Su in 3");
w("19.3", "siblings", "loss- Younger brothers and sisters are lost.", "Sa in 3");
w("19.3", "siblings", "loss- Both elder and younger brothers and sisters are lost.", "Ma in 3");
w("19.5", "siblings", "loss- Brothers and sisters are born and lost.", "Sa in 3; Sa seen Ma");
w("19.5", "siblings", "+ Lasting good to younger brothers and sisters.", "Sa in 3; Sa seen Ju Ve");
w("19.6", "siblings", "illness- Brothers and sisters are sickly.", (k) => say(cusp(k, 1, 3) === "Mo" || cusp(k, 9, 3) === "Mo", `${house(k, 3)}, in a part of the Moon's`, "Mo"), "H3 seen Ma");
w("19.7", "siblings", "loss- The lives of brothers and sisters are in doubt; one may live long and equal a ruler.", "Su in 9; Su own");
w("19.8", "siblings", "loss- Loses brothers and sisters.", "Mo seen Su Ma Sa; Mo unseen soft");

// ================================================================ 20. the fourth house
w("20.1", "home wealth", "+ Plenty of friends, villages, cattle and fields.", "H4 touch soft; H4 untouch hard");
w("20.2", "family", "loss- The family wastes away.", "Ju in 1; Sa in 2", hards(7));
w("20.3", "fame", "- Loses honour.", "Mo seen Su Ma Sa; Mo unseen soft");
w("20.3", "family", "loss- The family is ruined.", hards(12), hards(7), hards(1));
w("20.4", "mother", "death- The mother does not live.", "Ju in 1; Sa in 2; Ra in 7");

// ================================================================ 21. the fifth house
w("21.3", "children", "+ Has children.", "H5 touch soft; H5 untouch hard");
w("21.3", "children", "loss- Without children.", "H5 touch hard; H5 untouch soft");
w("21.4", "children", "+ Gains children.", "H5 seen L5; H5 seen soft");
w("21.4", "children", "loss- Gains no children.", "H5 seen hard; H5 untouch L5; H5 unseen soft");
w("21.6", "children", "+ Children come early.", "Mo Ma Ve sign Ge Vi Pi");
w("21.6", "children", "loss- No children, early or late.", "Mo Ma Ve sign Sg");
w("21.7", "children", "~ As many children as there are planets that look at the fifth house.", (k) => { const g = seers(k, 5); return say(g.length, `${k.names(g)} look${g.length > 1 ? "" : "s"} at the fifth house: ${g.length}`, ...g); });
w("21.10", "children", "loss- Without children.", ruled(5, FOUL), "H5 with hard; H5 unseen soft");
w("21.11", "children", "loss- Without children.", "Ve in 7; Mo in 10", hards(4));
w("21.12", "children", "+ Many children.", (k) => { const l = cusp(k, 9, 5); return say((l === "Ve" || l === "Mo") && k.sees(l, k.at(5)), `the fifth house is in a ninth part of ${k.name(l)}'s, and ${k.name(l)} looks at it`, l); });
w("21.14", "children", "~ Adopts a child.", "Sa in 5; Sa own; Sa seen Mo");
w("21.14", "children", "~ Takes in a child bought for money.", "Sa in 5; Sa own; Sa seen Me");
w("21.15", "children", "loss- No child lives.", (k) => { const l = k.lord(5), g = [5, 6, 12].map((h) => k.in(h, l, k.hards)); return say(g.every((x) => x.length), `${k.putLord(5)}; in the 5th, 6th and 12th from it ${put(k, g.flat())}`, l, ...g.flat()); });
w("21.18", "children", "loss- As many losses before birth as there are hard planets looking at the fifth house.", "H5 seen hard; H5 unseen soft");
w("21.19", "children", "loss- Each child that is born is lost.", "Ma in 5; Ma unseen Ju Ve");
w("21.19", "children", "loss- Only the first child is lost.", "Ma in 5; Ma seen Ju/Ve");

// ================================================================ 22, 23. the sixth and seventh houses
w("22.2", "rivals health", "+ Enemies and illness are destroyed.", "H6 touch hard; H6 untouch soft");
w("22.2", "rivals", "- Enemies arise. || illness- Illness arises.", "H6 touch soft; H6 untouch hard");
w("23.2", "marriage", "+ Marries without delay.", (k) => { const n = [9, 12, 3].find((n) => [1, 7].every((h) => k.soft(cusp(k, n, h)))); return say(n, `in the ${{ 9: "ninth", 12: "twelfth", 3: "third" }[n ?? 3]} parts the first and seventh houses belong to ${k.name(cusp(k, n ?? 3, 1))} and ${k.name(cusp(k, n ?? 3, 7))}`, cusp(k, n ?? 3, 1), cusp(k, n ?? 3, 7)); });
w("23.3", "marriage", "+ Is sure to marry.", ruled(7, ["Mo", ...KIND]), "H7 with soft; H7 seen soft");
w("23.3", "marriage", "loss- Does not marry.", ruled(7, FOUL), "H7 with hard; H7 seen hard; H7 untouch soft");
w("23.3", "marriage", "- When marriage is near there is only talk.", "H7 touch soft; H7 touch hard", ruled(7, FOUL));
w("23.4", "marriage children", "~ One marriage and one child.", "Su Mo in 6 12");
w("23.5", "children", "loss- A marriage without children.", "Ve in 7; Sa in 1; H7 unseen soft", ruled(7, FOUL), (k) => say(k.sign("As") % 4 === 3 ? k.deg("As") > 27 : k.sign("As") % 4 === 0 && k.deg("As") < 3, `the ascendant is at ${k.deg("As").toFixed(1)} degrees of ${k.signName(k.sign("As"))}, at the knot of two signs`));
w("23.6", "marriage children", "loss- Without spouse and children.", hards(12), hards(7), "Mo in 5");
w("23.8", "marriage", "loss- Without a spouse.", "Me Ve in 7; H7 unseen soft");
w("23.8", "marriage", "~ Marries late in life.", "Me Ve in 7; H7 seen soft");
w("23.9", "marriage", "~ As many marriages as there are of Venus, the Moon, Jupiter and Mercury in the seventh house or looking at it.", (k) => { const g = (["Ve", "Mo", "Ju", "Me"] as Graha[]).filter((x) => k.touch(x, k.at(7))); return say(g.length, `${put(k, g)}: ${g.length}`, ...g); });
w("23.10", "marriage", "+ One marriage.", "Su Me in 7", (k) => say(["Ma", "Su"].includes(cusp(k, 9, 7)), `the seventh house is in a ninth part of ${k.name(cusp(k, 9, 7))}'s`, cusp(k, 9, 7)));
w("23.11", "marriage", "~ Married many times.", mine(7, "Ve"), "H7 seen Ve; H7 unseen Su Ma Sa");
w("23.11", "marriage", "~ Married many times.", (k) => { const n = [1, 2, 3, 9, 12, 30].filter((n) => ["Mo", "Me", "Ju"].includes(cusp(k, n, 7))); return say(n.length >= 3, `${house(k, 7)}, in gentle parts in ${n.length} of the six divisions`, cusp(k, n[0] ?? 1, 7)); }, "H7 seen Ve; H7 unseen Su Ma Sa");
w("23.12", "marriage", "loss- Without a spouse.", "Ma in 7; Ma unseen Sa");
w("23.12", "marriage", "death- Marries, and the spouse dies.", "Ma in 7; Ma seen Sa; Ma unseen soft");
w("23.13", "marriage", "loss- Does not marry, or the spouse dies before long.", "Ra in 7", (k) => { const g = seers(k, 7).filter((x) => k.hard(x)); return say(g.length >= 2, `${k.names(g)} look at the seventh house`, ...g); });
w("23.14", "marriage", "death- The spouse does not live.", "Ma in 6; Ra in 7; Sa in 8");

// ================================================================ 24, 25. the eighth and ninth houses
w("24.2", "longevity", "death- Brings death.", "Su in 8; Su seen Sa; Su unseen soft");
w("25.3", "fortune home", "+ Fortune rises in the homeland.", "H9 touch L9");
w("25.3", "fortune travel", "+ Fortune rises in another country.", "H9 untouch L9; H9 touch soft; H9 untouch hard");
w("25.3", "fortune", "+ Always fortunate.", "L9 exalted");
w("25.3", "fortune", "- Fortune comes with much sorrow.", "L9 weak; H9 touch hard");
w("25.4", "fortune", "+ Fortunate.", "L9 in 1 4 5 7 9 10; L9 able");
w("25.5", "fortune wealth", "+ Fortunate, fond of pleasure, and of great wealth.", (k) => { const g = SEVEN.filter((x) => [1, 3, 5].includes(k.h(x)) && k.sees(x, k.at(9)) && k.mighty(x)); return say(g.length, `${put(k, g)}, strong and looking at the ninth house`, ...g); });
w("25.6", "fortune family", "+ Very fortunate, and the ornament of the family, like a swan on its lake.", (k) => { const g = k.in(9, "As", SEVEN).filter((x) => k.own(x) && k.seenBy(x).some((y) => k.soft(y))); return say(g.length, `${put(k, g)}, at home and seen by a gentle planet`, ...g); });
w("25.7", "work fame", "+ A minister or a ruler, by the standing of the family, above all when gentle planets look on.", "Su Ma Mo in 9; Su Ma able");
named("Lakshmi", "25.8", "fortune wealth", "+ Rises to wealth and plenty.", (k) => { const g = k.in(9, "As", SEVEN).filter((x) => k.exalted(x)); return say(g.length, `${put(k, g)}, exalted`, ...g); });
w("25.8", "fortune work", "+ A ruler, moving at ease among elephants.", (k) => { const g = k.in(9, "As", SEVEN).filter((x) => k.exalted(x) && k.seenBy(x).some((y) => k.soft(y))); return say(g.length, `${put(k, g)}, exalted and seen by a gentle planet`, ...g); });

// ================================================================ 26. the tenth house
const tenth = (g: Graha) => (k: Kit): Found => { const f = (["As", "Mo"] as const).filter((x) => k.h(g, x) === 10 && g !== x); return say(f.length, `${k.put(g)}, tenth from ${f.map((x) => (x === "As" ? "the ascendant" : "the Moon")).join(" and ")}`, g); };
w("26.3", "work", "+ Lives by many arts, by fine speech, by every kind of effort, and by daring.", "Mo in 10");
([["Su", "+ Earns by many undertakings; if the Sun is strong, a ruler, well built, and glad at heart."], ["Ma", "~ Daring, lives by harsh work like a hunter's, clings to pleasures, and at times lives far away."], ["Me", "+ Earns money, leads many people, practises crafts, is bold, and lives by learned work."], ["Ju", "+ Money comes from many sides, by varied work, with honour from a ruler."],
  ["Ve", "+ Lives by many sciences and arts, is ready to give, modest, earns by work, and has honour from leaders and a noble nature."], ["Sa", "- Lives by low work, is thin, worried and afraid of quarrels, short of grain and money, unsteady from great anxiety, and not of clean ways."]] as [Graha, string][]).forEach(([g, t], i) => w(`26.${5 + i}`, "work wealth", t, tenth(g)));
([["Su", "the father", "father"], ["Mo", "the mother", "mother"], ["Ma", "an enemy", "rivals"], ["Me", "a friend", "gains"], ["Ju", "a brother", "siblings"], ["Ve", "the spouse", "marriage"], ["Sa", "servants", "gains"]] as [Graha, string, string][]).forEach(([g, from, t]) => w("26.11", `wealth work${t === "gains" ? "" : ` ${t}`}`, `+ Money comes from ${from}.`, tenth(g)));
// 26.12 to 26.15. The lord of the tenth is counted from the strongest of the ascendant, the Moon and the Sun; the ninth part it holds names the work.
([["Su", 12, "medicines, wool, grass, gold and gems"], ["Mo", 13, "a spouse, things of water, farming and the like"], ["Ma", 13, "fire, daring, metals and weapons"], ["Me", 13, "poetry and the arts"], ["Ju", 14, "the learned, and right and holy duties"], ["Ve", 14, "cattle, silver and gems"], ["Sa", 14, "low kinds of work"]] as [Graha, number, string][]).forEach(([g, v, by]) => w(`26.${v}`, "work wealth", `~ Lives by ${by}.`, (k) => {
  const s = k.strongest([k.lord(1), "Mo", "Su"]), from: From = s === k.lord(1) ? "As" : s, l = k.lord(10, from);
  return say(LORDS[k.nav(l)] === g, `${k.putLord(10, from)}, in the ninth part of ${k.signName(k.nav(l))}, a sign of ${k.name(g)}`, l, g);
}));
w("26.16", "wealth work", "+ Wealth is won by own strength.", "Su high");
w("26.17", "wealth home", "+ Great comfort of land and money.", (k) => { const g = [1, 2, 11].flatMap((h) => k.in(h, "As", k.softs)).filter((x) => k.mighty(x)); return say([1, 2, 11].every((h) => g.some((x) => k.h(x) === h)) || g.length >= 3, `${put(k, g)}, strong`, ...g); });

// ================================================================ 27, 28. the eleventh and twelfth houses
([["Su", "+ Much money from a ruler, a family of thieves, a quarrel, or cattle."], ["Mo", "+ Growing wealth in waters, in the other sex, in elephants and horses."], ["Ma", "+ Gains fine ornaments, gems and gold; has unusual journeys, much daring, and skill in many arts."], ["Me", "+ Comfort from poetry, crafts and writing; stores goods by method and bold effort; friendship with merchants."],
  ["Ju", "+ Wealthy in gold, through holy rites and good people, sheltered by a ruler, and very kind."], ["Ve", "+ Gains silver, pearls and much wealth through entertainers and through travel."], ["Sa", "+ Gains in dark stones, iron, cattle and elephants, with standing among villages and towns."]] as [Graha, string][]).forEach(([g, t], i) => w(`27.${2 + i}`, "gains wealth", t, mine(11, g), ...(g === "Mo" ? [waxing] : [])));
w("27.3", "gains wealth", "- Loses waters, cattle and horses.", mine(11, "Mo"), waning);
w("27.9", "gains wealth", "+ Gains in many ways.", "H11 touch soft", (k) => say([1, 9].some((n) => ["Mo", ...KIND].includes(cusp(k, n, 11))), `${house(k, 11)}, in a gentle planet's part`, k.lord(11)));
w("27.9", "gains wealth", "+ Gains in every way.", (k) => say(SEVEN.every((g) => k.touch(g, k.at(11))), `every planet stands in the eleventh house or looks at it: ${put(k, SEVEN)}`, ...SEVEN));
w("28.2", "wealth", "- A ruler takes the money.", "Mo in 12; H12 touch Ma", waning);
w("28.2", "wealth", "- A ruler takes the money.", "Su in 12; H12 touch Ma");
w("28.3", "wealth", "+ Gathers and keeps wealth.", "Mo Me Ju Ve in 12", (k) => say(k.waxing, "the Moon is waxing", "Mo"));
w("28.3", "wealth", "- Loses money.", "Sa in 12; Sa touch Ma");

// ================================================================ 29. hard combinations that touch the houses
const reached = (h: number, from: From) => (k: Kit): Found => { const s = k.at(h, from), g = SEVEN.filter((x) => k.touch(x, s) && (x === LORDS[s] || k.soft(x))); return say(g.length, `${k.names(g)} touch${g.length > 1 ? "" : "es"} ${k.signName(s)}, house ${h} from ${from === "As" ? "the ascendant" : "the Moon"}`, ...g); };
w("29.1", "marriage", "+ Is sure to have a spouse.", reached(7, "As"), reached(7, "Mo"));
w("29.1", "children", "+ Is sure to have children.", reached(5, "As"), reached(5, "Mo"));
w("29.1", "marriage", "death- The spouse dies.", "Su in 1; Sa in 7");
w("29.1", "children", "loss- Harm to the children.", "Ma in 5");
w("29.2", "marriage", "death- The spouse dies by a noose, by fire or the like.", (k) => say(k.hemmed("Ve"), `${k.put("Ve")}, between hard planets`, "Ve"), hards(4), hards(8), "Ve unseen soft");
w("29.3", "marriage health", "illness- Husband and wife are both blind in one eye.", "Su Mo in 6 12", (k) => say(!k.joined("Su", "Mo"), "they stand apart", "Su", "Mo"));
w("29.3", "marriage", "loss- The spouse is frail or lost.", "Su Ve in 5 7 9; Su with Ve");
w("29.4", "children", "loss- A marriage without children.", "Ve in 7; Sa in 1; H5 untouch soft", (k) => say(k.deg("Ve") < 3 + 1 / 3 || k.deg("Ve") > 26 + 2 / 3, `Venus is at ${k.deg("Ve").toFixed(1)} degrees, near the edge of its sign`, "Ve"));
w("29.5", "marriage children", "loss- Without spouse and children.", hards(1), hards(7), hards(12), "Mo in 5", waning);
w("29.6", "marriage children", "loss- Without spouse and children.", allIn(["Ma", "Ve", "Sa"], [7], "Mo"));
w("29.7", "marriage", "conduct- Unfaithful in marriage.", "Ve in 7; H7 host Ma/Sa; H7 seen Ma/Sa");
w("29.8", "health", "illness- Wasting disease.", (k) => say((k.nav("Mo") === 4 && k.nav("Su") === 3) || (k.joined("Su", "Mo") && [3, 4].includes(k.sign("Su"))), `${put(k, ["Su", "Mo"])}; in the ninth-part chart they are in ${k.signName(k.nav("Su"))} and ${k.signName(k.nav("Mo"))}`, "Su", "Mo"));
w("29.9", "health", "illness- Blind, by the humour of the strongest of the four.", "Su Mo Ma Sa in 2 6 8 12");
w("29.10", "health", "illness- Has leprosy or a like disease of the skin.", (k) => { const h = [5, 9].find((x) => [1, 3, 7, 9].includes(k.at(x)) && SEVEN.filter((g) => k.hard(g) && k.touch(g, k.at(x))).length >= 2), g = h ? SEVEN.filter((x) => k.hard(x) && k.touch(x, k.at(h))) : []; return say(h, `${h ? house(k, h) : ""}, held or seen by ${k.names(g)}`, ...g); });
w("29.11", "health", "illness- Loses hearing.", "Su Mo Sa in 3 5 9 11; Su Mo Sa untouch Me Ju Ve");
w("29.11", "health", "illness- Hurt to the teeth.", "Su Mo Sa in 7; H7 untouch Me Ju Ve");
w("29.12", "mind", "illness- Troubled as if by a spirit.", "Mo in 1; Mo with Ra/Ke", hards(5), hards(9));
w("29.12", "health", "illness- Hurt to the eyes.", "Mo in 1; Mo with Ra/Ke");
w("29.13", "health", "illness- Always of excess wind.", "Ju in 1; Sa in 7");
w("29.13", "character", "- Carried away by pride.", "Ju in 1; Ma in 7");
w("29.14", "health", "illness- Troubled by disorder of wind.", "Ma in 5 7 9; Sa in 1");
w("29.14", "health", "illness- Troubled by excess of wind.", "Mo Sa in 12", waning);
w("29.15", "children", "loss- The line ends.", "Mo in 10; Ve in 7", hards(4));
w("29.15", "work", "~ A craftsman.", "Sa in angle; Me seen Sa");
w("29.15", "character", "conduct- Low in ways.", "Su Mo in 7; H7 seen Sa");

// ================================================================ 30 to 38. the nine in the twelve houses
const houses = (ch: string, g: Graha, rows: string) => table(ch, "house", rows, (i) => inHouse(g, i + 1));
houses("30", "Su", `
self character: ~ Thin-haired, lazy at work, angry, fierce, tall, proud, rough of body, brave and unforgiving. || illness- Disease of the eyes. || conduct- Without pity.
wealth children home: - Without money, children or good vehicles, dull of mind, left by good people, and living in another's house.
wealth siblings character: + Kind of speech, with money, vehicles and servants, set on good work, and strong; few younger brothers or sisters.
home father wealth: - Without comfort, vehicles or money, wounds the father's heart, and has no settled home.
children character: - Few children, devoted to Shiva, without comfort, good work or money, and restless by nature.
rivals work: + Always happy, a destroyer of enemies, spirited, with good vehicles and great vigour, and a ruler's minister.
marriage wealth: - Without wealth or glow, and worn thin by a ruler's anger. || illness- Meets fear and illness. || conduct- Of bad conduct.
rivals mind wealth: - Has many enemies, fails in judgement, is very angry, poor and thin. || illness- Weak of sight.
character children mother: ~ Turned away from religious work, yet of good mind; happy in children and friends, and at odds with the mother's family.
work wealth children: + Of good mind, with vehicles and money by a ruler's favour, happy in children, helpful to the good, with fine ornaments.
gains fame: + Loves song, does good work, has bright fame and full coffers, and always gains money from rulers.
father health: - At odds with the father, and of contrary mind. || illness- The eyes are without light.`);
([["Cn", "self: + Has eyes wide as the lotus."], ["Ar", "character: conduct- Overturns what is right and settled."], ["Le", "health: illness- Blind at night."], ["Li", "wealth: - Struck by poverty."], ["Li", "children: loss- Without children."]] as const).forEach(([s, t]) => { const [topics, text] = t.split(": "); w("30.1", topics, text, `Su in 1; Su sign ${s}`); });
houses("31", "Mo", `
self: ~ Here the Moon lifts up or casts down as its sign allows.
wealth children: ~ Happy in children and money and modest with a full Moon; less so as it wanes.
character siblings: - Proud, miserly, of little sense, dependent on relatives, and without fear. || conduct- Cruel, and without pity.
home wealth marriage: + Gains money from things of water, has joy from farming, spouse, vehicles and children, and is devoted to the gods.
children character wealth: + Master of the senses, truthful, cheerful, fully happy in money and children, a good gatherer, and well behaved.
health rivals: - Very lazy, harsh, angry, and with many enemies. || illness- Of weak digestion. || conduct- Without pity, and of bad mind.
marriage wealth: - Very proud, ruled by desire, thin, and without money or modesty.
health wealth: - Very poor, harassed by thieves, enemies and rulers, and shaken by worry. || illness- Worn by many illnesses.
marriage children travel: + Has spouse, children and money, loves to hear the old stories, does good work and visits holy places.
wealth fame: + Gains money from rulers, and has fame, good sense, spirit, contentment, and wealth that stays.
gains fame: + Gains honours, many kinds of wealth and vehicles, fame, good enjoyments and virtue, and is cheerful.
character rivals: - Without good nature or good friends, angry, and with growing enemies. || illness- Trouble in the eyes.`);
([["wealth self: + Skilled, handsome, rich and full of enjoyments, the best among people.", "Mo sign Ar Ta Cn"], ["self: illness- Unsound of mind, low, deaf, disabled or mute, and very thin.", "not Mo sign Ar Ta Cn"]] as const).forEach(([t, c]) => { const [topics, text] = t.split(": "); w("31.1", topics, text, "Mo in 1", c); });
w("31.2", "wealth children", "+ Happy in children and money, and modest.", "Mo in 2", full); w("31.2", "wealth mind", "- Halting in speech, poor, and of little sense.", "Mo in 2", waning);
houses("32", "Ma", `
character travel: ~ Of wandering mind, bold to excess, and often going about. || illness- Wounded in body.
wealth character: - Poor, dependent on bad people, of bad mind, and at odds with others. || conduct- Quite without pity.
wealth siblings: + High comfort by a ruler's favour, generosity, fine courage and money. || loss- No joy from brothers and sisters.
home travel: - Sorrow from friends and vehicles, and life away from home. || illness- Strong illness and weakness of body.
children marriage: - No joy from spouse, friends or children, and a contrary mind. || illness- Troubled by phlegm and wind.
rivals health: + Of very strong digestion, angry, stills the whole host of enemies, keeps good company, and is strong in desire.
marriage rivals: - Useless worries, wears down under enemies, and suffers great sorrow over spouse and home.
health character: - Without good fortune, does low work, is blind in judgement, and blames good people. || illness- Defect of the eyes, and trouble from blood.
fortune wealth: - Little gain from a ruler's esteem; merit and money waste away. || conduct- The mind turns to harming others.
work wealth: + The equal of a ruler, very content, daring for good, eager to help others, with ornaments, gems and many gains.
gains wealth: + Copper, coral, gold, red cloth and fine vehicles, a ruler's favour, festivity and good events.
family wealth health: - Enmity with friends, anger, much spending, and little glow. || illness- Trouble in the eyes, and a defect of limb. || loss- Bondage.`);
houses("33", "Me", `
self character children: + Calm, modest, very generous, always of good conduct, very steady, learned, versed in the arts, with many children.
wealth character: + Of pure conduct, fond of teachers, happy in wealth won by skill, very handsome, and rising high.
siblings character: - Left by relatives for acting rashly, without clarity of heart or comfort, and skilful in doing as desired.
home wealth learning: + Has good vehicles, grain and money, loves song and dance, and gains learning and ornaments.
children learning: + Happy in children, with many friends, skilled in mantras and debate, well behaved and playful.
rivals health: - Fond of argument, harsh, of hot heart from many enemies, and always lazy. || illness- Sickly.
marriage wealth: + Of good nature and means, always truthful, with a spouse, gold and children.
wealth rivals: ~ Gets all wealth by a ruler's favour, opposes others, is clever and proud, and undoes what others have done.
fortune learning wealth: + Helpful, learned and honoured, glad in servants, money and children, with a mind set on giving.
work wealth: + Wise, of the best work, with many kinds of wealth, honoured by rulers, playful and fine of speech.
gains learning: + Full of enjoyments, very rich, modest, always glad, well behaved, strong, and given to many studies.
character family: - Left by relatives, able in own work, defeats even friends, and is cunning and unclean. || conduct- Without pity.`);
houses("34", "Ju", `
learning fame self: + Learned, esteemed by rulers, wise, grateful, very generous, and handsome.
wealth fame learning: + Handsome, learned, virtuous and famous, free of enmity, weighty, a giver, well behaved and full of wealth.
character health: - Without goodness, miserly, ungrateful, and without love of spouse or children. || illness- Of weak digestion and weak body.
home wealth: + Always glad in honours, many kinds of wealth and vehicles; gains riches by a ruler's kindness.
children learning wealth: + Good friends, the best mantras and sciences, comfort, money and vehicles, and soft speech.
rivals character: ~ Taken up with song, fond of fame, a destroyer of enemies, and slow to finish work begun.
marriage learning work: + Given to study, modest, very happy in spouse and money, a minister, and a maker of poems.
character wealth: - A servant to others, unclean, very poor, without judgement or modesty, always lazy, and thin.
fortune work learning: + A ruler's minister, a doer of good, able, respectful of every science and art, keeps vows, and serves the learned.
work fame children: + The signs of rank, the best vehicles, friends, children, wealth and spouse, and ever-growing fame.
gains wealth: + Ability, money coming in, fine clothes, gems and vehicles, and a ruler's favour.
mind character: - Shaken by worry, angry, lazy, and without good sense or honour. || conduct- Of wrongful mind, and without shame.`);
houses("35", "Ve", `
learning marriage wealth: + Skilled in many arts, clear of speech, happy in love with a fair partner, with a ruler's honours and money.
wealth learning: + Fond of good food and drink, rich in fine clothes, ornaments, money and vehicles, with unusual learning.
character wealth: - Thin, miserly, without money, hot with desire, and hurtful to good people. || conduct- Of bad heart and many bad acts.
home wealth: + Many kinds of comfort from friends, fields, villages and vehicles, worship of the gods, and constant joy.
children learning fame: + Adorned with every art of poetry, with children, vehicles and grain, and honoured and respected by rulers.
rivals marriage: - Not liked by the other sex, without desire, weak, and afraid of enemies.
marriage learning: + Skilled in many arts, fond of water, given to pleasure, and a close friend of dancers.
fame character: ~ Of cheerful face, honoured by rulers, quite fearless, proud, and at times worried over spouse and children. || conduct- Deceitful.
fortune wealth travel: + Spends on guests, teachers, gods and pilgrimages, is daily glad in money and vehicles, lives like a sage, and is free of anger.
work wealth marriage: + Shines with good fortune and honour, set on bathing, worship and meditation, rich, and very fond of spouse and children.
gains learning: + Given to song, dance and the like, always thinking of gain, with a mind turned to good work and duty.
character: - Gives up good work, is hostile, and sets the mind on desire. || conduct- Without pity or truth.`);
houses("36", "Sa", `
wealth: ~ Here Saturn raises or ruins as its sign allows.
home wealth travel: ~ Lives in another's house, is troubled by bad habits and left by people; later, in another land, has vehicles and a ruler's esteem.
fame work rivals: + Honoured by rulers, with good vehicles, head of a village, of much courage, and the protector of many people.
home character: - Lazy, of bad conduct, tied to quarrels, and unclean. || illness- Weakened by bile and wind.
children wealth: - Without money or desire. || illness- A body always worn by illness. || loss- Danger to children.
rivals health: + Defeats enemies, sees merit, keeps the word of the family, is well built, and of very strong digestion.
marriage home: - Lives poorly and keeps to low company, with sorrow over spouse, house and grain. || illness- Weakened by illness.
health character: - Without contentment, full of fear, lazy and thin. || illness- Troubled by skin disease such as ringworm and itch.
character: ~ Keeps to religious work and is pleasing to look at, yet of bad mind. || illness- Defective of limb.
work wealth: + A ruler's chief man, skilled in policy, modest, with charge over villages and forts, very clever, and full of wealth.
gains wealth: + Many gains of dark horses, sapphires, wool, fine things and elephants.
wealth character: - Poor, pained by spending, always lazy, follows low people, and loses every comfort. || illness- Hurt in limb. || conduct- Without pity.`);
w("36.1", "work wealth", "+ The head of a land or a city.", "Sa in 1; Sa sign Li Cp Aq"); w("36.1", "wealth health", "- Unfortunate and poor. || illness- Sickly.", "Sa in 1; not Sa sign Li Cp Aq");
houses("37", "Ra", `
character health: - Of bad mind and nature, and wins disputes. || illness- Pain in the head, and disease. || conduct- Cheats relatives.
wealth: - Talks much, loses money, is poor, and wanders.
siblings rivals fame: + Breaks the power of enemies, is famous, fortunate, happy in pleasures and brave. || loss- Death of brothers or sisters, and of cattle.
home children: - Loses happiness, has no joy from relatives, children or friends, and is always wandering.
children mind: - Without happiness, friends do not grow in number, and the mind wanders. || illness- Sharp pain in the belly.
rivals wealth: + Enemies are destroyed, money comes, strength is great; company with foreigners; trouble to cattle. || illness- Pain in the waist.
marriage: loss- Strife with the spouse, or loss of the spouse. || women- The spouse is fierce, angry, quarrelsome and sickly.
health: illness- Trouble in the hidden parts, disorder of the urine, swelling, and weakness.
fortune wealth family: - Loses virtue and money, has little happiness, wanders, and is poor, with little joy from relatives. || illness- Pain of body.
father rivals work: ~ No joy from the father, unfortunate, yet a destroyer of enemies; trouble from vehicles. || illness- Trouble from wind.
gains wealth fame: + Every gain, much happiness, honour among rulers, clothes, gold and cattle, victory, and every wish.
health character: - Deceitful, affectionate, fond of bad people, and in the service of middling ones. || illness- Disease of the eyes, and hurt to the feet.`);
houses("38", "Ke", `
mind marriage: - Fear, unrest, worry over the spouse, and great anxiety. || illness- Illness, and bodily trouble from wind.
wealth family: - Loss of grain and money, strife in the family, and fear from rulers. || illness- Disease of the mouth.
rivals wealth siblings: ~ Destroys enemies and disputes, with money, enjoyment, power and brilliance. || loss- Loss of relatives. || illness- Constant pain in the arms.
mother home family: - No joy from the mother or friends, loss through the father, without relatives, not long at home, and always troubled.
children health: ~ Dear to relatives, always strong, with few children. || illness- Trouble in the belly from wind and falls.
rivals wealth health: + Enemies are destroyed, cattle bring comfort, money comes, and no illness stays; loses honour through the mother's family.
marriage travel wealth: - Worry on the road, loss of money or danger from water, sorrow over the spouse, spending and unrest.
health: illness- Pain at the seat, such as piles.
fortune children: ~ Trouble ends, children are wished for, and fortune grows through foreigners; laughed at for penance and gifts. || illness- Disease of the arms.
father rivals work: ~ No joy from the father, unfortunate, yet a destroyer of enemies; trouble from vehicles. || illness- Trouble from wind.
gains learning self: + Well-spoken, very learned, good to look at, full of enjoyment, bright, and well dressed; children are unlucky. || illness- Pain at the seat.
wealth rivals mind: ~ Like a ruler, spends much, destroys enemies, and has no peace of mind. || illness- Pain in the feet, eyes and lower belly.`);
w("38.2", "wealth", "+ Very great comfort.", "Ke in 2", (k) => say([2, 3, 5, 6, 8, 11, 1, 7].includes(k.sign("Ke")) && ["Me", "Ju", "Ve", "Mo"].includes(k.host("Ke")), `Ketu is in ${k.signName(k.sign("Ke"))}, a gentle planet's sign`, "Ke"));
w("38.7", "gains", "+ Always gains.", "Ke in 7; Ke sign Sc"); w("38.8", "gains wealth", "+ Great gains.", "Ke in 8; Ke sign Ar Ta Ge Vi Sc");

// ================================================================ 39 to 45. the Sun to Saturn in the signs of each lord, and who looks at them there
/** One line for each verse: the six others in their own order, then the next lord's signs. */
const sights = (ch: string, g: Graha, first: number, signs: string[], rows: string) => {
  const by = (["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa"] as Graha[]).filter((x) => x !== g);
  table(ch, "look", rows, (i) => {
    const eye = by[i % 6], at = signs[Math.floor(i / 6)].split(" ").map((x) => SIGN_CODES.indexOf(x));
    return (k) => { const how = eyes(k, eye, g); return at.includes(k.sign(g)) && how !== null ? yes([g, eye], k.put(g), how) : null; };
  }, first);
};
const SIGN_CODES = list("Ar Ta Ge Cn Le Vi Li Sc Sg Cp Aq Pi");
const LORDS7 = ["Ar Sc", "Ta Li", "Ge Vi", "Cn", "Le", "Sg Pi", "Cp Aq"];
sights("39", "Su", 2, LORDS7, `
character home self: + A giver with many servants, a soft and clean body, and love of home.
character health: ~ Steady in battle and strong, with red in the eyes, hands and feet. || conduct- Cruel.
wealth travel work: - Poor in comfort, courage and money, a servant, living away from home, unclean, and always dependent on others.
wealth work family: + A giver, kind, with much money, a ruler's minister, and the chief of the family.
wealth marriage: - Poor, with few friends, and fond of low company. || illness- Disease of the skin.
mind wealth: - Without drive, unclean, poor, sorrowful, and dull of mind.
marriage work: + Loved by fair partners, with a full married life, and a living from water.
fame wealth work: ~ Steady in battle, mighty, with money and wide fame won by own daring, yet thin.
learning self: + Skilled in music, good poetry, the arts and writing, and cheerful of face.
work wealth: ~ A ruler's chief man, with gems, ornaments and money, and timid.
self work: ~ Fine eyes and a fine body, a leading place, both friends and foes, and much worry.
wealth marriage: - Poor and lazy, and of another mind than the spouse. || illness- Sickly. || conduct- Of bad conduct.
rivals wealth travel: - Pressed hard by friends and foes, poor even after going abroad, and always uneasy.
rivals wealth: - Fear of enemies, quarrels, great want, loss in battle, shame, and laziness.
family gains: + A rise by a ruler's favour, and friends and children who do well.
mind marriage: ~ Keeps counsel secret, is very independent, and is proud before spouse and children.
travel health work: ~ Lives abroad, is restless and playful, and serves as a ruler's envoy. || illness- Marked by poison, fire or a weapon.
character family: - Cunning, with many servants, an absent mind, and constant unrest because of own people.
wealth work: ~ Much money from trade and from things of water; a ruler or a minister, and fierce.
family health: - The mind is lost in the care of relatives. || illness- Trouble from swelling or an ulcer at the seat.
learning fame: + Shines with learning, fame and honour, has wishes met by a ruler's kindness, and is free of enemies.
fame family wealth: + Chief of the family, of spotless fame, with great things gained from a ruler.
marriage wealth: ~ Clothes and money through the spouse, and a heart grieved by the work of others.
health character: - Slanders, blocks the work of others, and is restless and troubled. || illness- Phlegm and wind.
wealth fame: ~ Clever and deep, honoured by a ruler, able to gain money, and famous.
character work: ~ Fond of many partners, cunning, bold, heroic, and a chief. || conduct- Cruel.
learning work: ~ Cunning, close to rulers, strong, a friend of the learned, and given to writing.
fortune family: + Builds temples, gardens, tanks and wells, and is dear to own people.
fame family: - Overcome by anger and ill fame, joyless, and left by own people. || illness- Disease of the skin. || conduct- Without truth or pity.
character rivals: - Spoils work, and heats people with anger. || conduct- Deceitful.
self children family: + Happy in love, looks and children, skilled in graceful speech, and an ornament of the family.
fame work: ~ Special fame won in battle, good speech, steadiness, and a fierce nature.
learning: + Knows the working of metals, poetry, the arts, stories and mantras, speaks well, and is esteemed by good people.
work wealth learning: + A ruler's minister or a ruler, versed in the arts, with money and grain, and learned.
wealth marriage: + Happiness from scents, garlands, clothes, a fair partner, and many ornaments.
character: - Lives on the food of others, keeps low company, and is fond of cattle.
wealth mind: - Money and comfort lost through love affairs, cunning, and a restless mind.
wealth rivals health: - Money lost in the quarrels of others, and much worry. || illness- Illness, enemies, and great weakness of body.
character: ~ Timid by nature yet brave, wins the hearts of others, and is left by good people.
work fame mind: + Does good work, is wise, shelters many people, is widely famous, and has a noble mind.
wealth marriage: + Wealth from shells, coral and pure gems, and money through fair partners.
rivals work fame: + Breaks the side of enemies by great power, and has a ruler's love, high standing, and a cheerful face.`);
sights("40", "Mo", 1, SIGN_CODES, `
character work: ~ Fierce by nature yet gentle to those who bow, steady, honoured by rulers, and timid in battle.
health: illness- At times fear from poison, fire, wind and weapons, painful passing of water, and pain in teeth and eyes.
fame learning: + Spotless fame, every kind of learning, money and virtues, and the esteem of good people.
work wealth: + A ruler's chief man or head of an army, with great wealth through the standing of the family.
marriage wealth children: + Enjoys spouse, ornaments, money and children, and sees merit in others.
wealth children: - Poor, untruthful, and troubled in children. || illness- Sickly.
work wealth: + Keen on farming, knows right method and mantras, has vehicles and grain, and is clever at own work.
character marriage: ~ Full of desire and winning to the heart, with good friends, clean, and cheerful.
mind character: + Wise, versed in method, kind, glad, set on the good of all beings, and of pleasing virtues.
marriage children fame: + Joy from spouse and children, good fame, steady religious work, and devotion to the parents.
wealth home: + Ornaments, clothes, a house, seats and beds, scents, garlands, cattle and constant comfort.
mother father: death-[mother father] In the first half of the sign, danger to the mother's life; in the second half, to the father's.
character wealth: ~ Wise and good-natured, poor and often pressed by trouble, yet one who gives joy to all.
mind wealth: + Generous, clever, brave, wise and well informed, with money and vehicles.
character wealth work: + Steady, of good conduct and strength, with money gained from a ruler.
learning wealth fame: + Learned and discerning, rich, famous, modest, and of great merit.
wealth marriage home: + Joy from clothes, flowers, a fine partner, good vehicles and ornaments.
wealth marriage: loss- Parted from money, spouse, vehicles and children, and blamed by people.
work: ~ Useless trouble, service under a ruler, and the charge of a fort.
mother character: ~ Skilled and brave, at odds with the mother, and thin.
wealth children work: + Growth in spouse, money and children, good policy and comfort; head of an army or a minister.
work character: + Office from a ruler, virtue, sound policy, happiness and courage.
wealth marriage: + Happiness from gems, gold, jewelled ornaments and a fair partner.
mother wealth travel: - Untruthful, at odds with the mother, always roaming, and poor. || conduct- Given to wrong acts.
work children: + Many virtues, a ruler's love and a ruler's post; children come late.
work wealth children: + A ruler's minister, happy in money, vehicles, children and spouse.
wealth marriage children: + Full happiness from money, spouse, vehicles and children.
learning work: + Of wide learning and good conduct, and a ruler's chief man.
marriage learning: + Wealth through the spouse, virtue, an eye for virtue in others, wisdom, and knowledge of method.
marriage work: - Without a spouse, skilled in farm work, in charge of a fort, and of small means.
work marriage: ~ In charge of a ruler's treasury, of good conduct, devoted to teachers, and without a spouse.
character rivals work: ~ Very brave, angry, in a ruler's service, and wins in battle. || conduct- Set on doing harm.
learning rivals: + Learned in the stars, poetry and song, wise, a winner in battle, and very modest.
family work fame: + Many relatives, a ruler's love, good conduct, and bright fame.
marriage wealth: ~ The mind is on pleasure, the spouse gives support, and money comes from a ruler.
wealth mother: ~ Very poor and of weak mind, with money through the help of a partner. || death-[mother] Without a mother.
travel wealth: loss- Always roaming, without comfort, money, spouse or children, and made to suffer by friends and foes.
mind wealth: - Wit bent on the money of others, deceit, and suffering from the things desired.
learning wealth: + Versed in the arts, with money and grain, eloquence, learning and wealth.
work wealth: + A fine judge of clothes and ornaments, and of buying and selling.
wealth work: + Wise, gains money by many undertakings, has the kindness of rulers, is glad, and is full of body.
wealth: ~ Has money, grain, good clothes and vehicles, but not the enjoyment of them.
wealth work: ~ Rich, hard for people to bear, works very hard, lives with an army, and has no good trade.
fame wealth: + Great fame won in battle, depth and dignity, and money by a ruler's kindness.
learning character: ~ Skilled in graceful speech, warlike, very fond of song and dance, and clever at crooked work.
work wealth self: + In step with people, handsome, a doer of good work, with money and ornaments.
fame wealth marriage: ~ Cheerful, of wide fame, versed in tricks, rich in money and vehicles; the spouse wastes wealth.
wealth children: - Loss of place, want, small means, and poor children. || illness- Weakness and a wasting disease.
fame gains: + Great power, high fame, wealth, good vehicles, victory in battle, and a ruler's favour.
work wealth: + Command of an army, great power, a seat of fortune, and ornaments.
learning work: + Graceful speech, many servants, and skill in the science of the stars and in crafts.
work wealth: + High rank, money, good conduct, and a fine body.
children wealth: + Children, money and virtue, and comfort that does not break.
learning character: ~ Spirited, always at study, fair of speech, and fierce.
wealth mind travel: - Poor, unclean, fond of wandering, weak of wit, and sorrowful.
wealth children: + Very fierce, with money and vehicles, wise, happy in spouse and children, and full of wealth.
home wealth marriage: - Without wit or money, leaves home, and is left by the spouse.
family character: + Child of a ruling house, truthful, sees merit, and has spouse and children.
wealth self children: + Fine eyes, money and vehicles, children, ornaments, clothes and comfort.
character wealth: - Very angry, of little money, untruthful, unclean, and ruled by bad habits.
work character: ~ A farmer, crafty, in a ruler's service, and devoted to duty.
wealth home mother father: - Parted from money, home, mother and father, maker of strange things, clouded of mind, and very cunning.
character wealth: + Fond of comfort and good food, very clean, sweet of speech, and honours music and good policy.
home wealth: + Land, towns and villages, comforts and enjoyments, good conduct, and the first place among people.
children marriage home: loss- Without the joy of friends, children, spouse or home, poor, and lowered in people's esteem.
wealth character: ~ Gains donkeys, camels, mules and the like, keeps poor company, and acts against duty.
work wealth: + Strong desire, great comfort, command of an army, growing wealth, and success in good work.
character rivals: - Overcome by others, a friend of bad people, and without comfort. || conduct- Much given to wrong acts.
marriage children wealth: + Joy from a fine spouse and children, honour, money, and a ruler's favour.
self children wealth: + A noble and tender body, and joy from a good spouse, children and money.
learning character: + Fond of song and learning, of good conduct, and given to play and pleasure.
marriage children: loss- Without spouse or children, full of desire, in low company, and without courage.`);
sights("41", "Ma", 1, LORDS7, `
mind wealth family: + Wise, a good speaker, devoted to mother and father, rich, and very generous.
character: ~ Very brave, and strikes down thieves. || conduct- Without pity, and after another's spouse.
character: - Clever, and spends on show. || conduct- Carries off the goods of others.
family wealth: ~ First in the family, rich, angry, lives in the style of a ruler, and is a friend of thieves.
travel marriage: ~ Eager for food, often worried about journeys for the sake of the spouse, and fond of good deeds.
family mother: - Left by friends, thin, at odds with the family, and envious. || loss- Grief at parting from the mother.
home marriage: - Without the spouse's heart, fond of life among forests and hills, and fierce in anger.
mother character: ~ At odds with the mother, afraid of battle, and the head of a large household.
learning wealth: ~ Turned to books, fond of quarrel, very talkative, of small income, and pleasing in good work.
family learning fortune: + Devoted to loved relatives, very fortunate, and skilled in song and dance.
fame work: + Of good name, a ruler's minister or head of an army, and full of comfort.
fame home learning: + Famous, modest, rich, with good friends and a pure mind, a student, and the head of a town or village.
learning wealth: + Learning, money, power and spirit, and a love of forests, forts and hills.
work marriage: + Set by a ruler to guard, fond of the spouse, spirited and content.
learning work: ~ Very talkative, strong in numbers, fond of poetry, of sweet but untrue speech, and an envoy.
travel health: - Sent to other lands by trouble and bad habits.
wealth marriage: + Happy in clothes, food and drink, fond of the spouse, and full of wealth.
character: ~ Very brave, unclean and lazy, and fond of forts, hills and forests.
work health: ~ Very steady, a judge who gives punishment, and mighty. || illness- Disorder of bile.
health wealth: - Grief for lost things, poor dress, and loss of good conduct. || illness- Overcome by illness.
family character: - Without friends, with a small family, and troubled by bad habits. || conduct- Of wrong ways and a bad mind.
work fame: + A ruler's minister, of weighty virtues, honoured, a giver, and famous among people.
wealth: - Money wasted by bad habits, and trouble without end.
wealth self: + Money from grain and from water, good looks, and money from a ruler.
rivals family: ~ Helps those who are dear, harms enemies, and roams in forests and hills.
mother work: ~ Well built, hard by nature, modest before the mother, able at own work, and sharp of mind.
learning work: ~ Versed in poetry, crafts and the arts, greedy and restless, and successful in own ends.
mind work: + Of fine mind, a ruler's friend, head of an army, esteemed by many, and strong in learning.
self wealth: + Proud, very fair of body, with many pleasures, and prosperous.
home wealth mind: - Lives in another's house, worries much, looks old early, and has no money.
home fame: ~ Lives among forests, hills and forts, is fortunate, and is honoured by people. || conduct- Cruel.
mind rivals: ~ Learned, versed in method and wise, yet hard for a ruler to bear, quarrelsome, and turned away by all.
learning mind: + Wise, skilled in crafts, good-natured, able in every science, and modest.
marriage rivals: - Much worry over the spouse, quarrels with a host of enemies, and loss of place.
character wealth: + Of generous mind, fond of pleasure, decked with many ornaments, and fortunate.
travel self: - Without glow of body, always moving from place to place, sorrowful, and busy with another's work.
marriage children character: + Happy in spouse, children and money, dark, very sharp, and brave.
mother home: ~ Fine ornaments and a generous heart, but no comfort from the mother, loss of place, and unsteady friendships.
travel character: ~ Sweet of speech, roams for money, spirited, crafty, and without fear.
longevity family self: + A long life, a ruler's kindness, virtue, love for relatives, and good looks.
wealth marriage: ~ Happy in pleasures and good fortune, fond of the spouse, and very fond of quarrel.
wealth learning rivals: ~ Money from a ruler, wide learning, great wit, trouble, love of battle, and strife with women.`);
sights("42", "Me", 1, LORDS7, `
family work: + Fond of relatives, truthful and graceful, and held in honour by a ruler.
learning marriage: ~ Very fond of song and dance, loves the spouse, has vehicles and servants, and is crooked.
work wealth learning: ~ Dear to a ruler, very rich, brave, skilled in the arts, ready to quarrel, and often hungry.
marriage children learning: + Happy, clever, fair of speech, cheerful, and full of joy in spouse and children.
marriage family mind: + Joy in love, weighty virtues, love for friends, a fine mind, and modesty.
character family: - Very daring, fierce, and fond of quarrel in the family. || conduct- Of bad ways.
wealth health: ~ Always helping others, calm, and steady of heart. || illness- Worn by want, sorrow and illness.
work wealth fame: + Busy in many ways, with money and grain, firm in vows, a ruler's chief man, and famous.
work family health: - Shamed by a ruler, and left by friends and pleasures. || illness- Overcome by illness.
home mind work: + Rules a fine land, village or town; wise, virtuous, a judge of virtue, and good-natured.
self marriage fortune: + Graceful in dress and ornament, winning to the heart, joyful in love, very clever, and fortunate.
marriage children wealth: loss- Grief from spouse, friends, children and vehicles, no comfort or money, and overcome by low people.
work character: ~ Truthful, graceful and playful, raised in honour by a ruler, and restless.
learning work: ~ Very talkative, with speech like nectar, fond of quarrel, and close to a ruler.
self work learning: ~ Pleasing of body, crooked, skilled in the arts, very able in a ruler's work, and dear to people.
wealth work: + Shines with much money and ability, and holds office and honour from a ruler.
work rivals: ~ A ruler's envoy, a victor over enemies, bold in making peace, and given to pleasure.
work wealth: + Success in what is begun, modesty, and wealth in fine clothes, ornaments and friends.
marriage wealth health: - Great trouble on account of the spouse, a body thin from loss of wealth, and many setbacks.
work learning: + Skilled in the care of clothes, in collecting gems, in building houses, and in making garlands.
learning character: ~ Of little study, set on money, brave, sweet of speech, and skilled in tricks.
mind work: + Wise, versed in method, strong in fortune, graceful of speech, and honoured by rulers.
self learning: + Sweet of speech, fair of body, and skilled in song and instruments.
character family: - Without virtue, parted from own people, and ungrateful. || conduct- Given to lies and false show.
character: - Restless and envious, and fierce. || conduct- Without pity, and set on doing harm.
self learning mind: + Handsome, of fine mind, modest, very fond of song and dance, and of good conduct.
mind character: - Without desire or spirit, marked by wounds, weak of mind, strange, and very sorrowful.
self family wealth: + Tender and fair, the best of the family, with fine eyes, ability, good vehicles and money.
self work wealth: + Handsome, sweet of speech, in a ruler's service, with vehicles and money.
self health: - A large body, a heavy smell of sweat, plain looks, fierceness, and no comfort.
health mind: ~ Free of a restless mind, and come to peace. || illness- Colic, stone, and disease of the urine.
learning family: + Skilled in writing, very able, esteemed by good people and friends, and happy.
work wealth: - Without grain or money, and writes for thieves and forest folk.
learning family work: + Of special knowledge, the jewel of the family, keeper or writer of a ruler's treasury, and the support of many.
work wealth: ~ Writes for a minister's household, is tender, and has money. || conduct- Given to theft.
character travel: - Eats much, is unclean, lives among forests and hills, and is not fit for work. || conduct- Of bad ways.
work family: + Power gained by what is begun, skill in wrestling, and a family to keep.
work wealth: ~ Lives by water, is rich and timid, and trades in flowers and roots.
character wealth: ~ Shy, lazy and slow by nature, gentle, happy, restless in speech, and rich.
home wealth mind: + Grain, vehicles and money, happiness, rule of villages and towns, and a great mind.
children character: ~ Many children, plain looks, wisdom, low company, and strong desire.
wealth character: - Without comfort, poor, and with low company. || conduct- Given to wrong acts.`);
sights("43", "Ju", 1, LORDS7, `
character fame fortune: + Afraid of untruth, a doer of many good deeds, famous, fortunate and modest.
fame marriage character: + Famous, modest, loved by the spouse, esteemed by good people, devoted to duty, and calm.
character work: ~ Cunning, breaks the pride of others, lives under a ruler, and supports many. || conduct- Cruel.
character: - Without good conduct, truth or kind speech, quick to see faults, ruled by affection, and crafty.
wealth marriage home: + Scents, garlands, beds, seats, ornaments, a spouse, clothes, and the comfort of a house.
children character family: - Greedy, fierce, daring, with much to do, harsh, and without joy from friends or children.
work health: ~ Victory in battle, many vehicles and servants, and a minister's post. || illness- Wounded in body, and sickly.
character fortune: + Always truthful and modest, set on helping others, of good mind, and fortunate.
fortune children work: + Fortune, joy in children, sweet speech, honour from a ruler, and good conduct.
learning wealth fortune: + Devoted to good mantras and learning, fortunate, versed in the arts, with money from a ruler.
wealth character: + Rich, decked with fine ornaments, of good conduct, and full of splendour.
children marriage home: + Happy in good children and spouse, wise, clever, and at the head of festivals in town and village.
children marriage wealth: + Joy from good children, spouse, money and friends, and the highest standing.
character fame: + Virtuous, a helper of villages and towns, and bright with great honour.
work wealth: ~ Victory in battle, money and strength, and a body marked by wounds.
family wealth learning: + Joy from friends, spouse, children and wealth, skill, knowledge of the stars and crafts, and sweet speech.
wealth children work: + Joy from money, spouse and children, a mind for palaces, wells and farming, and a cheerful heart.
work home: + Held in honour by a ruler, always festive, pleasing in full virtue, and lord of a town or village.
marriage children wealth: ~ First loss of the joy of spouse, children and money, and later all of these regained in a moment.
work self wealth: + Head of a ruler's treasury, good-looking, with vehicles and money, and of good conduct.
children marriage learning: + Children, spouse, clothes and fine ornaments, virtue, courage, wisdom, and a body marked by wounds.
gains work: + Every success through the help of friends, growth by good conduct, shining power, and a minister's post.
marriage wealth: + Great wealth, a full married life, and many comforts.
work character: + Honour, ornaments, virtue and good nature, head of an army, a town or a village, and very talkative.
fame wealth character: ~ Spends, is famous and very cunning, gets money from a ruler, and turns the mind to good work.
marriage wealth: ~ Cheerful, not clear of heart, with money that comes through a partner, and generous.
work fame: + Honoured by elders, of weighty standing, and skilled in doing good work.
work learning: + Skilled in building houses, first in virtues, a minister in councils, and clever in speech.
work marriage: + High rank from a ruler, love of the spouse, and an eye for merit.
wealth self: ~ Without comfort, unclean, good of speech, thin, and without festivity.
rivals family: - A ruler's hostility, bad feeling among relatives, and enemies who rise up.
fortune wealth marriage: ~ Proud of growing fortune and money, dear to the spouse, happy and modest.
character health: ~ Skilled in war, marked by wounds, harsh by nature, and ready to help others. || conduct- Set on doing harm.
work wealth marriage: + High office under a ruler, happy in spouse, money and power, and wholly set on helping others.
wealth mind: + Happy, rich, cheerful, wise, and bright with good fortune.
children work: loss- Loses rank, and is without comfort or children; defeat in battle.
self character family: + Bright and clear, fair of speech, ready to help others, and the keeper of the family.
character family: ~ Lifts the family, sharp of mind, good-natured, generous in religious work, proud, and devoted to mother and father.
wealth fame: + Gains by a ruler's favour, good fame, and many comforts.
character marriage: + Very calm, in accord with the spouse, and devoted to religious work.
learning wealth gains: + Learning, judgement, money and virtues, and wishes met by a ruler.
home wealth fame: + Desires fulfilled, pleasing virtues, houses and money, grain, fame, and modesty.`);
sights("44", "Ve", 1, LORDS7, `
work marriage: ~ The special kindness of a ruler, and hurt caused by the spouse.
fame character: ~ High standing, a restless mind, and change for the worse through desire.
wealth fame: - Without money, honour or comfort, poor and unclean.
wealth mind: - Ignoble, without money or children, and without wit or ability. || conduct- Cruel, and takes the goods of others.
marriage children work: + Joy from spouse and children, good work, modesty, and a generous heart.
wealth character family: + Hidden wealth, a calm nature, honour, generosity, and people of own family who follow.
marriage wealth: + Joy from a fine spouse, money and vehicles.
family mind: + Given to love and play, keeper of the family, clear of mind, good-natured, and fair of speech.
home marriage: - Loss of home comforts, and defeat in quarrels.
character mind: + Pleasing in virtue, fortunate, gentle, and full of spirit and firmness.
home marriage wealth: + Good vehicles, houses, a household, friends, children and money.
health wealth: - Without comfort or money, and very low. || illness- Overcome by illness. || conduct- Good ways are lost.
work learning: + Charge over a ruler's inner house, modest, virtuous, and a student of the sciences.
wealth self: + Good food, clothes and comforts, eyes dark as the blue lotus, and fine hair.
marriage wealth fortune: ~ Fortunate, warm in love, and spends money for the spouse.
mind wealth work: + Wise and skilled, with growing vehicles and money, command of an army, and joy in the household.
mind wealth: + Growing good sense, much wealth, a glad mind, and great modesty.
rivals mind: - Beaten down, restless, alone, full of sorrow, and left by everyone.
marriage rivals: - Joy spoiled by an angry spouse, and trouble from enemies.
mother fame: ~ A second wife of the father beside the mother, and much honour.
learning rivals marriage: ~ Skilled in the arts, breaks enemies, has wit and comfort, and worries over the spouse.
learning marriage children: ~ Strong in learning, virtuous, a judge of virtue, grieved through spouse and children, and left by people.
mind marriage children: + Very clever, generous, of good livelihood, modest, with wit and wealth, joy of spouse and children, and sweet speech.
wealth marriage work: - Without good conduct, comfort or money, toils in vain, is ruled by the spouse, and loses place.
marriage wealth: ~ Rivalry, money through the spouse, and wealth in camels.
mother marriage wealth: ~ A second wife of the father beside the mother, strife with the spouse, and growing wealth.
work wealth: ~ Dear to a ruler, with grain and money, and troubled by desire.
wealth character: ~ Rich, fond of gathering, greedy, and pulled about by strong desire.
work wealth marriage: + A ruler's minister, with money, vehicles, spouse, children and servants, and known for good work.
work wealth: + Like a ruler, with every prosperity, or given the charge of punishment.
fortune travel wealth: + Fierce, wise, fortunate, spirited, very rich, and a traveller in many lands.
fame wealth character: + Bright with a ruler's honour, famous, modest, with many enjoyments, steady and strong.
rivals marriage wealth: + Hard for foes to bear, rich, cheerful, loved by the spouse, of merit, with good vehicles.
wealth home: + Gains of vehicles, money, clothes and ornaments, and the comfort of good food.
wealth marriage: + Horses, fine cloth, ornaments, great elephants, and joy from a partner.
work wealth: + Enjoyment, happiness, the best work, constant festivity, and good money.
character wealth: + Steady by nature, with power, great wealth and strength, and joy in love.
self wealth: + Vigorous, fair of body, of great spirit, with money and vehicles.
wealth health: - Money lost through trouble. || illness- Worn by toil and illness.
learning wealth: + Learned, versed in method, rich, content, wise, busy in many ways, and fair of speech.
learning wealth: + Scents, garlands and fine clothes, a love of song and instruments, and a clean life.
gains wealth children: + Cheerful of body, with unusual gains, and joy from money, spouse, vehicles and children.`);
sights("45", "Sa", 1, LORDS7, `
wealth work: + Rich in buffaloes, cows, goats and sheep, always at work in the fields, and devoted to good work.
character wealth: - Follows low people, is restless, and has no comfort or money. || conduct- Of bad nature and ways.
wealth work: - Very talkative, with good aims lost, work spoiled, and money gone.
character rivals: - Set on quarrels, and given to pleasure. || conduct- Given to theft.
wealth work: + Comfort and money, a ruler's minister, and chief among those a ruler supports.
travel marriage: - Fond of much travel, without glow, strange, and ruled by pleasure.
learning wealth: ~ Much given to the discussion of learning, a great speaker, calm, poor, and fed by others.
work wealth marriage: + High office by a ruler's favour, strength, and joy from spouse, ornaments and clothes.
work character: ~ Always at the work of war, very talkative, and very gracious.
marriage wealth: ~ Fond of the spouse, in low company, given to jokes and laughter, and without money.
character fame: + Set on helping others, grieved by another's sorrow, a giver, industrious, and dear to all.
wealth marriage work: + Gains of gems, the joys of love, great strength, and honour from a ruler.
character wealth: - Without comfort, in low company, angry, without duty, and harmful to others.
work wealth: + Cheerful, and raised to office and income by a ruler's favour, or given charge over women.
mind fame: + Of excellent mind, well versed in method, famous, and deep.
wealth mind work: + Rich, of fine mind, modest, fond of song, skilled in war, and versed in crafts.
work character wealth: + Under a ruler's shelter, virtuous, dear to good people, with hidden wealth and a high mind.
work marriage: ~ Skilled in making ornaments, devoted to good work and duty, and taken up with love.
wealth mother: - Without joy, spouse, money or good food. || loss-[mother] Great pain to the mother.
mother wealth: ~ Trouble to relatives and to the mother, and growth of money.
health wealth: ~ Gets wealth from a ruler. || illness- Strength fails and the body wastes.
travel character: ~ Hard of speech, a roamer, busy in many ways, clever, and fond of show.
wealth home marriage: + Land, children, a house, a spouse and money, with gems, vehicles and ornaments.
character self: - Without generosity, weight or honour, and without good looks or graceful speech.
wealth character: - Without money, grain, vehicles, a good livelihood, truth or good deeds.
wealth marriage fame: + Gems, ornaments, clothes and fair fame, full joy from spouse, friends and children, and cheerfulness.
work character: ~ Very skilled in battle, and angry. || conduct- Cruel, and without pity.
wealth marriage: loss- Without the joy of money, spouse or children, poor, and overcome by low habits.
family fame home: + Good friends and children, virtue, fame, good conduct, modesty, and rule of a town or village.
wealth marriage: ~ Happy in money, grain and vehicles, and made to suffer through the spouse.
fame wealth children: + Fame, money and many honours, and love for another's child.
mother children wealth: ~ Of good conduct, parted from the mother, known by two names, and happy in children, money and spouse.
travel wealth health: - Dress and acts that go against custom, life away from home, and great want. || illness- Trouble from wind.
wealth work: + Pleasing in virtue, very rich, with high office from a ruler, and of good conduct.
work character: + A ruler's chief man or head of an army, without worry, strong and good-natured.
travel mother work: ~ Lives abroad, is busy with many tasks, has two mothers, and is very pure.
travel health: - Fed by others, and living abroad. || illness- Toil and illness.
mother wealth character: ~ Money and a spouse, a restless nature, strife with the mother, and strong desire. || conduct- Follows wrong ways.
character fame: + Brave, daring, virtuous, above others, always cheerful, and famous.
wealth work: + Good vehicles, daring, spirit, firmness, and many kinds of work.
work health: + Virtuous, a ruler's chief man, free of illness, and fair of body.
fortune wealth: ~ Fortunate, happy, rich, full of enjoyments and a lord, yet ruled by desire and without restraint.`);

// ================================================================ 46. each of the seven in the twelve signs
(["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa"] as Graha[]).forEach((g, n) => table("46", "sign", [`
work home self: + Daring in deeds, lord of land, wise and high-minded, with great vigour. || illness- Disorder of blood and bile.
wealth home: ~ Wonderful comfort from scents, flowers, beds, fine clothes and cattle, with fear of water.
learning fame: + Clear mastery of numbers, a fine character, fame for striking speech, modest, and firm in right policy.
character father: ~ Without kindness, a knower of time, one who overturns the father's word, and among the rich.
character fame: + Steady of mind, of great courage, with wide and wonderful fame, and ready to please others.
wealth learning: + Gains wealth from rulers, is soft of speech, fond of song, and by greatness drives away enemies.
work rivals wealth: - Great fear of rulers, strife with people, quarrel, work for others, and no gems or wealth. || conduct- Given to wrong acts.
character mother father: - Miserly, quarrelsome, very angry, at odds with father and mother, and without a rise. || illness- Fear from poison, fire and weapons.
mind wealth family: + Of very great mind and much wealth, honours own people yet grows angry with them, and grows in content by good sense.
travel family wealth: - Roaming, at odds with own people, always poor, without festivity, and without the joy of power.
character health: - Deceitful, without friends, unclean, and without kindness. || illness- Trouble of the blood.
wealth fame: ~ Much wealth from buying and selling, esteem among good people, and a secret fear from own people.`, `
wealth marriage fame: ~ Steady wealth, children, good fame by wonderful prosperity, few good people near, and ruled by the spouse.
self wealth: + A steady walk, a good mind, charm, skill, many enjoyments, and comforts that come of good deeds.
self fame: + Pleasing in acts, with the mark of a fish on the hand, happy in love, and esteemed for good conduct.
learning self: + Learning, arts, strength and clean conduct, love of flowers, scents and water, and wishes won by good sense.
travel rivals: - Keen to roam hills and forests, and quarrelsome. || illness- Pain in throat and belly, and loss of the body's glow.
marriage children: + Happy in play with a partner, of spotless character, with festivals for children, and good fortune.
wealth character: + Has bulls, horses and courage, honours gods and the learned, gives freely, and stores wealth and strength.
wealth rivals: - Money lost through rulers and gambling, fond of quarrel, weak, thin of mind, and without peace. || conduct- Of bad mind.
learning wealth: + Skilled in many arts, strong, pure, straight of speech, rich, and careful in spending.
character learning: ~ Afraid of cold, knows song, is easily angered, troubled by love, and keeps the best ways of the family.
character rivals: ~ Lazy, fond of another's child, skilful, very discerning, praised, and quiets a host of enemies.
mind character: + Master of the senses, of many virtues, skilled, fond of water, clear of mind, careful in training with weapons, and slight of body.`, `
home wealth fame: + Land, honour and money from rulers, good speech, energy, and great daring; liked by the world.
home wealth children: - Little comfort from house and money, rising enemies, life in another's house, and trouble through children. || illness- Weak digestion.
learning family travel: ~ Skilled in many arts, quarrels with own people, loves to travel away from home, and has joy from children.
home rivals mind: - Lives in another's house, is very poor, without wit, harassed by enemies, and at strife in the home.
children rivals work: + Happy in children and spouse, destroys enemies, has wide effort and daring, and keeps to policy.
character wealth: + Honours good people, is given to religious rites, and has joy from land and spouse.
wealth family: - Much spending, love lost from elders, and grief through land and spouse. || illness- A defect of limb.
children work rivals: ~ Great joy from children, land and spouse, a ruler's servant, and victory. || illness- Fear of poison, fire and weapons.
work marriage travel: ~ Chariots, horses and dignity, a good spouse, and love of travel. || illness- Wounds given by enemies.
fame wealth: + Courage in battle, joy from a partner, effort through the opposition of own people, wealth, and fortune as if held in the hand.
family children: - Without modesty, at odds with own people, and grieved by badly behaved children. || illness- Sickly.
home wealth: - Bad habits, a troubled mind, leaving of the home, and money lost by wrong judgement. || conduct- Without pity.`, `
character wealth: - Of bad mind, restless, eats much, is troubled by quarrel, and falls in debt. || conduct- Without pity.
learning wealth family: + A giver, virtuous, skilled in many arts, fond of love, rich, and very happy through children and brothers.
learning home: + Skilled in making sweet speech, with two mothers, well dressed, and happy in house and food.
character travel: ~ Of poor conduct, fond of song, in favour with rulers, and a traveller to other lands, with strong desire.
family rivals: - Untruthful, of poor mind, at odds with brothers, fond of pleasure, and grieved by the rise of enemies.
learning self: + Fond of good speech, clever, skilled in writing, rising, happy, and loving a partner with fine eyes.
learning character: - Untrue in speech, a spender, skilled in crafts, drawn to bad conduct, very talkative, and with bad habits.
wealth character: - Miserly, strong in desire, toiling, without good work or comfort, with losses, lazy, and finding fault with virtue.
wealth learning family: + A giver of great wealth, head of the family, skilled in the arts, and happy in a well-matched spouse.
rivals work: - Afraid of enemies, of poor mind, cold in love, working for others, and bent by troubles.
home wealth: - Quarrels at home, want, loss of money, courage and duty, poor judgement, and pain from enemies.
work marriage: + Guards the wealth of others, serves the gods and the learned, and has a partner of fine face and eyes.`, `
character wealth rivals: + Very generous, a doer of good; enemies may grow, yet wealth and honour increase.
wealth work rivals: + Worship, devotion and wealth, money, vehicles and dignity, and enemies brought to the feet by courage.
learning: + A poet, sweet of speech, pure, good-natured, skilled, and rich in friends.
wealth learning: + Much income, strong desire, skill in many sciences and arts, sweet speech, and fine horses and elephants.
home rivals: + Lord of hills, forts and forests, strong of body, a giver, a winner of the wealth of enemies, and fair of speech.
self rivals: + Scents, flowers and good clothes, purity, a mind set on giving, beauty, and enemies who suffer long.
character learning: ~ Given to prayer, penance, offerings and festivals, to worship and gifts; clever, restless, and able to harm.
wealth home: - Loss of money, many faults, thinness, much false show, and sorrow both at home and away.
wealth character: + A giver, with great wealth, money, many vehicles, a good mind, and ornaments that last.
mind work: - Poor in judgement, works for others, is cold in love, very angry, and does not reach the aims of the heart.
wealth character: - Poor in judgement, without money, miserly, and badly fed. || illness- Sickly, with pain of teeth and belly. || conduct- Given to wrong acts.
work home: + Spreads a ruler's favour, is proud and raised up by love, gives houses and goods, and brings joy to good people.`, `
home travel: + Houses, many vehicles and rule of a town, love of travel, respect, and freedom from enemies.
marriage children wealth: + Spouse, children, festivals and dignity, love of flowers and scents, gain from farming, lasting fortune, and few enemies.
learning character: + Skilled in every science, straight, charming, sweet of speech, and fond of sweet food.
work character learning: + A mind set on spotless work, virtues, and all people won over by sweet and artful speech.
marriage wealth rivals: ~ Money, honour and comfort through a partner, trouble from own people, joy to friends, and ruin to foes.
wealth travel: + Very rich, longing for holy places, adorned by fortune, and measured in speech.
wealth travel learning: + Flowers, clothes and rare wealth, much coming and going, and a leading place among poets.
rivals wealth: - Quarrel, blame from people, bad habits, and little money. || illness- Disease from birth.
marriage children work: + Joy and festivals through spouse, children and money, a minister's post, good nature, and love of poets.
marriage wealth mind: - Love for an older partner, fear of spending, a body thin from worry, and love of poets and of lonely places.
wealth work: - Without clothes, ornaments and pleasures, lazy in good work, with fortune that comes and then goes.
work wealth: + Wealth from a ruler, mastery over enemies, income, and love of giving and of swimming.`, `
wealth family: - Poor and thin, opposed by people, with wishes lost, and no peace with own people.
marriage mind children: - Loss of joy through the spouse, a taste for slanderers, loss of judgement, and loss of joy in children.
travel wealth: - Always on the move, without purity, keen on pleasures away from home, and far from comfort.
mother wealth rivals: ~ Slight of body, with the best of wealth and splendour, and a broken ring of enemies. || loss-[mother] Without the mother.
learning family: - Skilled in writing and the arts, fond of quarrel, without good nature or policy, and grieved through children and spouse.
work family: - No ease in the work set, loss of modesty, unsteady friends, and weakness.
family work wealth: + The best in the family, like a ruler, strong in desire and the arts, a great giver, and high in honour.
wealth rivals health: - Loss of money, trouble from enemies and weakness. || illness- Fear of poison, fire and weapons, and illness. || loss- Without the joy of children.
children fame wealth: + Wishes filled by many children, wide fame, good livelihood, and wealth that contents the world.
work wealth: + Honoured like a ruler, with joy from aloe, flowers, musk and sandal.
rivals work: - Beaten by enemies, caught by bad habits, and turned away from right work; yet kept by good friends.
character work wealth: + Modest, good in trade and dealings, good-natured, of help to all, calm, skilful, and wealthy.`][n], (i) => born((k) => k.sign(g) === i % 12, (k) => k.put(g), g), n * 12 + 1));

// ================================================================ 47 and 48. two, and three, of the seven together: these and no other of the seven
const company = (sets: string) => { const all = sets.trim().split(/\s+/).map((s) => s.match(/../g) as Graha[]); return (i: number): When => born((k) => k.only(...all[i]), (k) => `only ${k.names(all[i])} stand together, in ${k.signName(k.sign(all[i][0]))}`, ...all[i]); };
table("47", "pair", `
work character: ~ Clever in stone work, machines, buying and selling, and tricks; full of desire, and proud.
character: ~ Of great vigour, strong, daring and brave, but blind in judgement, overbearing and untruthful. || conduct- Does much harm.
learning work wealth: + Kind of speech, a minister, rich through long service, skilled in the arts, and quick at study.
mother wealth health: - Crooked in power, lives by trade, loves quarrel, and is at odds with the mother. || illness- Sickly.
work wealth: + Skilled as a priest, a minister of rulers, rich through friends, prosperous, helpful and clever.
learning health: ~ Clever in song, music and weapons, with a circle of friends gained through the spouse. || illness- Weak in the power of the eyes.
work wealth children: + Skilled in metals and trade, a judge of merit, fond of duty, happy in spouse and children, and always prosperous.
self wealth character: + Fair of speech, rich, handsome, tender and modest, fond of the spouse, a great speaker, and a doer of duty.
character: + Always modest, firm in secret counsel, steady in own duty, and set on helping others.
work wealth: ~ Skilled in buying and selling cloth and the like, versed in method, fond of scents, flowers and fine clothes, with a bad habit.
character work: - Takes pleasure in many partners, lives by trade, and is without good conduct or effort. || birth- Counted as another's child.
work: ~ Skilled in wrestling, fond of pleasure, deals in many medicines, and has a mind for work in gold and iron.
work learning: + Discerning in mantras, useful arts and weapons; head of an army, a ruler, or lord of a town or village.
character rivals: - The mind runs on many partners, on gambling and on untruth; proud, and at feud with everyone.
character: - Skilled in weapons and war, but without comfort and much blamed. || conduct- Fond of theft and untruth.
learning character: + Knows music and policy, is modest, happy, very charming, steady, generous, and fond of scents.
family self learning: + Head of the family, graceful of speech, always glad, well dressed, the support of many, virtuous and discerning.
character work: ~ Restless, fond of quarrel, skilled in many arts, well dressed, and the keeper of many.
learning children wealth: + Learned by study, a debater with the learned, and happy in children, friends and money.
work wealth fame: + Brave, rich, head of a village or town, famous and skilled in the arts, with wishes met through a partner.
learning work: ~ Skilled in crafts, writing, painting and work in stone; harsh, and a maker of battles.`, company("SuMo SuMa SuMe MoMa SuJu SuVe SuSa MoMe MoJu MoVe MoSa MaMe MaJu MaVe MaSa MeJu MeVe MeSa JuVe JuSa VeSa"));
table("48", "pair", `
character work: ~ Brave, and skilled in machines and horses. || conduct- Without shame or pity.
work learning: + Of great vigour, does a ruler's work, and is skilled in news, sciences and the arts.
work travel: ~ Knows service, goes abroad, is wise and skilled, restless and very cunning.
character: - Ruled by bad habits, and without taste for good work. || conduct- Takes the goods of others.
mind work: - Reads the signs of others, is poor and slow, works always in metals, and toils in vain.
fame family: ~ Famous, skilled in counsel, daring and hard of heart, with modesty, money, spouse, children and friends.
work wealth character: + A good speaker, rich, a ruler's minister or head of an army, sound in policy, high of mind, and truthful.
fortune mind character: + Fortunate, of very fine mind, modest, well born, good-natured, clever, and of few words.
wealth family: - Poor, quarrelsome, without judgement, and parted from father and relatives.
learning health: ~ Clever in sciences and the arts, a gatherer of wealth, strong and good-natured. || illness- Trouble in the eyes.
character travel: - At odds with good people, blamed, made to suffer through a partner, talkative, and a wanderer in other lands.
family character: - Turned away by own people, poor, full of faults, and a follower of low people.
work wealth: ~ Not bold in speech, poor, under a ruler's shelter, very brave, and careful in the work of others.
work self: + Dear to a ruler, always with friends, spouse and children, handsome, confident, and spends by good policy.
rivals wealth: - Afraid of enemies, without poetry or good stories, drawn to bad conduct, and without people or money. || illness- Much troubled by itch.
wealth character: - Poor, without money or grain, shamed by own people, and in the train of low people.
self character: ~ Marked by wounds, angry, grasping, fond of the spouse, and handsome.
character marriage: - Restless, of little good nature, and unhappy at home.
mother character: - Always in quarrels, and much blamed. || death-[mother] The mother dies in the child's early years.
fame learning: + Famous, intelligent, of great vigour, with many kinds of friends, many servants, and learning.
learning wealth: ~ Strong in learning, yet of low ways, jealous by rivalry, and greedy for money.
learning work fame: + Of clear mind and many arts, famous, liked by rulers, modest, and head of a town or village.
fortune fame: + Always fortunate, with fair fame, a fine mind and a good livelihood.
work mind learning: + Clever, dear to rulers, with office in counsel and sciences, well dressed, and of great vigour.
learning work: + First among priests and scholars, devoted to merit, and keen to read and write good books.
home work learning: + A ruler in own town, skilled in poetry and music, and set on the good of others.
wealth character: ~ Rich, thin, talkative, restless, bold, and always full of energy.
travel work health: - Thin, lives in forests or away from home, serves as a messenger, jokes much, is impatient, and gives offence. || illness- Weak of sight.
children marriage work: + Happy in good children and spouse, honoured by rulers, and a follower of good people.
work family character: - Honoured by a ruler, but thin, of bad conduct, and with friendships lost. || conduct- Without pity.
travel wealth: - Life in other lands, and loss of comforts.
work fame: + The kindness of a ruler, wide fame, a cheerful face, victory over all enemies, and love of truth.
home wealth character: + A place, money and good power, steadiness and good conduct, and much talk.
character travel: - Without good nature, untruthful, very talkative, cunning, always on far journeys, and skilled in the arts.
work fame: + Though born to humble people, becomes famous, a lord of land, and of good livelihood.`, company(`SuMoMa SuMoMe SuMoJu SuMoVe SuMoSa SuMaMe SuMaJu SuMaVe SuMaSa SuMeJu SuMeVe SuMeSa SuJuVe SuJuSa SuVeSa MoMaMe MoMaJu MoMaVe MoMaSa MoMeJu MoMeVe MoMeSa MoJuVe MoJuSa MoVeSa
  MaMeJu MaMeVe MaMeSa MaJuVe MaJuSa MaVeSa MeJuVe MeJuSa MeVeSa JuVeSa`));
w("48.36", "mother", "death- The mother's life is in danger.", "Mo with hard", (k) => say(!k.with("Mo", k.softs).length, "no gentle planet is with them", "Mo")); w("48.36", "father", "death- The father's life is in danger.", "Su with hard", (k) => say(!k.with("Su", k.softs).length, "no gentle planet is with them", "Su"));
w("48.37", "fame wealth", "+ Fame, money, land and growing renown; a light to the whole family, with high standing and honour from rulers.", "Mo with soft", (k) => say(!k.with("Mo", k.hards).length, "no hard planet is with them", "Mo"));
w("48.38", "self wealth home", "- Of poor looks, worn by want and sorrow, and never at ease at home.", (k) => { const g = [...Array(12).keys()].map((s) => k.inSign(s, k.hards)).find((x) => x.length >= 3); return say(g, `${k.names(g ?? [])} stand together in ${k.signName(k.sign(g?.[0] ?? "Su"))}`, ...(g ?? [])); });

// ================================================================ 49. royal yogas. The book gives each as a throne; the plain sense is a high place among people.
const royal = (n: number, text: string, ...c: Part[]) => { b.as("yoga"); b.put(`49.${n}`, "work fame", `+ ${text}`, when(c), { name: "Raja yoga" }); };
const many = (n: number, is: (k: Kit, g: Graha) => boolean, how: string, among: Graha[] = SEVEN, most = 9) => (k: Kit): Found => { const g = among.filter((x) => is(k, x)); return say(g.length >= n && g.length <= most, `${k.names(g)} ${g.length > 1 ? "are" : "is"} ${how}: ${put(k, g)}`, ...g); };
const all7 = (h: number[], from: From = "As") => allIn(SEVEN, h, from);
/** Pure in the six parts: the sign, its half, third, ninth, twelfth and thirtieth are all its own, its exaltation or a friend's. */
const pure = (k: Kit, g: Graha) => [1, 2, 3, 9, 12, 30].every((n) => { const s = k.varga(n, g), l = LORDS[s]; return s === EXALT[g][0] || l === g || k.bond(g, l) > 0; });
royal(3, "Five planets exalted: a ruler of the whole land, known to the ends of the sea.", many(5, (k, g) => k.exalted(g), "exalted"));
royal(3, "Three planets exalted or at home: a ruler if born of rulers, and otherwise a ruler's minister.", many(3, (k, g) => k.strong(g), "exalted or at home", SEVEN, 4));
royal(4, "Four planets exalted: a ruler who throws bridges over great rivers, and whose fame covers the earth.", many(4, (k, g) => k.exalted(g), "exalted", SEVEN, 4));
const FOUR = ["Su", "Ma", "Ju", "Sa"] as Graha[], rises = (k: Kit, g: Graha[]) => g.some((x) => k.h(x) === 1);
([[4, "All four of Sun, Mars, Jupiter and Saturn exalted, one of them rising: a great ruler.", false], [3, "Three of Sun, Mars, Jupiter and Saturn exalted, one of them rising: a great ruler.", false], [2, "Two of Sun, Mars, Jupiter and Saturn exalted, one of them rising, with the Moon in Cancer: a ruler.", true], [1, "One of Sun, Mars, Jupiter and Saturn exalted and rising, with the Moon in Cancer: a ruler.", true]] as const).forEach(([n, t, moon]) =>
  royal(5, t, (k) => { const g = FOUR.filter((x) => k.exalted(x)); return say(g.length === n && rises(k, g) && (!moon || k.sign("Mo") === 3), put(k, moon ? [...g, "Mo"] : g), ...g, ...(moon ? ["Mo" as Graha] : [])); }));
(["As", "Mo"] as const).forEach((x) => royal(6, `The ${x === "As" ? "ascendant" : "Moon"} keeps its sign in the ninth part and four or more planets look at it: a ruler of wide lands.`, (k) => { const g = k.seenBy(x, SEVEN.filter((p) => p !== "Mo")); return say(k.vargottama(x) && g.length >= 4, `${x === "As" ? `${k.signName(k.sign("As"))} rises and holds the ninth part too` : `${k.put("Mo")}, in its own sign in the ninth part too`}; seen by ${k.names(g)}`, ...g, ...(x === "Mo" ? ["Mo" as Graha] : [])); }));
royal(8, "A ruler with land, horses and elephants without number.", "Me in 1; Me exalted", "Ma Sa sign Cp", "Ju Mo Ve sign Sg");
royal(9, "A ruler of great vigour.", "Su sign Le", "Ma sign Cp", "Sa sign Aq", "Mo in 1; Mo sign Pi");
royal(10, "A ruler skilled in policy, who beats down enemies.", "Ma in 1; Ma sign Ar"); royal(10, "A ruler skilled in policy, who beats down enemies.", "Ju in 1; Ju sign Cn");
royal(11, "A ruler who is an ornament of the earth.", "Ju in 1; Ju exalted", "Su sign Ar", "Sa Ve Me in 11");
royal(12, "A ruler of the earth to the edge of the sea.", "Sa in 1; Sa sign Cp", "Su sign Le; Me sign Ge; Ma sign Ar; Ve sign Li; Mo sign Cn");
royal(13, "A great ruler, a lion among the elephants of the foe.", "Me in 1; Me exalted", "Ve sign Ge", "Ma Sa sign Cp", "Mo Ju sign Pi");
royal(14, "A ruler over rulers.", "Su in 1; Su sign Le", "Mo sign Ar; Sa sign Aq; Ju sign Sg; Ma sign Cp");
royal(15, "A ruler whose fame is sung on every side.", "Ju in 1; Ju sign Ar", "Mo in 7", "Ve in 4 10");
royal(16, "A ruler whose march shakes the waters with the sound of drums.", "Ju in 1; Ju sign Cn", "Ve in 7; Sa in 4; Ma in 10");
const clean = (n: number, most: number, more: (k: Kit, g: Graha) => boolean = () => true) => many(n, (k, g) => pure(k, g) && more(k, g), "pure in all six parts", SEVEN, most);
royal(17, "A bright planet, pure in the six parts, exalted or at home: a ruler of the whole land.", clean(1, 1, (k, g) => k.strong(g) && !k.combust(g)));
royal(18, "Two planets pure in the six parts and exalted or at home: rule that reaches even beyond the seas.", clean(2, 9, (k, g) => k.strong(g)));
royal(19, "Three planets pure in the six parts, though neither exalted nor in their root signs: a ruler's minister.", clean(3, 3)); royal(19, "Four planets pure in the six parts: a ruler.", clean(4, 4)); royal(19, "Five or more planets pure in the six parts: a ruler of the whole land.", clean(5, 9));
royal(19, "Jupiter alone pure in the six parts: a ruler.", (k) => say(pure(k, "Ju"), `${k.put("Ju")}, in its own, its highest or a friend's sign in all six parts`, "Ju"));
royal(20, "A ruler whose marching host darkens the day with dust.", "Mo in 1; Mo sign Ta", "Su in 4; Ju in 7; Sa in 10");
royal(21, "A ruler who holds the earth under a single umbrella.", "Ju Mo Me Ve in 1 3 9 11", "Sa in 1; Sa sign Cp");
royal(22, "A ruler like Indra on earth.", either("Ve in 1; Ve exalted", "Me in 1; Me exalted"), "Ma sign Cp", "Ju Mo sign Sg"); royal(23, "A ruler of rulers.", "Su Mo sign Cn", "Ju in 6", "Me sign Vi", many(1, (k, g) => k.h(g) === 1 && k.able(g), "strong and rising"));
royal(24, "A ruler whose coin runs to the four seas.", "Ju exalted; Ju in angle", "Ve in 10"); royal(25, "A ruler who sets out to conquer on every side.", "Ju Su in 1; Su sign Ar", "Ma in 10", "Ve Me Mo in 9");
royal(26, "A ruler equal to the gods in strength, and hard to anger.", (k) => say(SEVEN.every((g) => !k.unable(g)), `no planet is fallen, burnt or in a foe's sign: ${put(k, SEVEN)}`, ...SEVEN), "Ve sign Ta", "Ju in 3");
royal(27, "A ruler of spotless fame, whose word other rulers obey.", "Su in 1; Su sign Ar", "Ju sign Cn", "Sa Mo sign Li"); royal(28, "A ruler of the whole land, like Indra in strength.", "Mo sign Pi; Mo seen Su Ma Me Ju Ve Sa", full);
royal(29, "A ruler before whom enemies scatter.", "Ve Ju Me in 2 from Su", "not Ve combust; not Ju combust; not Me combust", "Ve/Ju/Me unseen hard"); royal(30, "A ruler who has beaten all enemies.", "L1 able", "L1 seen Mo", full);
royal(31, "A ruler whose host raises a roof of dust.", "Ju Su Ve exalted", "Mo exalted; Mo seen Sa"); royal(32, "A ruler whose marching host dims the Sun.", "Me Ve Ju in 5; not Me combust; not Ve combust; not Ju combust", "Ma sign Cp; Ma untouch Su", "Sa in 9");
royal(33, "A ruler whose orders are worn on the heads of other rulers.", "Me in 1; Me sign Vi", "Ju in 7; Ma Su in 3; Sa in 6; Ve in 4"); royal(34, "A ruler who bears comparison with Indra.", "Ve in 1; Ve sign Pi", "Mo Ju sign Cn", "Su Ma sign Ar");
royal(36, "A ruler, if born of rulers.", "Sa in 1; Sa sign Cp", "Su Mo in 7", "Ma in 11; Ve in 8"); royal(37, "A very able ruler, if born of rulers.", "Ju Ve in 4"); royal(37, "Lord of a fair land such as Kashmir.", "Ju Mo sign Cn; Ju in angle");
royal(38, "A ruler, if born of rulers.", "Mo exalted; Mo seen Ju Ve"); royal(38, "A ruler, if born of rulers.", "Mo seen Ve Me Ju", full); royal(39, "A ruler of unusual wealth, if born of rulers.", "Me seen Ju");
const dear = (k: Kit, g: Graha) => { const l = LORDS[k.nav(g)]; return l !== g && k.bond(g, l) === 2; }, kin = (g: Graha, own: boolean) => (k: Kit): Found => say(dear(k, g) || (own && k.navOwn(g)), `${k.name(g)}'s ninth part is ${k.signName(k.nav(g))}, ${k.navOwn(g) ? "its own" : "a great friend's"}`, g);
royal(40, "A ruler, if born of rulers.", kin("Mo", false), "Mo seen Ve"); royal(40, "A ruler, if born of rulers.", kin("Mo", true), "Mo seen Ju");
royal(41, "Chief even among a band of thieves, yet of good nature and very generous.", (k) => say(k.dignity("Su") === "great-friend", `${k.put("Su")}, a great friend's sign`, "Su"), "Su seen Mo");
royal(42, "Lord of a land such as Magadha.", "Me exalted; Me with Mo"); royal(42, "A ruler in a good place.", "Mo host Me/Ju/Ve", full, "Mo in angle trine");
royal(43, "Even if born to humble people, a generous and very pure ruler.", either("L1 in angle; L1 able")); royal(43, "Even if born to humble people, a generous and very pure ruler.", (k) => { const l = k.host("Mo"); return say(k.kendra(l) && k.able(l), `${k.put(l)}, lord of the Moon's sign and strong`, l, "Mo"); });
royal(44, "A ruler in accord with the lords of the southern lands.", "Su Mo sign Ar"); royal(45, "A ruler if born of rulers, and otherwise honoured as a minister.", "Ve Ju exalted; Ve Ju in angle trine");
named("Chhatra", "49.46", "work fortune", "+ The royal umbrella, for one whose merit of old has ripened.", all7([7, 2, 12, 1]));
royal(47, "A ruler.", (k) => { const g = k.in(1, "As", k.hards); return say(g.length && k.sees("Ju", "As"), `${put(k, g)}; seen by ${k.put("Ju")}`, ...g, "Ju"); }); royal(47, "Honours the learned and the gods, and builds palaces, wells and towns.", "Ju in 1; Ju sign Cn");
royal(48, "A leader of people.", (k) => { const g = k.softs.filter((x) => k.exalted(x) && k.kendra(x) && k.sees("Su", x)); return say(g.length, `${put(k, g)}, exalted in an angle and seen by the Sun`, ...g, "Su"); }, "Ju in 5");
royal(49, "A lord of land, with fine elephants about him.", "Ju in 1; not Ju sign Cp"); royal(50, "A ruler who scatters enemies as if in play.", "Mo in 4 7 10", full); royal(51, "A ruler of fame beyond compare.", "Ju with Mo; Ju in angle; Ju seen Ve", (k) => say(SEVEN.every((g) => !k.fallen(g)), "no planet is in its fall", "Ju"));
royal(52, "A ruler who ends enemies as a lion ends elephants.", "Me Ve Ju in 2", "Sa Mo Ma in 7");
const degree = (g: Graha, s: number, n: number) => (k: Kit): Found => say(k.sign(g) === s && Math.ceil(k.deg(g)) === n, `${k.name(g)} is in the ${th(n)} degree of ${k.signName(s)}`, g);
royal(53, "A ruler.", degree("Mo", 10, 8), "Mo in trine"); royal(53, "A ruler.", degree("Ma", 0, 7)); royal(53, "A ruler.", degree("Me", 2, 21)); royal(54, "A ruler.", degree("Mo", 10, 15)); royal(54, "A ruler.", degree("Mo", 3, 10)); royal(54, "A ruler.", degree("Ju", 8, 3)); royal(54, "A ruler.", degree("Mo", 4, 3));
royal(55, "A ruler of the whole land.", (k) => say([7, 0, 2].includes(k.star("Mo")) && k.vargottama("Mo"), `the Moon is in ${STARS[k.star("Mo")]}, in the same sign in the ninth part too`, "Mo"), full);
named("Tripushkara", "49.55", "work gains", "+ Becomes a ruler; what is gained or lost under this yoga comes three times over.", (k) => { const { tithi: t, weekday: d } = k.more; return say(t !== undefined && d !== undefined && [2, 7, 12].includes(((t - 1) % 15) + 1) && [2, 4, 6].includes(d) && [2, 6, 11, 15, 20, 24].includes(k.star("Mo")), `born on ${DAYS[d ?? 0]}, on a 2nd, 7th or 12th tithi, with the Moon in ${STARS[k.star("Mo")]}, a star whose quarters are unevenly shared by two signs`, "Mo"); });
royal(57, "A ruler if born of rulers, and otherwise a chief, rich and prosperous.", (k) => say([16, 0].includes(k.star("Ma")), `Mars is in ${STARS[k.star("Ma")]}`, "Ma")); royal(57, "A ruler if born of rulers, and otherwise a chief, rich and prosperous.", "Ma exalted | Ma vargottama");
royal(58, "A ruler, if born of rulers.", "Ve in 9; Mo in 10", "Su Ma Me Ju Sa in 11"); royal(59, "Elephants, horses, chariots and wealth, and honour from rulers.", allIn(["Su", "Ma", "Me", "Ju", "Ve", "Sa"], [3, 6, 10, 11], "Mo")); royal(59, "Elephants, horses, chariots and wealth, and honour from rulers.", allIn(["Su", "Ju", "Mo"], [3, 5, 9], "Ma"));
royal(60, "A ruler under a single umbrella.", "Ve Me in 4", "Su in 3", "Mo Ma Ju Sa in 5", (k) => say(SEVEN.every((g) => !k.inFoeSign(g)), "no planet is in a foe's sign", "Ve")); // A full sight cannot reach two signs side by side, so the part sights (3, 4, 8, 10) count here.
royal(61, "Always a ruler.", "Su sign Le; Mo sign Cn", (k) => say((["Su", "Mo"] as Graha[]).every((g) => [3, 4, 5, 7, 8, 9, 10].includes(k.h(g, "Ju"))), `Jupiter looks at both, in full or in part: ${k.put("Ju")}`, "Ju")); royal(62, "A ruler.", "Me sign Cn; Ju sign Sg", "Me Ju seen Su Ma");
royal(63, "A ruler with plenty of elephants and horses.", "Mo sign Pi; Ju sign Cn; Ve sign Aq"); royal(64, "A ruler.", "Sa sign Aq; Sa seen Ve", "Su in 1", "Mo sign Cn");
royal(65, "A planet in its fall, but the lord of that sign and the planet exalted there both in angles: a ruler.", (k) => { const g = SEVEN.find((x) => { const up = SEVEN.find((y) => EXALT[y][0] === k.sign(x)); return k.fallen(x) && !!up && k.kendra(k.host(x)) && k.kendra(up); }), up = g && SEVEN.find((y) => EXALT[y][0] === k.sign(g)); return say(g, g ? `${k.put(g)}, in its fall; ${put(k, [...new Set([k.host(g), up!])])}, in angles` : "", ...(g ? [g, k.host(g), up!] : [])); });
royal(66, "A ruler.", (k) => say([2, 26, 14, 7, 0].includes(k.star("Ve")), `Venus is in ${STARS[k.star("Ve")]}`, "Ve"));
const crown = (k: Kit): Graha[] => { const g = SEVEN.filter((x) => [1, 10].includes(k.h(x))); return g.length ? g : [k.strongest(SEVEN)]; };
b.as("period"); SEVEN.forEach((g) => b.put("49.67", "work fame", "+ If the chart holds a royal yoga, its rank comes in the period of this planet.", (k) => (crown(k).includes(g) ? yes([g], `${k.put(g)}${[1, 10].includes(k.h(g)) ? "" : ", the strongest planet, as none is in the 1st or the 10th"}`) : null), { lords: [g] }));

// ================================================================ 50. what breaks a royal yoga
const broke = (n: number, text: string, ...c: Part[]) => { b.as("yoga"); b.put(`50.${n}`, "work wealth", text, when(c), { name: "Raja bhanga" }); };
const BREAK = "- Any royal yoga in the chart is undone.";
broke(1, BREAK, (k) => say(SEVEN.every((g) => k.inFoeSign(g)), `all seven are in foes' signs: ${put(k, SEVEN)}`, ...SEVEN)); broke(1, BREAK, many(4, (k, g) => k.fallen(g), "in their fall")); broke(2, BREAK, (k) => say(!k.seenBy("As").length && !k.seenBy("Mo").length, "no planet looks at the ascendant or at the Moon", "Mo"));
broke(3, "loss- Comes to power, falls from it, and then lives in sorrow.", "Su navown", waning, "Mo seen hard; Mo unseen soft"); broke(4, "- Even with a royal yoga, the person is very poor.", (k) => say(k.more.yoga === 16, "the yoga of Sun and Moon at birth is Vyatipata", "Su", "Mo")); broke(5, BREAK, "Su fallen", (k) => say(Math.abs(k.deg("Su") - EXALT.Su[1]) <= 1, "it is within a degree of its lowest point", "Su"));
broke(6, "- Even with a royal yoga, the person is very poor.", "Ju in 1; Ju sign Cp", (k) => say(Math.abs(k.deg("Ju") - EXALT.Ju[1]) <= 1, "Jupiter is within a degree of its lowest point", "Ju")); broke(7, BREAK, "As sign Aq", "Ju combust", many(3, (k, g) => k.fallen(g), "in their fall")); broke(7, BREAK, many(1, (k, g) => k.h(g) === 1 && k.fallen(g), "rising in its fall"), hards(10));
broke(8, "loss- A fall from great office.", "Ve fallen", (k) => say(Math.abs(k.deg("Ve") - EXALT.Ve[1]) <= 1, "Venus is within a degree of its lowest point", "Ve")); const dim = (k: Kit) => k.softs.every((g) => !k.kendra(g) || k.combust(g));
broke(9, BREAK, "Ra in 1", (k) => say(k.sees("Mo", "As"), "the Moon looks at it", "Mo"), "Su Sa Ma in 3 6 11", (k) => say(dim(k), "no gentle planet shines in an angle", ...k.softs)); broke(10, BREAK, (k) => say(k.softs.every((g) => !k.kendra(g) && (k.combust(g) || k.fallen(g))), `no gentle planet is in an angle, and each is burnt or in its fall: ${put(k, k.softs)}`, ...k.softs)); broke(10, BREAK, many(4, (k, g) => k.inFoeSign(g), "in foes' signs", SEVEN, 6));
broke(11, BREAK, (k) => { const g = k.hards.filter((x) => SEVEN.includes(x)); return say(g.length > 1 && g.every((x) => k.kendra(x) && (k.fallen(x) || k.inFoeSign(x)) && !k.seenBy(x, k.softs).length), `every hard planet is in an angle, in its fall or a foe's sign, and no gentle planet looks at it: ${put(k, g)}`, ...g); }); broke(11, BREAK, (k) => say(k.softs.length > 1 && k.softs.every((g) => k.fallen(g) || [6, 12].includes(k.h(g))), `every gentle planet is in its fall or in the 6th or 12th: ${put(k, k.softs)}`, ...k.softs));

// ================================================================ 51. the five great persons
const great = (g: Graha, name: string, at: string, topics: string, text: string) => named(name, `51.${at}`, topics, text, `${g} high; ${g} in angle`, (k) => say(!k.joined(g, "Su") && !k.joined(g, "Mo"), "neither the Sun nor the Moon is with it", g));
great("Ma", "Ruchaka", "3", "self character fame", "+ Clear of face, strong, gains by daring, with fine brows, dark hair, even hands and feet, wide fame, and honour for teachers; breaks the strength of enemies. || conduct- Cruel.");
great("Ma", "Ruchaka", "4", "self learning", "+ Marks such as a bow, a wheel, a lute or a thunderbolt on hands and feet, straight fingers, a long face, and skill in mantras."); great("Ma", "Ruchaka", "5", "work", "+ Lord of hill lands. || death~ Lives to about 75, and dies in a holy place, with the mark of a weapon or of fire.");
great("Me", "Bhadra", "6", "self mind", "+ Lion-faced, with the walk of an elephant, a full chest, long round arms, soft hair, hands and feet like a lotus, wisdom and great goodness."); great("Me", "Bhadra", "7", "self work", "+ Marks such as a conch, a sword, a lotus, an arrow or a plough on hands and feet, a body scented like saffron, and a fine voice.");
great("Me", "Bhadra", "8", "learning character", "+ Handsome, very intelligent, sure in the sciences, honoured, private, devoted to duty, with a fine brow, steadiness, and dark curled hair."); great("Me", "Bhadra", "9", "wealth character", "+ Free in every work, quick to anger with own people, with wealth that others who ask come to enjoy.");
great("Me", "Bhadra", "10", "work children longevity", "+ Lord of a middle land, happy in spouse and children. || death+ Lives to about 80."); great("Ju", "Hamsa", "11", "self", "+ A red mouth, a high nose, fine feet, calm senses, a fair skin, full cheeks, a voice like a swan's, honey-coloured eyes and a round head.");
great("Ju", "Hamsa", "12", "self longevity", "~ Fond of places with water, and very full of desire. || death+ Lives to about 96."); great("Ju", "Hamsa", "13", "work", "+ Enjoys rule over fair river lands. || death~ Dies in a forest."); great("Ve", "Malavya", "14", "self longevity", "+ Fine lips, an even body, a slender waist, a face like the Moon, bright eyes, even white teeth, and arms to the knees. || death+ Lives to about 70.");
great("Ve", "Malavya", "15", "work self", "+ A long oval face, and rule over western lands such as Lata, Malava and Sindh."); great("Sa", "Shasha", "16", "self character", "~ Small teeth, a quick walk, anger and great courage, fond of forests, hills, forts and rivers, good to guests, and famous. || conduct- Deceitful.");
great("Sa", "Shasha", "17", "work mother character", "~ Leads many troops, knows metals, is restless, devoted to the mother and slender of waist, and sees the weak points of others. || conduct- Takes the wealth of others."); great("Sa", "Shasha", "18", "work longevity", "+ Marks such as a bed, a conch, an arrow, a drum or a garland on hands and feet, and rule. || death+ Lives to about 70.");
b.as("period"); (["Ma", "Me", "Ju", "Ve", "Sa"] as Graha[]).forEach((g) => b.put("51.19", "gains", "+ The great-person yoga gives no throne when the Sun or the Moon is with the planet, but its period brings good results.", when([(k) => say(k.kendra(g) && k.exalted(g) && (k.joined(g, "Su") || k.joined(g, "Mo")), `${k.put(g)}, exalted in an angle, with the Sun or the Moon`, g)]), { lords: [g] }));

// ================================================================ 52. planets that act for one another (karaka)
const helpers = (k: Kit) => SEVEN.filter((g) => k.strong(g) && k.kendra(g) && SEVEN.some((x) => x !== g && k.strong(x) && k.kendra(x) && [1, 4, 7, 10].includes(k.h(x, g))));
named("Karaka", "52.1", "work gains", "+ Planets at home or exalted in angles from one another help each other; the one in the 10th helps most.", (k) => { const g = helpers(k); return say(g.length, put(k, g), ...g); }); named("Karaka", "52.3", "gains", "+ A gentle planet rises and another planet stands in the 4th or 10th: it works for the good of the first.", softs(1), (k) => { const g = SEVEN.filter((x) => [4, 10].includes(k.h(x)) && k.able(x)); return say(g.length, put(k, g), ...g); });
w("52.4", "wealth home", "+ Fortune makes her home in this person's house.", "Me/Ju/Ve in 2 from Su", "As vargottama", (k) => say([1, 4, 7, 10].every((h) => k.in(h, "As", k.softs).length), "a gentle planet stands in every angle", ...k.softs));
w("52.5", "fortune", "+ Great fortune in the middle of life.", "Ju in angle; L1 in angle", (k) => say(k.kendra(k.host("Mo")), `${k.put(k.host("Mo"))}, lord of the Moon's sign`, k.host("Mo")));
w("52.6", "work", "+ Even if born to humble people, rises to be a minister; if born of rulers, rules.", (k) => { const g = helpers(k); return say(g.length >= 2, `${put(k, g)}, each acting for the other`, ...g); });

// ================================================================ 53. the shapes of the whole sky (Nabhasa), read from the seven planets alone
const SEATS = (k: Kit) => new Set(SEVEN.map((g) => k.h(g)));
const fills = (h: number[]) => (k: Kit) => { const s = SEATS(k); return s.size === h.length && h.every((x) => s.has(x)); }, run = (from: number, n: number) => Array.from({ length: n }, (_, i) => mod(from - 1 + i, 12) + 1);
const kinds = (k: Kit) => [SEVEN.filter((g) => k.soft(g)), SEVEN.filter((g) => k.hard(g))], sits = (k: Kit, g: Graha[], h: number[]) => g.length > 0 && g.every((x) => h.includes(k.h(x))) && h.every((x) => g.some((y) => k.h(y) === x));
type Figure = [name: string, is: (k: Kit) => boolean, how: string];
const SHAPES: Record<string, Figure> = {
  rajju: ["Rajju", (k) => SEVEN.every((g) => k.sign(g) % 3 === 0), "every planet is in a movable sign"], musala: ["Musala", (k) => SEVEN.every((g) => k.sign(g) % 3 === 1), "every planet is in a fixed sign"], nala: ["Nala", (k) => SEVEN.every((g) => k.sign(g) % 3 === 2), "every planet is in a dual sign"],
  mala: ["Mala", (k) => [1, 4, 7, 10].filter((h) => k.in(h, "As", kinds(k)[0]).length).length === 3 && !kinds(k)[1].some((g) => k.kendra(g)), "gentle planets hold three angles and no hard one holds any"], sarpa: ["Sarpa", (k) => [1, 4, 7, 10].filter((h) => k.in(h, "As", kinds(k)[1]).length).length === 3 && !kinds(k)[0].some((g) => k.kendra(g)), "hard planets hold three angles and no gentle one holds any"],
  gada: ["Gada", (k) => [1, 4, 7, 10].some((h) => fills([h, mod(h + 2, 12) + 1])(k)), "every planet is in two angles that stand next to each other"], shakata: ["Shakata", fills([1, 7]), "every planet is in the 1st and the 7th"], vihaga: ["Vihaga", fills([4, 10]), "every planet is in the 4th and the 10th"], shringataka: ["Shringataka", fills([1, 5, 9]), "every planet is in the 1st, 5th and 9th"],
  hala: ["Hala", (k) => [[2, 6, 10], [3, 7, 11], [4, 8, 12]].some((h) => fills(h)(k)), "every planet is in one set of three houses, each fifth from the last, apart from the 1st"], vajra: ["Vajra", (k) => sits(k, kinds(k)[0], [1, 7]) && sits(k, kinds(k)[1], [4, 10]), "the gentle planets are in the 1st and 7th and the hard ones in the 4th and 10th"],
  yava: ["Yava", (k) => sits(k, kinds(k)[1], [1, 7]) && sits(k, kinds(k)[0], [4, 10]), "the hard planets are in the 1st and 7th and the gentle ones in the 4th and 10th"], kamala: ["Kamala", fills([1, 4, 7, 10]), "every planet is in the four angles, and none of the four is empty"], vapi: ["Vapi", (k) => SEVEN.every((g) => !k.kendra(g)), "no planet is in an angle"],
  yupa: ["Yupa", fills(run(1, 4)), "the planets fill the 1st to the 4th"], shara: ["Shara", fills(run(4, 4)), "the planets fill the 4th to the 7th"], shakti: ["Shakti", fills(run(7, 4)), "the planets fill the 7th to the 10th"], danda: ["Danda", fills(run(10, 4)), "the planets fill the 10th to the 1st"],
  nau: ["Nau", fills(run(1, 7)), "the planets fill the 1st to the 7th, one in each"], kuta: ["Kuta", fills(run(4, 7)), "the planets fill the 4th to the 10th, one in each"], chhatra: ["Chhatra", fills(run(7, 7)), "the planets fill the 7th to the 1st, one in each"], karmuka: ["Karmuka", fills(run(10, 7)), "the planets fill the 10th to the 4th, one in each"],
  ardha: ["Ardhachandra", (k) => [2, 3, 5, 6, 8, 9, 11, 12].some((h) => fills(run(h, 7))(k)), "the planets fill seven houses in a row that do not begin at an angle"], chakra: ["Chakra", fills([1, 3, 5, 7, 9, 11]), "the planets fill the six odd houses"], samudra: ["Samudra", fills([2, 4, 6, 8, 10, 12]), "the planets fill the six even houses"],
};
const COUNTS = ["", "Gola", "Yuga", "Shula", "Kedara", "Pasha", "Damini", "Vina"];
COUNTS.slice(1).forEach((name, i) => { SHAPES[name.toLowerCase()] = [name, (k) => SEATS(k).size === i + 1 && !Object.values(SHAPES).slice(i ? 0 : 3, 25).some((x) => x[1](k)), `the seven planets stand in ${i + 1} sign${i ? "s" : ""}, and no other shape is formed`]; });
([["rajju", "travel self character: ~ Good-looking, with sorrows, keen on rough work, and a wanderer at home and abroad in search of wealth."], ["musala", "fame learning children: + Honour, knowledge and grain, children and fortune, the light of a ruler, a ruler's shelter, and joy."], ["nala", "wealth fame: + A house always full of gems, the love of rulers, merit and fame."],
  ["mala", "children wealth: + Children and friends, fine ornaments, many vehicles, and a life of play and pleasure."], ["sarpa", "character wealth: - Lives on the food of others, fierce, poor, sleepy and ill-willed, with false pride. || conduct- Set on harming others."], ["gada", "learning character: ~ Devoted to many sciences and mantras, clever in song and music, a giver of offerings, fierce, and hard on enemies; spouse and ornaments."], ["shakata", "wealth marriage: - Poor and thin, without wealth or friends, and unhappy with the spouse."],
  ["vihaga", "travel work: - No lasting enjoyment, love of travel, constant life away from home, little gained by service, and much talk."], ["shringataka", "character marriage: ~ Rising, daring, ready for battle, happy and very intelligent, and closer to a second spouse than to the first."], ["hala", "work wealth: - A servant, without good people or friends, living by the plough, sorrowful and very poor."], ["vajra", "fortune character: ~ Happy and fortunate in the first and last parts of life, without fortune in the middle, and given to desire and anger."],
  ["yava", "fortune character: + Duty, love, wealth and happiness in the middle of life; modest, generous, always keen, calm and free of anger."], ["kamala", "fame longevity work: + Great joy, strength, bright looks and fame; a ruler, and long-lived."], ["vapi", "longevity mind: + Long life, an ornament of the family, happy, steady, wise, fair of speech, good of heart, and powerful."], ["yupa", "learning character wealth: + Steady and generous, given to sacred rites, with many kinds of learning, good judgement and fortune."],
  ["shara", "character work: - Worn by hard craft, happy only in the forest, skilled with arrows, and without comfort from birth on. || conduct- Does harm."], ["shakti", "character wealth: - Friend of high and low alike, lazy, without comfort or money, weak, keen in debate and war, with little joy of a home."], ["danda", "family wealth: loss- Poor, a friend of low and reckless people, at feud with kin, and without spouse, children, money or friends."], ["nau", "fame wealth: ~ Famous and greedy, without enjoyment or giving, troubled, always restless, and living by grain that water brings."],
  ["kuta", "home wealth: - Lives among forts and forests, fond of hill folk, poor, in low work, and without knowledge of right and wrong."], ["chhatra", "work character: + Wise, does a ruler's work, kind, and happy in every way in the first and last parts of life."], ["karmuka", "fortune character: ~ Happy in the first and last parts of life, a walker in forests and hills, very proud, and a bearer of the bow."], ["ardha", "work wealth fame: + High standing from a ruler, command of an army, ornaments, money and clothes, and a joy to people like a festival."],
  ["chakra", "self fame: + Splendid looks, great power, gifts that come again and again, and fame that goes round the earth."], ["samudra", "character wealth: + A giver, steady, good-natured, kind, with much comfort from rulers, and a blessing to the family."], ["gola", "travel character: - Without learning, goodness, generosity or ability, always toiling and away from home, and fond of untruth and bad policy."], ["yuga", "children wealth character: loss- Fond of false creeds, without shame or duty, wholly parted from children and money, and blind to what is fit."],
  ["shula", "character wealth: - Keen on war and dispute, very brave, harsh, poor, and like a thorn to people. || conduct- Cruel and selfish."], ["kedara", "wealth character: + Truthful, rich, modest, fond of farming, always of help, and very steady in conduct."], ["pasha", "character: - Of poor looks, held by bonds, very talkative, false, with many mishaps, and fond of the forest. || conduct- Set on harming others."], ["damini", "children learning wealth: + Joyful, happy in children, steady, learned, pleased with ornaments and treasure, good-natured and generous."],
  ["vina", "wealth learning: + Rich, deep in the sciences, versed in music, the support of many, skilled, and with many comforts."]] as const).forEach(([key, row], i) => { const [name, is, how] = SHAPES[key], [topics, text] = [row.slice(0, row.indexOf(": ")), row.slice(row.indexOf(": ") + 2)]; named(name, `53.${i + 15}`, topics, text, (k) => say(is(k), `${how}: ${put(k, SEVEN)}`, ...SEVEN)); });

// ================================================================ 54. the nine states of a planet: what it then gives in its own period
const state = (n: number, name: string, topics: string, text: string, is: (k: Kit, g: Graha) => boolean, how: string, among: Graha[] = SEVEN) => { b.as("period"); among.forEach((g) => b.put(`54.${n}`, topics, text, when([(k) => say(is(k, g), `${k.put(g)}, ${how}`, g)]), { lords: [g], name })); };
state(2, "Dipta", "work rivals wealth", "+ The heat of power burns enemies; elephants, fortune, and the rank of a ruler.", (k, g) => k.exalted(g), "exalted"); state(3, "Svastha", "wealth work home", "+ Great vehicles, grain, gems and wide halls, command of an army, and victory over enemies.", (k, g) => k.own(g), "at home");
state(4, "Harshita", "marriage wealth character", "+ Joy with the spouse, gold, ornaments and money, a mind set on duty, and enemies brought down.", (k, g) => k.befriended(g), "in a friend's sign"); state(5, "Shanta", "work learning children", "+ Very calm, free, a ruler's minister, with many children and friends, charge of the sciences, and help for others.", (k, g) => !k.strong(g) && [3, 9, 12].every((n) => k.soft(LORDS[k.varga(n, g)])), "in gentle planets' third, ninth and twelfth parts");
state(6, "Shakta", "fame rivals", "+ Wide fame, kindness and cheer, help to people, and the end of enemies.", (k, g) => !k.combust(g) && !k.unable(g) && k.gap(g, "Su") > 90, "bright and far from the Sun", ["Mo", "Ma", "Ju", "Sa"]); state(7, "Vikala", "rivals mind wealth", "- Strength lost, always unclean, strong enemies, failing wit, unfit friends, a life on the move, thin, and busy with others' work.", (k, g) => k.combust(g), "lost in the Sun's light", SEVEN.slice(1));
state(8, "Dina", "wealth rivals work", "- Very poor, pained by loss, in fear of a ruler and of enemies, without policy or glow, and at feud with own people.", (k, g) => k.fallen(g), "in its fall"); state(9, "Khala", "rivals marriage travel", "- Quarrels with bad people, worry over the spouse, going abroad, want of money, anger and a clouded mind.", (k, g) => !k.strong(g) && k.hard(k.host(g)) && k.with(g, k.hards).length > 0, "with a hard planet in a hard planet's sign");
state(10, "Pidita", "health travel family", "- Always moving from own place, and troubled by worry over relatives. || illness- Always pained by diseases.", (k, g) => !k.strong(g) && k.touching(g, k.hards.filter((x) => SEVEN.includes(x))).length >= 2, "pressed by two or more hard planets");

// ================================================================ 55. strength
w("55.4", "character work", "+ Clean in conduct, truthful, handsome, bright, grateful, devoted to the gods and the learned, and fond of flowers, clothes and ornaments.", (k) => say(k.softs.length > 1 && k.softs.every((g) => k.able(g)), `the gentle planets are all strong: ${put(k, k.softs)}`, ...k.softs)); w("55.5", "character", "- Greedy, set on own ends, hostile to good people, dark of temper, and unclean. || conduct- Given to wrong acts, and ungrateful.", (k) => { const g = k.hards.filter((x) => SEVEN.includes(x)); return say(g.length > 1 && g.every((x) => k.able(x)), `the hard planets are all strong: ${put(k, g)}`, ...g); });

// ================================================================ 56. yogas of the Sun: who stands behind and before him, the Moon left out
const FIVES: Graha[] = ["Ma", "Me", "Ju", "Ve", "Sa"], beside = (c: "Su" | "Mo", back: boolean, front: boolean) => (k: Kit): Found => { const a = k.in(12, c, FIVES), z = k.in(2, c, FIVES); return say(!!a.length === back && !!z.length === front, back || front ? `${put(k, [...a, ...z])}; ${k.put(c)}` : `no planet is in the 2nd or 12th from ${k.put(c)}`, c, ...a, ...z); };
named("Voshi", "56.2", "character work", "~ A slow gaze, much work done, the upper body bent forward, and untrue speech.", beside("Su", true, false)); named("Veshi", "56.3", "character self", "~ Kind, broad in the upper body, graceful of speech, lazy, and with a sidelong way of moving.", beside("Su", false, true));
named("Ubhayachari", "56.4", "self fortune", "+ Bears everything, is steady, prosperous, strong, even of body, not very tall, straight of gaze, and has full fortune.", beside("Su", true, true));

// ================================================================ 57. yogas of the Moon, the Sun left out
named("Sunapha", "57.3", "wealth work fame", "+ High honour won by own arm, clear fame, good sense, happiness, a ruler's minister, and a doer of good.", beside("Mo", false, true)); named("Anapha", "57.4", "self fame character", "+ A noble form, virtue and fame, love, graceful speech, good conduct, constant modesty, and lordship.", beside("Mo", true, false));
named("Durudhara", "57.5", "wealth rivals", "+ Money, vehicles, horses and land, constant comfort, victory over enemies, and a loving partner.", beside("Mo", true, true)); named("Kemadruma", "57.6", "wealth travel", "- Goes against custom, unclean, a servant, living abroad, without spouse, friends, children or money, even if born to a ruler.", beside("Mo", false, false));
([["an angle", [1, 4, 7, 10], "- Light, honour, rise and skill are of the lowest measure."], ["a house next after an angle", [2, 5, 8, 11], "~ Light, honour, rise and skill are of a middle measure."], ["a house before an angle", [3, 6, 9, 12], "+ Light, honour, rise and skill are of the highest measure."]] as [string, number[], string][]).forEach(([t, h, text]) => w("57.7", "mind fame", text, (k) => say(h.includes(k.h("Mo", "Su")), `the Moon is in house ${k.h("Mo", "Su")} from the Sun, ${t}`, "Mo", "Su")));
w("57.8", "longevity work", "+ Kemadruma is undone: like a ruler of the land. || death+ Long-lived.", "Mo seen Su Ma Me Ju Ve Sa"); named("Kalpadruma", "57.9", "fortune", "+ Kemadruma is undone, and becomes a wishing tree that gives every good result.", beside("Mo", false, false), (k) => say([1, 4, 7, 10].every((h) => k.in(h, "As", SEVEN).length), "a planet stands in every angle", "Mo"));
w("57.10", "work", "+ A ruler, and Kemadruma is undone.", "Ma Ju sign Li", "Su sign Vi", "Mo sign Ar", (k) => say(!k.seenBy("Mo", ["Su", "Me", "Ve", "Sa"]).length, "none of the others looks at the Moon", "Mo"));

// ================================================================ 58. leaving the world
const crowd = (k: Kit) => [...Array(12).keys()].map((s) => k.inSign(s, SEVEN)).sort((x, y) => y.length - x.length)[0], flock = (n: number, most = n) => (k: Kit): Found => { const g = crowd(k); return say(g.length >= n && g.length <= most, `${k.names(g)} stand together in ${k.signName(k.sign(g[0]))}`, ...g); };
const birthLord = (k: Kit) => k.host("Mo");
w("58.2", "release work", "~ Royal yogas give way, and the person turns to the life of a wanderer.", flock(4, 7)); w("58.3", "release", "~ A weak will, and a wish to be initiated.", (k) => { const l = birthLord(k); return say(l !== "Sa" && k.sees(l, "Sa") && !k.seenBy(l).length, `${k.put(l)}, lord of the Moon's sign, looks at Saturn and is seen by none`, l, "Sa"); });
w("58.3", "release", "~ A weak will, and a wish to be initiated.", (k) => { const l = birthLord(k); return say(l !== "Sa" && k.sees("Sa", l) && k.unable(l), `Saturn looks at ${k.put(l)}, lord of the Moon's sign, which is without strength`, l, "Sa"); }); w("58.4", "release character", "- Crooked, of poor nature, and given to the outward show of a creed.", (k) => { const l = birthLord(k); return say(l !== "Sa" && LORDS[k.varga(3, l)] === "Sa" && ["Ma", "Sa"].includes(LORDS[k.nav(l)]) && k.sees("Sa", l), `${k.put(l)}, lord of the Moon's sign, is in Saturn's third part and a ninth part of ${k.name(LORDS[k.nav(l)])}, and Saturn looks at it`, l, "Sa"); });
w("58.5", "release travel", "+ Fond of going about to holy places.", "Ju in 9", "As Mo Ju seen Sa"); w("58.5", "release", "+ Initiated, even if there is a royal yoga.", "Sa in 9", (k) => say(!k.seenBy("Sa").length, "no planet looks at it", "Sa"));
([["Su", "a forest dweller who tends a fire"], ["Mo", "one who carries a skull bowl and follows Shiva"], ["Ma", "one in red robes who begs for food"], ["Me", "one who carries a staff"], ["Ju", "a restrained ascetic who keeps his vows"], ["Ve", "one who bears the discus and travels"], ["Sa", "one who goes unclothed in hard penance"]] as [Graha, string][]).forEach(([g, t]) => w("58.6", "release", `~ Leaves the world as ${t}.`, flock(4, 7), (k) => say(k.strongest(crowd(k)) === g, `${k.name(g)} is the strongest of them`, g)));
w("58.6", "release", "- Takes up the life of a renunciant, and falls from it.", flock(4, 7), (k) => { const l = birthLord(k); return say(k.combust(l) || k.fallen(l), `${k.put(l)}, lord of the Moon's sign, is ${k.combust(l) ? "burnt" : "in its fall"}`, l); }); w("58.8", "release", "~ Lives in the forest, even if born of rulers.", flock(4)); w("58.9", "release", "~ Lives on roots and fruit, very calm, with the senses mastered, even if born of rulers.", flock(5)); w("58.10", "release", "~ Lives on the rocks of a mountain, even if born of rulers.", flock(6, 7));
w("58.11", "release work", "~ First the hard life of a renunciant, and after that the rank of a ruler.", flock(4, 7), many(3, (k, g) => k.strong(g), "exalted or at home"));

// ================================================================ 59. dangers to a child's life. Each is a warning, and chapters 60 and 61 undo it
const risk = (v: number, text: string, ...c: Part[]) => w(`59.${v}`, "longevity", `death- Danger to life ${text}.`, ...c);
const back = (...g: Graha[]) => (k: Kit): Found => { const x = g.filter((y) => k.retro(y)); return say(x.length, `${k.names(x)} moves backward`, ...x); };
const ends = (h: number[], n = h.length, from: From = "As") => (k: Kit): Found => { const g = h.filter((x) => k.in(x, from, k.hards).length); return say(g.length >= n, put(k, g.flatMap((x) => k.in(x, from, k.hards))), ...g.flatMap((x) => k.in(x, from, k.hards))); };
const gentleIn = (h: number[], is = true) => (k: Kit): Found => { const g = h.flatMap((x) => k.in(x, "As", k.softs)); return say(!!g.length === is, is ? put(k, g) : `no gentle planet is in house ${h.join(", ")}`, ...g); };
const waned = (k: Kit): Found => say(k.light < 0.25, "the Moon is thin", "Mo"), ML = (f: (k: Kit, l: Graha) => unknown, how: string) => (k: Kit): Found => { const l = k.host("Mo"); return say(f(k, l), `${k.put(l)}, lord of the Moon's sign, ${how}`, l, "Mo"); };
const pressing = (k: Kit, x: Graha | "As" | number) => k.seenBy(x, k.hards).length > 0, decanOf = (k: Kit) => Math.floor(k.deg("As") / 10) + 1;
risk(2, "soon after birth", "Ju in 8; Ju sign Ar Sc; Ju seen Su Mo Ma Sa; Ju unseen Ve"); risk(3, "in the third year", "Sa sign Ar Sc; Sa in 6 8 angle; Sa seen Ma; Ma able", back("Sa")); risk(4, "in the ninth year", "Sa with Su Mo"); risk(4, "in the first month", either("Su Ma Sa in 8", "Su Ma Sa in 6"));
risk(5, "in the first year", (k) => { const g = k.in(8, "As", k.hards).filter((x) => k.seenBy(x, k.hards).length); return say(g.length, `${put(k, g)}, seen by a hard planet`, ...g); }); risk(6, "in the sixth year", "Ve sign Le Cn; Ve in bad", (k) => say(k.softs.filter((g) => g !== "Ve").every((g) => k.sees(g, "Ve")), "every other gentle planet looks at it", "Ve")); risk(7, "in the fourth year", "Me sign Cn; Me in 6 8; Me seen Mo"); risk(9, "soon after birth", "Su in 10; Su sign Ar Sc Cp Aq; Su seen hard");
risk(10, "in the seventh year", (k) => { const s = k.sign("As"), d = decanOf(k); return say([[3, 3], [11, 3], [7, 1], [7, 2], [1, 1], [9, 1], [9, 2], [6, 2], [6, 3], [4, 1], [10, 1]].some(([x, y]) => x === s && y === d), `the rising third of ${k.signName(s)} is one of the fetter, noose or bird kind`, k.lord(1)); }, "As with hard"); risk(11, "in the tenth year, or as some say the sixteenth", "Ra in angle; Ra seen hard");
risk(12, "in the eighth year", gentleIn([6, 8]), (k) => { const g = [...k.in(5, "As", k.hards), ...k.in(9, "As", k.hards)].filter((x) => k.seenBy(x, k.hards).length); return say(g.length, `${put(k, g)}, seen by a hard planet`, ...g); }); risk(13, "soon after birth", "Mo in 6 8; Mo seen hard; Mo unseen soft"); risk(14, "in the fourth year", "Mo in 6 8", (k) => { const a = k.seenBy("Mo", k.softs).length, z = k.seenBy("Mo", k.hards).length; return say(a && a === z, "as many gentle planets as hard ones look at it", "Mo"); });
risk(15, "in the sixth or eighth month", (k) => { for (const h of [[2, 12], [6, 8], [8, 9], [6, 12]]) { const g = h.map((x) => k.in(x, "As", k.hards)); if (g.every((x) => x.length)) return say(true, put(k, g.flat()), ...g.flat()); } return null; }); risk(16, "in the first month", (k) => { const g = [6, 8].flatMap((h) => k.in(h, "As", k.softs)).filter((x) => k.seenBy(x, k.hards.filter((y) => k.retro(y))).length && !k.seenBy(x, k.softs).length); return say(g.length, `${put(k, g)}, seen by a hard planet that moves backward and by no gentle one`, ...g); });
risk(17, "in the year that the sign's number gives", "L1 in bad; L1 combust", ML((k, l) => k.dusthana(l) && k.combust(l), "is lost in the Sun's light in a bad house")); risk(18, "in the fourth month", "L1 in 8; L1 seen hard"); risk(18, "in the year that the sign's number gives", ML((k, l) => l !== "Ve" && l !== "Su" && k.h(l) === 8 && k.sees("Ve", l) && k.sees("Su", l), "is in the 8th, seen by the Sun and Venus")); risk(19, "in the first month", ML((k, l) => k.h(l) === 8 && k.with(l, k.hards).length, "is in the 8th with a hard planet")); risk(19, "in childhood", "L1 in 7; L1 with hard");
risk(20, "in the ninth year", "Mo with Su Ma; Mo sign Ge Vi", (k) => say(!k.seenBy("Mo").length, "no other planet looks at it", "Mo")); risk(21, "soon after birth", "Mo in 1 7 8 12; Mo with hard; Mo unseen soft", gentleIn([1, 4, 7, 10], false)); risk(22, "soon after birth", "Mo in 1", waned, ends([1, 4, 7, 8, 10], 1)); named("Vajramushti", "59.23", "longevity", "death- Danger to life soon after birth.", "As sign Cn Sc", (k) => say(k.hards.every((g) => k.h(g) <= 7) && k.softs.every((g) => k.h(g) >= 7), "the hard planets hold the first half of the sky and the gentle ones the second", ...k.hards, ...k.softs));
risk(24, "soon after birth", "Su in 1", gentleIn([6, 8, 12]), ends([5, 9], 1), ends([1, 4, 7, 10], 1)); risk(25, "in the eleventh year, or on the eleventh day", "Ju in 8; Ju sign Cp Aq; As seen hard"); risk(26, "soon after birth", ends([4, 7, 8]), (k) => say(k.hemmed("Mo"), "the Moon is between two hard planets", "Mo")); risk(28, "for child and mother", ends([7, 8]), (k) => { const g = [7, 8].flatMap((h) => k.in(h, "As", k.hards)); return say(g.some((x) => k.seenBy(x, k.hards).length) && !g.some((x) => k.seenBy(x, k.softs).length), "they are seen by hard planets and by no gentle one", ...g); });
const eclipsed = (k: Kit, g: "Su" | "Mo") => (g === "Su" ? k.light < 0.01 : k.light > 0.99) && k.with("Su", ["Ra", "Ke"]).length > 0;
risk(29, "for child and mother", "Mo in 1; Mo with hard; Ma in 8", (k) => say(eclipsed(k, "Mo"), "the birth is at an eclipse of the Moon", "Mo")); risk(29, "by a weapon, for child and mother", "Su in 1; Su with hard; Ma in 8", (k) => say(eclipsed(k, "Su"), "the birth is at an eclipse of the Sun", "Su")); risk(30, "soon after birth", either("Ma/Sa in 1; Su in 7", "Su in 1; Ma/Sa in 7"), "Mo with Ma/Sa"); risk(31, "soon after birth", ends([1, 8]), "Mo in 12", waned, gentleIn([1, 4, 7, 10], false));
risk(32, "soon after birth", "Su/Mo in 1", ends([5, 9], 1), ends([4, 7, 10], 1), (k) => { const g = [1, 4, 5, 7, 9, 10].flatMap((h) => k.in(h, "As", k.hards)); return say(!g.some((x) => k.seenBy(x, k.softs).length), "no gentle planet looks at those hard ones", ...g); }); risk(33, "in the ninth year, even if Jupiter looks on", "Su with Ve Sa; Su with Ma/Ra/Ke"); risk(34, "in the ninth year", "Mo in 7; L8 in 1; L8 seen Sa"); risk(36, "soon after birth", "Mo in 1 5 7 8 9 12; Mo with hard; Mo untouch soft");
risk(37, "in the fifth year", either("Mo with Su Me Ju", "Mo with Sa Ma Ve", "Mo with Su Ma Sa")); risk(38, "in the year that the sign's number gives", "L1 in 6"); risk(38, "in the month that the sign's number gives", (k) => { const l = LORDS[k.varga(3, "As")]; return say(k.h(l) === 6 && l !== k.lord(1), `${k.put(l)}, lord of the rising third part`, l); }); risk(38, "on the day that the sign's number gives", (k) => { const l = LORDS[k.nav("As")]; return say(k.h(l) === 6 && l !== k.lord(1), `${k.put(l)}, lord of the rising ninth part`, l); });
risk(39, "on the sixteenth day", "Sa in 1; Sa seen hard; Sa lone hard"); risk(39, "in the first month", "Sa in 1; Sa with hard"); risk(39, "in the first year", "Sa in 1", (k) => say(!k.with("Sa").length && !k.seenBy("Sa").length, "no planet joins it or looks at it", "Sa")); risk(40, "in the eleventh year", "Me with Su Mo; Me seen hard"); risk(40, "in the sixth or seventh year", "Su Ma Sa in 1; Mo in 7", waning); risk(41, "in the seventh year", "Ma Ve Sa in 1; Ma unseen Ju; Mo in 7", waning); risk(42, "in the second year", "Me with Mo; Me in angle; Me combust; Me seen Ma Sa");
risk(43, "in the second year", "Mo in 8 from L1; Mo seen hard; Mo unseen soft", waned); risk(44, "in the ninth year", "L1 hard; L1 nav Cn; L1 in 12 from Mo; L1 seen hard"); risk(45, "in the year that the sign's number gives", "L1 combust; L1 seen L8"); risk(46, "in the seventh year", "Ra in 1", (k) => { const g = k.hards.filter((x) => SEVEN.includes(x)); return say(g.every((x) => k.h(x) <= 7) && k.softs.every((x) => k.h(x) >= 7), "the hard planets are in the unseen half of the sky and the gentle ones in the seen half", ...g, ...k.softs); }); risk(47, "in the twelfth year", "Ra in 7; Ra seen Su Sa; Ra unseen soft"); risk(48, "in the seventh year", "Ra sign Le Sc Aq; Ra seen hard; Ra unseen soft");
risk(50, "within a few days", "Mo with hard; Ra in 7 from Mo", waned); [8, 9, 23, 22, 5, 1, 4, 23, 18, 20, 21, 10].forEach((n, s) => risk(51, `in the ${th(n)} year`, degree("Mo", s, n)));

// ================================================================ 60. the Moon undoes them
const undo = (v: string, ...c: Part[]) => w(v, "longevity", "death+ The dangers to a child's life are undone.", ...c), soft = (k: Kit, s: number) => k.soft(LORDS[s]);
undo("60.2", full, "Mo seen Su Ma Me Ju Ve Sa"); undo("60.2", "Mo seen soft", waxing, (k) => say(k.friend("Mo", LORDS[k.nav("Mo")]) > 0, `the Moon is in a ninth part of its friend ${k.name(LORDS[k.nav("Mo")])}`, "Mo")); undo("60.2", "Mo exalted; Mo seen Ve", waning); undo("60.3", ...[6, 7, 8].map((h): Part => softs(h, 1, "Mo")), (k) => say(![6, 7, 8].some((h) => k.in(h, "Mo", k.hards).length), "no hard planet is there", "Mo")); undo("60.3", "Mo with soft", (k) => say(soft(k, k.varga(3, "Mo")), `the Moon is in a third part of ${k.name(LORDS[k.varga(3, "Mo")])}`, "Mo"));
undo("60.4", full, (k) => say(soft(k, k.varga(12, "Mo")), `the Moon is in a twelfth part of ${k.name(LORDS[k.varga(12, "Mo")])}`, "Mo")); undo("60.4", "Mo host soft; Mo seen L1", (k) => say(k.seenBy("Mo").length === 1, "no other planet looks at it", "Mo")); const guard = (bright: boolean): Part[] => [(k) => say(k.waxing === bright && k.day !== bright, bright ? "born at night in the bright half" : "born by day in the dark half", "Mo"), `Mo seen ${bright ? "soft" : "hard"}`, "Mo in 6 8"]; ([true, false]).forEach((x) => w("60.5", "longevity", "death+ The Moon guards the child as a father would.", ...guard(x)));
w("60.6", "longevity fortune", "death+ Danger is undone, and only good follows.", "Mo host hard", ML((k, l) => k.sees(l, "Mo") || k.joined(l, "Mo") || LORDS[k.nav("Mo")] === l, "joins it, looks at it or rules its ninth part")); undo("60.7", ML((k, l) => l !== "Mo" && k.able(l) && k.seenBy(l, k.softs).length && k.seenBy(l).some((g) => k.friend(l, g) > 0), "is strong and seen by gentle and friendly planets")); undo("60.8", full, "Mo high; Mo seen soft; Mo untouch hard"); undo("60.9", "Ju in 10 from Mo; Me Ve in 12 from Mo", hards(11, 1, "Mo")); undo("60.9", "L1 in 3 4 10 11 12; Mo seen soft", waxing); /* the verse runs on, but the two halves cannot hold together: no gentle planet so placed sees the Moon */
undo("60.10", ML((k, l) => k.able(l) && k.seenBy(l, k.softs).length && !k.seenBy(l, k.hards).length, "is strong and seen by gentle planets alone")); undo("60.11", full, "Mo seen soft", either("Mo sign Ta Cn", "Mo nav Ta Cn"), (k) => say(k.day === false, "born at night", "Mo")); undo("60.12", full, "Mo vargottama"); undo("60.12", full, (k) => say([0, 2, 7].includes(k.star("Mo")), `the Moon is in ${STARS[k.star("Mo")]}`, "Mo")); undo("60.13", "Mo seen soft", (k) => say((k.star("Mo") === 7 && [2, 3].includes(k.quarter("Mo"))) || (k.star("Mo") === 3 && k.quarter("Mo") === 2), `the Moon is in quarter ${k.quarter("Mo")} of ${STARS[k.star("Mo")]}`, "Mo")); undo("60.14", "Mo sign Cn Ar; Mo in angle; Mo seen soft");
undo("60.15", "Mo in 7; As with soft", waning, (k) => say([1, 4, 7, 10].every((h) => k.in(h).length >= 2), "two planets stand in every angle", "Mo"));

// ================================================================ 61. the other planets undo them, and some spans of life
undo("61.1", "Ju in 1; Ju able"); undo("61.2", "As host soft; As seen soft", (k) => say(k.softs.every((g) => k.able(g)) && !k.hards.some((g) => SEVEN.includes(g) && k.able(g)), "the gentle planets are strong and the hard ones are not", ...k.softs)); undo("61.3", (k) => { const g = k.hards.filter((x) => SEVEN.includes(x)); return say(g.length && g.every((x) => k.soft(k.host(x)) && k.seenBy(x, k.softs.filter((y) => k.soft(k.host(y)))).length), "every hard planet is in a gentle planet's sign and is seen by a gentle planet in such a sign", ...g); }); undo("61.4", "Ra in 3 6 11; Ra seen soft"); undo("61.4", (k) => say(SEVEN.every((g) => [2, 4, 5, 6, 7, 10].includes(k.sign(g))), "every planet is in a sign that rises head first", ...SEVEN));
undo("61.8", "Ra in 1; Ra sign Ar Ta Cn"); undo("61.9", "Ke in 3 6 11; Ke sign Cp Aq Pi"); undo("61.9", "Ju in 5 9 from Me; Ju in 5 9 from Ve"); w("61.10", "longevity", "death+ Undone, even for a birth at twilight or under a harsh yoga, half-day or star end.", (k) => say(SEVEN.every((g) => k.h(g) >= 7 || k.h(g) === 1), "every planet is in the seen half of the sky", ...SEVEN)); undo("61.11", "Su in 3 6 11; Su exalted; Su lone Ra/Ke"); undo("61.11", (k) => say(SEVEN.every((g) => k.sign(g) === k.sign("Su")) && [3, 6, 10, 11].includes(k.h("Su")), `every planet is in house ${k.h("Su")}`, ...SEVEN));
undo("61.13", "Ju in 4; Ju own; Ju seen Mo; Mo able"); undo("61.14", (k) => say(k.in(1).length && k.in(2).length >= 3 && k.in(12).length >= 3, "a planet rises, with three in the 2nd and three in the 12th", ...k.in(1))); undo("61.15", (k) => say([[1, 4, 7, 10], [2, 5, 8, 11], [3, 6, 9, 12]].some((h) => SEVEN.every((g) => h.includes(k.h(g)))) && SEVEN.every((g) => soft(k, k.nav(g))), "all planets are in one class of house, in ninth parts of gentle planets", ...SEVEN));
const years = (v: string, n: number, ...c: Part[]) => w(v, "longevity", `death${n > 50 ? "+" : "~"} A life of ${n} years.`, ...c), empty8: Part = (k) => say(!k.in(8).length, "the 8th is empty", k.lord(8));
const pillar = (seen: boolean): Part => (k) => { const g = k.strongest(SEVEN); return say(k.soft(g) && k.kendra(g) && !!k.seenBy(g, k.softs).length === seen, `${k.put(g)}, is the strongest planet${seen ? " and is seen by a gentle one" : ""}`, g); }; years("61.17", 30, empty8, pillar(false)); years("61.17", 40, empty8, pillar(true)); years("61.18", 27, "Ju own", (k) => say(LORDS[k.varga(3, "Ju")] === "Ju", "Jupiter is in its own third part", "Ju")); years("61.18", 100, "Ju in 1; Ju exalted; Ve in angle"); years("61.19", 60, "Mo in 1; Mo exalted; Me Ju Ve own");
years("61.19", 80, "Ju in 1; Ju exalted", (k) => say(k.root("Ve") && k.root("Me"), "the other gentle planets are in their root signs", "Ju", "Ve", "Me")); years("61.20", 100, (k) => { const g = k.hards.filter((x) => FOUL.includes(x)), z = k.in(10, "As", SEVEN).filter((x) => k.able(x)); return say(g.every((x) => ![1, 6, 8].includes(k.h(x)) && !k.joined(x, "Mo") && k.own(x)) && z.length >= 2, "the hard planets are at home, clear of the 1st, 6th and 8th and of the Moon, and two strong planets are in the 10th", ...g, ...z); }); years("61.21", 70, empty8, "Ju in 1", (k) => { const g = k.softs.filter((x) => x !== "Mo"); return say(g.every((x) => k.kendra(x)) && !pressing(k, "As") && !pressing(k, "Mo") && !pressing(k, k.at(8)), "the gentle planets are in angles, and no hard one looks at the 1st, the 8th or the Moon", ...g); });

// ================================================================ 62. periods: the general word. How a period begins (8-11) needs the sky of that day, not of the birth
const per = (at: string, g: Graha[], topics: string, text: string, ...c: Part[]) => { b.as("period"); b.put(at, topics, text, when(c), { lords: g }); };
const each = (at: string, topics: string, text: string, is: (k: Kit, g: Graha) => unknown, how: string, among: Graha[] = SEVEN) => among.forEach((g) => per(at, [g], topics, text, (k) => say(is(k, g), `${k.put(g)}${how && `, ${how}`}`, g)));
each("62.3", "fortune", "+ The lord of the Moon's sign is well placed and its period brings good.", (k, g) => k.host("Mo") === g && (k.exalted(g) || k.own(g) || k.kendra(g)) && !k.combust(g) && !k.seenBy(g, k.hards).length, "lord of the Moon's sign, well placed and free of hard sights");
w("62.4", "fortune wealth", "+ Comfort and wealth in childhood.", (k) => say(k.softs.every((g) => [3, 6, 11].includes(k.h(g))), put(k, k.softs), ...k.softs)); w("62.4", "marriage wealth children", "+ Happiness of spouse, money and children in the last part of life.", (k) => { const g = k.hards.filter((x) => SEVEN.includes(x)); return say(g.every((x) => [3, 6, 11].includes(k.h(x))), put(k, g), ...g); });
each("62.5", "fortune", "~ A period of mixed results.", (k, g) => (k.fallen(g) || k.inFoeSign(g)) && (k.navExalted(g) || k.navOwn(g) || k.friend(g, LORDS[k.nav(g)]) > 0), "badly placed by sign and well placed by ninth part"); per("62.6", ["Ju"], "work", "+ A ruler's place, by the measure of the family, with rise of many kinds.", "Ju high; Ju in 1 3 10 11");
const climbs = (k: Kit, g: Graha) => mod(k.lon(g) - (EXALT[g][0] * 30 + EXALT[g][1]), 360) >= 180; each("62.7", "fortune", "+ A climbing period: it gives good results.", (k, g) => climbs(k, g), "on its way up to its highest point"); each("62.7", "fortune", "- A falling period: good results are worn away.", (k, g) => !climbs(k, g), "on its way down from its highest point");

// ================================================================ 63 to 69. the periods of the seven, by sign
/** One line a verse: number, place ("Ar 0-10" is a stretch of a sign, "any" holds always), then topics and text. */
const span = (ch: number, g: Graha, rows: string) => rows.trim().split("\n").forEach((r) => {
  const [n, c, t] = r.split(" # "), i = t.indexOf(": "), m = /^(\w\w) (\d+)-(\d+)$/.exec(c), s = m ? SIGN_CODES.indexOf(m[1]) : 0;
  per(`${ch}.${n}`, [g], t.slice(0, i), t.slice(i + 2), m ? (k) => say(k.sign(g) === s && k.deg(g) >= +m[2] && k.deg(g) < +m[3], `${k.put(g)}, at ${Math.floor(k.deg(g))} degrees of ${k.signName(s)}`, g) : c === "any" ? (k) => say(true, k.put(g), g) : c === "up" || c === "down" ? (k) => say(climbs(k, g) === (c === "up"), `${k.put(g)}, ${c === "up" ? "climbing to" : "coming down from"} its highest point`, g) : c.split("; ").map((x) => `${g} ${x}`).join("; "));
});
span(63, "Su", `
1 # any # travel wealth: + Living abroad at times, and much money from land, fire, rulers, the learned, weapons and medicine.
2 # any # mind work: ~ A taste for spells and sacred words, a ruler's favour, love of well-known works, and worry through too much talk.
3 # any # health family rivals: - Loss from a ruler, fire, thieves and enemies, worry over spouse and children, and strong quarrels in the clan. || illness- Trouble in teeth, belly and eyes.
4 # Ar 0-10 # wealth home marriage children: + A mind set on duty, the money and house that the father gathered, and many comforts from spouse and children.
5 # Ar 10-30 # health family: - Great trouble, feud with own people, and harm to cattle. || illness- Itch and other diseases.
6 # sign Ta # marriage children health: - Trouble to spouse, children, farm and vehicles. || illness- Pain in face, eyes and heart.
7 # sign Ge # learning wealth: + Love of sacred words, sciences, fine poetry and old tales, and comfort from farming, money and grain.
8 # sign Cn # fame marriage: ~ Fame and a ruler's love, yielding to the spouse, great anger, and much pain to friends.
9 # sign Le # wealth fame: + Much money from forts, forests and farming, high fame, and honour from a ruler.
10 # sign Vi # character wealth: + Honours the gods and the learned, and gains cattle.
11 # sign Li # wealth travel rivals: - Trouble over spouse, children and money, fear of thieves and fire, going abroad, and a low state.
12 # Li 9-10 # character marriage: - Grief on account of the spouse, and friendship with low people. || conduct- Cheats others.
13 # fallen; in 8 # mind: - Sudden trouble and restlessness of mind.
13 # fallen; in 6 # health mother father: illness- Pain from wounds, and trouble to father and mother.
14 # sign Sc # self mother father: ~ Great vigour, with trouble from poison, fire and weapons, and a heart not clean towards father and mother.
15 # sign Sg # marriage children wealth learning: + Comfort from spouse, children and money, honour from rulers and the learned, and joy in music and sacred texts.
16 # sign Cp # marriage wealth health: - Little joy of spouse, children and money, dependence on others, and great worry. || illness- Much pain from disease.
17 # sign Aq # children wealth health: - Worry over children, money and spouse, living on others' food, foes, and great want. || illness- Trouble of the heart.
18 # sign Pi # marriage wealth fame travel: ~ More joy of spouse and money, and good standing, with idle roaming. || illness-[children] Fever and the like to children.
19 # exalted; in 8 # fortune: - A harmful period, though the planet is exalted.
19 # exalted; in 6 # health mother father: illness- Pain from wounds, and trouble to father and mother.`);
span(64, "Mo", `
1 # up # fortune: + Every aim is reached.
1 # down # mind work: - Slow in every task, and dull of mind.
2 # any # work fame: + High standing, a minister's place, a ruler's favour, and worship of gods and the learned.
3 # any # learning wealth: + Good sacred words, many sciences, wealth, skill in the arts, and money from scents, sesame, fruit, flowers and trees.
4 # any # fame character: + Fame, good name, modesty and help to others, and a love of moving here and there.
5 # any # work mind health: ~ Honoured water works and farming, patience, sleep and laziness, clean ways, and much phlegm and wind.
6 # any # family mind: - Quarrels with own people, disputes, much talk, and a mind not steady for good aims.
7 # sign Ar # marriage children travel: ~ Great joy of spouse and children, liking for work abroad, spending, and trouble with siblings. || illness- Trouble in chest and head.
8 # Ta 0-3 # work wealth marriage: + A ruler's place by the measure of the family, with spouse, ornaments, children, cattle, horses, elephants, comfort and victory.
9 # Ta 3-30 # travel wealth health: ~ Going abroad, money from farming and trade, illness of phlegm and wind, and feud with own people.
11 # sign Ge # wealth mind travel: + Worship of gods and the learned, money, enjoyment, a move to another place, good sense and riches.
12 # sign Cn # wealth learning: ~ More cattle, money and crops, skill in many arts, and love of hills and forests. || illness- A hidden disease.
13 # sign Le # wealth fame health: ~ Money and the best standing, with weakness in the limbs.
14 # sign Vi # travel marriage learning: ~ Going abroad, gaining a spouse, a clear mind for the arts, and small success in aims.
15 # sign Li # mind marriage wealth: - A wavering mind, sadness over the spouse, disputes, want of money, lost zeal and low company.
16 # Sc 0-3 # health family mind: - Parting from own people, and many doubts and worries. || illness- Diseases grow, with pain of body.
17 # Sc 3-30 # wealth character: ~ Gain by buying and selling, duty done the wrong way, and little friendship with own friends.
18 # sign Sg # wealth fortune: ~ More elephants and horses and the loss of earlier wealth, but good fortune elsewhere.
19 # sign Cp # children wealth health: ~ Joy of children and the coming of money, thinness of body from wind, and much coming and going.
20 # sign Aq # health wealth: - Sudden pain, bad habits, a thin body, debt, and great restlessness.
21 # sign Aq; vargottama # rivals family health: - Feud with the mighty, and parting from spouse, friends, money and children. || illness- Pain in teeth and mouth.
22 # sign Pi # wealth marriage children rivals: + Money from things of water, comfort from spouse and children, the end of enemies, and a growing mind.
23 # sign Pi; vargottama # children rivals fame: + Joy from children, the end of enemies, vehicles, fame and wit.
24 # in 12 # wealth: conduct- Wealth gathered by wrong means.
25 # fallen; in 8 # health: illness- Disease arises.
25 # fallen; in 8; with hard # longevity: death- Danger to life.`);
per("64.10", ["Mo"], "mother", "death- Danger to the mother's life.", "Mo sign Ta; Mo with hard", (k) => say(k.deg("Mo") < 15, "the Moon is in the first half of the sign", "Mo"));
span(65, "Ma", `
2 # any # wealth rivals health: ~ Money from rulers, weapons, fire, medicine, cattle and many efforts, fear of a ruler, lost policy, and quarrel at home. || illness- Trouble from bile, blood and fever.
3 # Ar 0-12 # children marriage wealth fame: + Joy of spouse and children, money by daring, and bright fame in battle.
4 # sign Ar # children character rivals: ~ Happy events, a child, daring, harm from fire, and many foes.
5 # sign Ta # character: + Glad, a great talker, devoted to elders and the gods, and keen to help others.
6 # sign Ge # travel family learning: ~ Living abroad, much spending, feud with own people, and knowledge of arts and of right method. || illness- Trouble from wind and bile.
7 # sign Cn # marriage children: - Far from spouse and children, and worn by trouble.
8 # Cn 28-30 # fame wealth health: + Famous, full of virtues, rich in cattle and strong. || illness- A sudden hidden disease.
9 # sign Le # work marriage children: ~ Leads many people, but is parted from spouse and children, with harm from weapons and fire.
10 # sign Vi # character marriage wealth: + Right conduct, care for sacred rites, and comfort from spouse, children, land, money and grain.
11 # sign Li # wealth marriage: - Without money or spouse, without cattle, with quarrels, spoilt joys and weak limbs.
12 # sign Sc # work character: ~ Farms, sets the mind on storing, is disliked by many, and talks too much.
13 # sign Sg # work character: ~ Devoted to the gods and the learned, gets wishes from a ruler, but quarrels spoil the joy.
14 # sign Cp # work rivals wealth: + A ruler's place by the measure of the family, victory in war and dispute, gems, gold and horses.
15 # Cp 28-30 # work mind: ~ Success by effort, fear of weapons and wild beasts, little content, and great toil.
16 # sign Aq # character children wealth: - Good custom forgotten, worry over children, heavy spending and distress.
17 # sign Pi # children wealth health travel: - Worry over children, spending, debt, and living abroad. || illness- Disease and skin trouble.
18 # vargottama # rivals wealth: + Victory in battle, strength, many good qualities, and gain of many kinds.
19 # nav Cn # work mind: - Idle roaming, low spirits, work near its fruit that slips far away, and a low state.
20 # high; in 10 # work rivals wealth: + A ruler's place, victory over enemies, fine vehicles and ornaments.`);
span(66, "Me", `
1 # any # learning wealth work: + Learning, good sense and power, a mind on farming and sacred rites, and money by great effort.
2 # any # work home: + Great skill in crafts, constant joy and rise, love of music, and a newly built house.
3 # any # mind marriage children: + Passes time in wonder, talk and laughter, learns modesty, agrees with teachers, and has joy of spouse and children.
4 # any # wealth health: illness- Strong pain from phlegm, wind and bile, and money that does not stay.
5 # sign Ar # wealth self: - Stays in no one place, thin and poor, with little good nature. || conduct- Theft, lies, gambling and cunning.
6 # sign Ta # wealth children health: - Spends, and worries over spouse, children and friends, with harm to the mother. || illness- Trouble of the throat.
7 # sign Ge # marriage children mother: ~ Many tidings, much talk, joy of spouse, children and kin, but not of the mother.
8 # sign Cn # travel wealth rivals: ~ Lives abroad with little comfort, feuds with friends, earns by good poetry and arts, and is very busy.
9 # sign Le # wealth marriage children: - Unsteady wealth and patience, loss of joy from friends, spouse and children, and dull wits.
10 # Vi 0-15 # wealth learning rivals: + Very rich, fond of writing, poetry and the arts, victorious over enemies, and of good policy.
11 # Vi 15-20 # learning travel wealth: + Good sense and learning, love of going abroad, money by own valour, and knowledge of method.
12 # Vi 20-30 # wealth family health: - No comfort from cattle, feud with kin, weakness in the limbs, quarrels and a low state.
13 # sign Li # health work wealth: ~ Weaker sight, mind and speech, great skill in crafts, money by trade, and harm to cattle.
14 # sign Sc # character wealth family: ~ Little content, keen on custom and work, given to spending, and parted from own people.
15 # sign Sg # work wealth: + Leader of many, a minister, with farms and money.
16 # sign Cp # wealth mind: - Heavy debt, much roaming, deceit, friendship with low people, and dull wits.
17 # sign Aq # wealth travel: - Without glow and very poor, pained by the troubles of friends, going abroad, and given to bad habits.
18 # sign Pi # character travel wealth: - Without good sense or truth, living in another place, busy, with little gain and a thin body.`);
span(67, "Ju", `
1 # any # work learning character: + Wishes met through a ruler's chief, good work, knowledge of sacred texts, and constant modesty.
2 # any # character wealth children: + Care for rites, devotion to gods and the learned, much money and power, and joy of children.
3 # any # wealth family mind: + Land, clothes, horses and comfort, strength, chief place in the family, good company, charm and firmness.
4 # any # health: illness- At times burning or trouble of the throat.
5 # sign Ar # wealth work marriage children: + Money from a rich lord, leading many, and comfort from spouse and children.
6 # sign Ta # travel wealth: - Very sad, living abroad, daring, with little money and no joy in it.
7 # sign Ge # family marriage: ~ Clean in ways, at feud with mother and clan, and pained by dispute with the spouse.
8 # Cn 0-5 # work fame wealth: + Rule over the family's land, wide fame under a special name, friendship and great wealth.
9 # Cn 5-30 # mother father wealth: - Grief over father and mother, loss of earlier wealth, and many bad habits.
10 # sign Le # wealth family marriage children: + Rich and generous, honoured by a ruler, and glad in spouse, children and siblings.
11 # sign Vi # work marriage children: ~ Honour from a ruler, comfort from spouse and children, and at times quarrels with low people.
12 # sign Li # mind marriage children: - Without good sense or zeal, a small eater, at feud with spouse and children.
13 # sign Sc # mind children wealth: ~ Wise and able, glad in children, modest and free of debt, but without fixed habits.
14 # Sg 0-20 # mind work father: + Wise, a local ruler or a chief man, close to the father, and guided by the spouse's words.
15 # Sg 20-30 # work wealth: + A mind set on farming, sacred rites and cattle.
16 # Cp 0-5 # work wealth health: - Works for others, parted from money and kin. || illness- Trouble in the belly and hidden parts.
17 # Cp 5-30 # wealth: ~ Money from forest folk, farms and trees or by trickery, and trouble with it.
18 # sign Aq # learning mind: + Knows the arts, and has a great mind for known learning and for pleasure.
19 # sign Pi # mind wealth marriage fame: + Wise, honoured, with money, spouse, fine horses and great comfort.`);
span(68, "Ve", `
1 # any # marriage wealth fame: + Gains a spouse, ornaments, gems and clothes, many honours, and a rise of love and comfort.
2 # any # learning work: + Joy in song and dance, love of study, good nature, more wit, gifts of food, and skill in trade.
3 # any # wealth children family: ~ Comfort from cattle, vehicles, children and grandchildren, the finding of earlier wealth, and quarrels in the family.
4 # any # health rivals: - Feud with low people and a mind made hot by worry, with friendship at times. || illness- Weakness from phlegm and wind.
6 # sign Ar # marriage wealth travel: - Loss of spouse, money and comfort, constant roaming, bad habits, distress and a fickle mind.
7 # sign Ta # wealth learning character: + More farms, good cattle and comfort, a fine mind for sciences, and giving.
8 # sign Ge # learning travel: + Knows poetry and the arts, loves jokes and tales of wonder, and longs to see other lands.
9 # sign Cn # work character: + Able in own work, grateful, busy with efforts of many kinds, and wishing for another partner.
10 # sign Le # wealth children: ~ Money through a partner, living on others' money, and small joy of cattle and children.
11 # sign Vi # wealth mind: - Less comfort, little money, broken plans, a wavering mind, and loss of own place.
12 # sign Li # work wealth family: + Farms, honour, money and vehicles, and great comfort from own people.
13 # sign Sc # travel work wealth: ~ Living abroad, doing others' work, brave, in debt, and fond of quarrel.
14 # sign Sg # fame learning rivals: ~ Great standing from a ruler, grasp of the arts, much trouble, and growing enemies.
15 # sign Cp # rivals health family: ~ Able to end enemies, weak from phlegm and wind, worried for the family, and patient.
16 # sign Aq # character health: - Troubled by bad habits, without good deeds, given up on vows and fond of untruth. || illness- Diseased.
17 # sign Pi # work wealth: + A ruler's chief man, very rich, glad, with farms and enjoyments.`);
per("68.18", ["Ve"], "wealth work", "+ Famous work, land, gold and elephants, and lordship of own house.", "Ve sign Pi; Ve in 1 10", (k) => say(k.deg("Ve") >= 26 && k.deg("Ve") < 28, "Venus is at its highest point", "Ve"));
span(69, "Sa", `
1 # any # work mind: + Charge of towns and villages, good sense, great giving, and skill in many arts.
2 # any # wealth character home: + Horses, gold, clothes and elephants, modesty, love of worship, and comfort from old places.
3 # any # fame health: ~ Builds temples and wins wide fame for the clan, with laziness and sleep. || illness- Phlegm, wind, bile and skin trouble.
5 # sign Ar # health: illness- Distress, pain from a fall, and a body thin from skin disease.
6 # sign Ta # mind fame: + Wise, honoured by a ruler, and famous for battle.
7 # sign Ge # wealth character: ~ Playful and charming, with money from battle and from doubtful people, and helpful to others.
8 # sign Cn # mind health marriage children: - A mind unsettled over children, spouse and friends. || illness- Pain in ears and eyes, and a weak body.
9 # sign Le # health marriage children: - Quarrels with spouse and children, and no comfort from cattle, horses or servants. || illness- Many troubles of the body.
10 # sign Vi # wealth: + Money by toil, from water, trees and high places, and great joy.
11 # sign Li # work wealth character: + High royal fortune, elephants, horses, gold, clothes and gems, and much compassion.
12 # sign Sc # travel character: - Daring, roaming without aim, mean, untrue, fond of low people, and without kindness.
13 # sign Sg # work marriage children: + A rulers' minister, steady in battle, with horses and joy of spouse and children.
14 # sign Cp # wealth work: ~ Money by much toil, service of others, and loss of money through broken trust.
15 # sign Aq # fame family wealth: + Comfort, high standing, first in own family, with farms, children and money.
16 # sign Pi # home wealth: ~ Comfort from many towns, villages, money and a partner, but no zeal.`);

// ================================================================ 70. periods by the planet's state. The ascendant's own period (1, 2) and the sky of the first day (11-13) are left out
const DIG: [number, Graha[]][] = [[1, ["Me", "Ju"]], [4, ["Mo", "Ve"]], [7, ["Sa"]], [10, ["Su", "Ma"]]]; DIG.forEach(([h, g]) => each("70.3", "fame wealth travel", "+ Draws the person to its own quarter of the sky, and gives great standing and money of many kinds.", (k, x) => k.h(x) === h, "in the house of its directional strength", g));
each("70.4", "travel wealth", "- Place, money and comfort become very unsteady, with living abroad and slow loss of rank.", (k, g) => k.retro(g), "moving backward", FIVES); each("70.5", "fame wealth", "+ Honour, comfort, money and fame grow, and the wish of the heart is met.", (k, g) => !k.retro(g) && !k.dusthana(g), "moving forward and clear of the 6th, 8th and 12th", FIVES); each("70.6", "travel family", "- Living abroad, left by own kin, and stubborn. || conduct- Fond of wrong work.", (k, g) => k.fallen(g) || k.inFoeSign(g) || (FIVES.includes(g) && k.retro(g)), "fallen, in a foe's sign, or moving backward");
each("70.7", "travel wealth", "- A harmful period, with grief, loss and going abroad at its end.", (k, g) => k.joined(g, "Ra"), "with Rahu"); each("70.8", "rivals work mind", "- Confusion of mind, fear of foes, fall even from a high place, quarrels with bad people, and loss of strength.", (k, g) => k.friend(k.host("Mo"), g) < 0 && k.friend(k.lord(1), g) < 0, "a foe of the lords of the ascendant and of the Moon's sign", SEVEN.filter((g) => g !== "Ju"));
each("70.9", "health longevity", "- Great pain. || death- Danger to life at the end of the period.", (k, g) => k.lord(1) === g && k.h(g) === 8, "lord of the ascendant in the 8th"); (["Su", "Ma", "Sa"] as Graha[]).forEach((a) => (["Su", "Ma", "Sa"] as Graha[]).filter((z) => z !== a).forEach((z) => { per("70.10", [a, z], "rivals wealth", "- A foe arises, and money is lost. || death- Danger to life.", (k) => say(true, put(k, [a, z]), a, z)); per("71.2", [a, z], "health rivals wealth", "- Dispute, fear of enemies and of a ruler, a low state, and loss of money. || illness- Disease.", (k) => say(k.joined(a, z), put(k, [a, z]), a, z)); }));

// ================================================================ 71. sub-periods: the general word
each("71.3", "marriage wealth", "- In its sub-periods: quarrels, bad company and loss of money. || illness- In its sub-periods: disease. || death- In its sub-periods: danger to the spouse's life.", (k, g) => k.h(g) === 7, ""); each("71.4", "fortune wealth", "- In its sub-periods: harm, loss of money and bad habits.", (k, g) => k.h(g) === 8, ""); each("71.4", "health", "illness- In its sub-periods: disease grows.", (k, g) => k.h(g) === 6, ""); each("71.5", "gains health fame", "+ In its sub-periods: great comfort, gains of many kinds, health and a rise in honour.", (k, g) => [4, 5, 9, 10].includes(k.h(g)), "");

// ================================================================ 72 to 78. sub-periods, planet by planet
const sub = (ch: number, a: Graha, rows: string) => rows.trim().split("\n").forEach((r) => { const [n, z, t] = r.split(" # "), i = t.indexOf(": "); per(`${ch}.${n}`, [a, z as Graha], t.slice(0, i), t.slice(i + 2), (k) => say(true, put(k, [a, z as Graha]), a, z as Graha)); });
sub(72, "Su", `
1 # Mo # wealth fame rivals: + Gold, ornaments, clothes and coral, a rise in honour and comfort, fewer enemies, and victory.
2 # Mo # gains: ~ Some say great gain, with harm from water. || illness- Some say bowel trouble and pallor.
3 # Ma # wealth rivals: + Gems, coral, gold and clothes, happy events, victory, and a ruler's favour.
4 # Me # wealth: - Money spent and joy spoilt. || illness- Itch, ringworm and other skin trouble.
5 # Ju # wealth character: + A wish to store good clothes and grain, a clear mind for worship, ornaments, honour and money.
6 # Ve # travel rivals: - Going abroad and quarrels. || illness- Pain in head and ears, and strong fever.
7 # Sa # rivals: - Great fear of low people, foes and a ruler, and friends who turn into enemies. || illness- Itch and other disease.`);
sub(73, "Mo", `
1 # Su # wealth rivals health: ~ Comfort and money from a ruler, with fear of thieves, fire and foes. || illness- Wasting disease and disorder of the body.
2 # Ma # wealth home family: - Savings lost, anger, loss of place, and trouble from the mother's and father's people. || illness- Faults of blood and bile.
3 # Me # fame learning wealth: + A name for giving, ornaments, cattle, land, elephants and horses, and a rise in learning, money and power.
4 # Ju # character wealth children: + The best of duty, more money, grain and joy, elephants and horses, and a festival for children.
5 # Ve # wealth marriage: + Play and pleasure, money from grain and things of water, pearls and ornaments.
6 # Sa # rivals marriage children: - Fear of a ruler, thieves, enemies and fire, less joy of spouse and children, and many bad habits. || illness-[marriage children] Disease to spouse and children.`);
sub(74, "Ma", `
1 # Su # wealth rivals: + Money of many kinds, more honour from a ruler, fierceness in battle, and victory.
2 # Su # travel family: - Some say living in forts, hills and forests, a wish to move, and great feud with father and kin.
3 # Mo # wealth fame: + Constant joy, high rank, pearls, money, ornaments and friends. || illness- Trouble from phlegm.
4 # Me # rivals marriage children: - Pain from enemies, a ruler, disease and thieves, parting from spouse and children, and little joy.
5 # Ju # wealth marriage children character: + Strength, money from a ruler, comfort from spouse, friends and children, and care for good work.
6 # Ve # travel family wealth health: - Bad habits and disease abroad, dispute in the family, spending, and a mind tossed by worry.
7 # Sa # marriage children home: - Trouble to spouse, children and own people, very sharp pain, and loss of own place.`);
sub(75, "Me", `
1 # Su # wealth: + Horses, gold, coral, clothes and elephants, and great riches.
3 # Mo # travel rivals: - Disputes and trouble on journeys. || illness- Itch and bile. || death-[children] Danger to the life of a newborn child.
4 # Ma # wealth marriage children character: - Money fails, bad habits grow, duty is lost, and the heart is turned from spouse and children. || illness- A hidden disease.
5 # Ju # marriage children rivals work: ~ Joy of spouse and children, defeat of enemies, good deeds, a fine mind, a minister's place, and grief over the parents.
6 # Ve # character wealth: + Care for gods, the learned, good people and guests, longing for good deeds, and many clothes and ornaments.
7 # Ve # mind: - Some say trouble from efforts and checks of many kinds. || illness- Some say pain in the head.
8 # Sa # wealth character: - Without good work, duty, money or kindness, full of idle talk, and very soft by nature. || illness- Trouble from wind.`);
sub(76, "Ju", `
1 # Su # fame work: + Gains at holy places, a special name, lordship, and honour from a ruler.
2 # Mo # learning wealth: + Pleasure, the signs of a ruler's rank, learning, and new wealth.
3 # Ma # rivals fame wealth: + Special fame in battle, good enjoyments, comfort, money and great power.
4 # Ma # rivals travel: - Some say fear of foes, loss of strength, and journeys. || illness- Some say pain in the head and hidden parts.
5 # Me # mind wealth home: + Good sense, treasure, grain, worship, houses, vehicles, and comfort from spouse and children.
6 # Me # travel mind: - Some say going abroad, a restless mind and carelessness. || illness- Some say pain in the head.
7 # Ve # family wealth: - Parting from own people, loss of money, quarrels and bad habits. || illness- Trouble from phlegm and wind.
8 # Ve # character learning: + Some say care for duty, and a store of learning, clothes and food under the shelter of the learned.
9 # Sa # wealth fame: - Duty, money and fame are lost, the body is thin, and the person lives among donkeys and camels. || conduct- Loose company, drink and gambling.`);
sub(77, "Ve", `
1 # Su # rivals wealth: - Fear of a ruler because of kin, loss of money, and foes. || illness- Pain in belly, cheeks and eyes.
2 # Mo # health: illness- Pain in head, teeth and nails, strong bile and pallor, and fear of beasts.
3 # Mo # rivals wealth: + Some say worship of gods and fire, victory in battle, and gain from elephants, work and a partner.
4 # Ma # health mind: illness- Weakness from bile, wounds and blood, and no zeal.
5 # Ma # fame wealth home: + Some say honour, comfort from many goods, and land from a ruler.
6 # Me # wealth work: + Money from farms, fruit and cattle, friendship with a ruler, and love of hard tasks.
7 # Ju # character wealth children marriage: + Care for sacred rites, lost wealth found, joy of spouse and children, high rank and ornaments.
8 # Sa # work rivals: + Friends rise, villages and towns come under command, and enemies are ended.`);
sub(78, "Sa", `
1 # Su # marriage children rivals: - Harm to gems, spouse, children and kin, foes, and moving about. || illness- Deep pain of the body.
2 # Mo # family marriage: - Constant quarrel, parting from kin, and loss of zeal and comfort. || loss- Loss of the spouse.
3 # Ma # home wealth marriage: - Leaves own place, loses money, spouse and honour, with weakness in the limbs.
4 # Me # wealth marriage children fame: + Comfort from money, spouse and children, honour from a ruler, and skill. || illness- Trouble from phlegm.
5 # Ju # learning wealth character: + Able in the arts, playful, adorned with wealth, of good nature, with land from a ruler.
6 # Ve # marriage children work fame: + Joy of spouse, ornaments and children, charge of villages and lands, bright fame, and enemies struck down.
7 # Ma # longevity: death- Danger to life, even for one of long life.`);
([["Su", "Ve Sa"], ["Ma", "Me"], ["Me", "Mo"], ["Ju", "Me Ve"], ["Ve", "Su Mo"], ["Sa", "Su Mo Ma"]] as [Graha, string][]).forEach(([a, e]) => (e.split(" ") as Graha[]).forEach((z) => per("78.8", [a, z], "longevity", "death- Sudden danger to life.", (k) => say(k.lord(1) === a, `${k.putLord(1)}; ${k.name(z)} is its foe`, a, z))));

// ================================================================ 79. the manner of death, read from the 8th
const fate = (v: number, text: string, ...c: Part[]) => w(`79.${v}`, "longevity", `death~ Death comes ${text}.`, ...c);
const CAUSE: Record<string, [string, string]> = { Su: ["by fire", "from bile"], Mo: ["by water", "from phlegm"], Ma: ["by a weapon", "from bile"], Me: ["through fever", "from all three humours"], Ju: ["through disease", "from phlegm"], Ve: ["through hunger", "from phlegm and wind"], Sa: ["through thirst", "from wind"] };
SEVEN.forEach((g) => { fate(1, CAUSE[g][0], `${g} in 8`); fate(4, CAUSE[g][1], `${g} in 8`); }); (["movable # in another land", "fixed # in own land", "dual # on the road"]).forEach((x) => { const [c, t] = x.split(" # "); fate(2, t, `H8 ${c}`); });
SEVEN.forEach((g) => fate(3, `${CAUSE[g][0]}, or ${CAUSE[g][1]}`, (k) => { const s = k.seenBy(k.at(8)); return say(!k.in(8, "As", SEVEN).length && s.length && k.strongest(s) === g, `the 8th is empty, and ${k.name(g)} is the strongest that looks at it`, g); })); fate(3, "through many causes at once", (k) => { const g = k.in(8, "As", SEVEN); return say(g.length >= 3, put(k, g), ...g); });
/** The 22nd third from the rising one: the same third of the 8th sign. Its word counts when no planet holds the 8th or looks at it. */
const bare: Part = (k) => say(!k.in(8, "As", SEVEN).length && !k.seenBy(k.at(8)).length, "no planet holds the 8th or looks at it", k.lord(8)), last = (k: Kit) => LORDS[mod(k.at(8) + 4 * (decanOf(k) - 1), 12)];
SEVEN.forEach((g) => fate(5, `${CAUSE[g][0]}, or ${CAUSE[g][1]}`, bare, (k) => say(last(k) === g, `${k.name(g)} rules the 22nd third from the rising one`, g)));
`from the spleen, poison or bile # by water or in a forest # by a well or a tank
by a donkey, horse or camel # from bile, fire or thieves # by a high place or a horse
from wind or the breath # by a bull or all three humours # by an elephant, a fall from a hill, or in a forest
by a bad drink, a thorn or a dream # by poison or a flux # from great toil, the spleen or a swelling
by poison, water or disease # from the breath or a disease of water # from the lower bowel, poison or a weapon
from wind or the head # by a fall from a fort or hill # by a camel, a weapon, a fall into water, or because of a partner
by a fall, a partner or cattle # from the belly # by a snake or by water
by poison, a weapon or bad food # from heavy loads, the hips or the bladder # from broken bones, stones, clods or wood
from the bowel or wind # from burning, poison or an arrow # from the belly or a creature of water
by a tiger, a boar or a ruler # by a creature of water or a snake # by thieves, fire, a weapon or fever
through spouse, child or the belly # from a hidden disease, a fall from a hill, or poison # from the mouth or through cattle
from the bowel, the bladder, a swelling or a partner # from dropsy, an elephant, or a boat that breaks # from a foul disease`.split("\n").forEach((r, s) => r.split(" # ").forEach((t, d) => fate([7, 8, 9, 10, 12, 13, 14, 15, 16, 18, 19, 20][s] + (s === 3 && d === 2 ? 1 : 0), t, ...(s + d === 0 ? ["H8 seen hard; H8 unseen soft"] : [bare]), (k) => say(k.at(8) === s && decanOf(k) === d + 1, `the 22nd third is the ${th(d + 1)} of ${k.signName(s)}`, k.lord(8)))));
const COILS = [[3, 2], [3, 3], [7, 1], [7, 2], [11, 3], [9, 1]], pair = (k: Kit) => [...k.in(5, "As", k.hards), ...k.in(9, "As", k.hards)];
fate(22, "by wasting or from the blood", "Mo sign Vi", (k) => say(k.hemmed("Mo"), "the Moon is between two hard planets", "Mo")); fate(22, "by a fall, a noose or fire", "Mo in 8", (k) => say(k.cradled("Mo"), "the Moon is between two gentle planets", "Mo")); fate(23, "in bonds", ends([5, 9]), (k) => say(pair(k).some((g) => k.seenBy(g, k.hards).length), "hard planets look at them", ...pair(k))); fate(23, "in a prison", (k) => say(COILS.some(([s, d]) => k.at(8) === s && decanOf(k) === d), "the 22nd third is one of the snake, noose or fetter kind", k.lord(8)));
fate(24, "at home, on account of a spouse", "Su in 1; Su sign Pi; Mo in 7; Mo with hard; Ve sign Ar"); fate(25, "by a stake, or from stabbing pain", (k) => { const g = k.hards.filter((x) => SEVEN.includes(x) && x !== "Mo"); return say(g.every((x) => [1, 5, 9, 11].includes(k.h(x))) && g.some((x) => k.joined(x, "Mo")), `${put(k, g)}, and the Moon is with them`, ...g, "Mo"); }, waned); fate(26, "by a blow of wood", "Ma in 10; Su in 4; Mo seen Sa", waned); fate(27, "by clubs or many diseases", "Mo in 8; Ma in 10; Sa in 1; Su in 4"); fate(27, "by smoke, fire, bonds or beating", "Mo in 10; Ma in 9; Sa in 1; Su in 5"); fate(28, "by a weapon, fire or a ruler's anger", "Ma in 4; Su in 7; Sa in 10"); fate(29, "from worms and wounds", "Ma in 10; Mo in 4; Sa in 2");
fate(30, "by being crushed in a machine", "Mo Sa Su in 1; Ma in 7", waned); fate(31, "in a foul place", "Ma sign Li; Sa sign Cn; Mo sign Cp Aq"); fate(32, "in a fort, on a hilltop or in a forest", "Mo in 10; Sa in 7; Ma in 4", waned); fate(33, "from a hidden disease, worms or battle", "Sa in 8; Mo seen Ma; Ma able", waned); fate(34, "by birds or wild beasts", "Su Ma in 7; Sa in 8; Mo in 4"); fate(35, "on a hill or by the fall of a wall", "Su in 1; Ma in 8; Sa in 5; Mo in 9"); fate(36, "at a holy place", "H8 with soft; H8 seen soft"); fate(36, "at a holy place, with God in mind", "L9 in 9; L9 seen soft");

// ================================================================ 80. the Moon's sign once more, after the Yavanas: nature, years of danger, span. The day of death that each passage names is left out
`1 # wealth children character: + Rich and forceful, with children, helpful, able in all work, good-natured, liked by rulers, and devoted to the gods.|self character marriage: ~ Brave, quick to slip, a giver, restless, proud and fond of foreign lands, with weak knees, a scar on the head and two marriages. # fever in years 1, 7 and 13, water in 3 and 12, bowel sickness in 16 or 17, night blindness in 25, and a weapon in 32 # 90
1 # character wealth: ~ Of little glow, stiff, careless in rites, truthful, rich and loving, and led by the partner's words.|longevity family mind: + Long-lived, helpful, devoted to parents and teachers, clever in company, content with anything, calm, brave and patient. # pain in years 1, 9, 19, 30 and 32, fire in 3, bowels in 7, blood in 10, a fall in 12, a snake in 16, water in 25 # 96
1 # character family: ~ Leads a village, clever, wise, a firm friend, fond of sweets, good-natured, with broken speech, restless eyes and love of family.|marriage fortune learning: ~ Happy early, middling later and sad at the end, with two marriages and few children, fond of song, giving and truth. # a tree in year 5, foes in 16, the ears in 18, great pain in 20, and danger like death in 38 # 80
1 # character children family: + Helps others, gathers all kinds of things, has children and virtues, is devoted to parents, and is led by the spouse.|fortune travel: ~ Poor early, happy in mid life, and devoted to duty and holy journeys in the last part, with many kin and friends. # fire on the left side, pain in the head, a private illness in year 3, a snake in 31, and much pain in 32 # 85
1 # wealth learning rivals: + Rich and splendid, fond of battle, learned in all the arts, and keen to go abroad.|self character: ~ Broad, tawny-eyed, angry, harsh, a slayer of foes, with few children, truthful, clever and good-natured. # spirits in year 1, fire in 5, fever and bowel sickness in 7, a snake in 20, pain in 21, false blame in 28, and pain in 32 # 100
1 # family wealth travel: + Gladdens own people, is rich, with many servants, lives abroad, knows the arts, and speaks sweetly.|character children: + Devoted to gods and the learned, given to duty, hard to win over, and with many children. # fire in year 3, eyes in 5, harm in 9 and 13, a snake in 15, a fall in 21, and a weapon in the forest in 30 # 80
1 # wealth work character: + Honoured by good people, a collector, an enjoyer, dutiful and rich, with many servants, who builds wells and tanks.|work marriage children: ~ Loved by rulers, skilled in farming and trade, devoted to the father, led by the spouse, with two marriages and few children. # fire in year 7, fever in 8, water in 12, a fall or a snake in 20, and pain in 21 # 85
1 # character rivals: - Burns others, angry, hateful and fond of quarrel, clever, and a breaker of others' work. # fever in years 1, 5 and 15, fire in 3, and great pain in 25 # 90
1 # mind work character: + Wise, dutiful, honoured by rulers, dear to people, keen in worship, and a speaker in assemblies.|self fortune wealth: ~ Clean, with thick teeth, lips and neck, a poet, generous, bold, quick to anger, with few children, and rich when young. # pain in year 1, and great pain in 13 # 75
1 # mind children work: ~ Steady, able, burdened by trouble, with children, liked by rulers, kind, truthful and generous, charming and lazy. # pain in year 5, water in 7, a fall in 10, a weapon in 12, fever in 20, the limbs in 25, and fire in 35 # 90
1 # character wealth: ~ A giver, fond of sweet food, quick in duty, sweet of speech and thin, with few children, two marriages and no money. # pain in year 1, fire in 5, a snake or water in 12, and loss in 28 # 90
1 # wealth character family: + Rich, proud and modest, an enjoyer with a glad mind, devoted to parents, gods and teachers, generous, handsome and fond of scents. # water in year 5, fever in 8, great pain in 22, and a journey east in 24 # 90`.split("\n").forEach((r, s) => {
  const [, nature, danger, n] = r.split(" # "), sign = `Mo sign ${SIGN_CODES[s]}`; nature.split("|").forEach((t) => { const i = t.indexOf(": "); w(`80.${s + 1}`, t.slice(0, i), t.slice(i + 2), sign); }); if (s === 7) w("80.8", "character", "conduct- Breaks trust and harms friends, and hides wrongs.", sign);
  w(`80.${s + 1}`, "health", `illness- Danger from ${danger}.`, sign); w(`80.${s + 1}`, "longevity", `death+ A span of ${n} years.`, sign, ...([0, 1, 4, 5, 6, 7, 10].includes(s) ? ["Mo seen soft"] : s === 8 ? ["not Mo seen Me Ju Ve"] : [])); if (s === 8) w("80.9", "longevity", "death+ A span of 100 years.", sign, "Mo seen Me Ju Ve");
});

/*
 * Left out. Not a birth chart: the wheels and the passage of planets (the Moon wheels, the man of Saturn, Sarvatobhadra, the Sun and Moon fire wheels, Gochara), the sky of the day a period begins (62.8-11, 70.11-13), gifts that please the planets, and the finding of a lost horoscope.
 * Needs what the chart here does not hold: the leap month (4.13), the count of rays (a whole chapter, with no way of counting given), the parts of strength (55.1-3, 55.6-8), a planet beaten in war (54.10 is read as pressed by hard planets, 58.6 as burnt or fallen; 61.5),
 *   marks on hand and foot, comets, Canopus, earthquakes and a clear sky (49.7, 50.4 in part, 59.8, 59.49, 61.6, 61.7), and the ascendant's own period by its third part (70.1-2).
 * By rule: the sex of children (daughters or sons in 7, 15, 21.2, 21.5, 21.7, 21.13, 44.20, 63.10, 64.4, 68.7), caste (64.25 in part), acts of love, doubts on birth and what shames women (21.12 second half, 21.16-17, 23.7, 29.7 second half, 29.15 third part, the burning of a widow in 79.37, and the chapter on women's charts).
 *   The day of death that chapter 80 names for each sign is not given.
 * Not clear on the page: 15.13-16, 16.1-2, 17.24, 19.4, 19.6 first half, 21.8-9, 24.3, 26.1-2, 26.4, 29.6 second half, 29.16-17, 49.35, 49.39 second half, 59.27, 59.35, 61.12, 61.16, 63.20, 64.10 second half, 75.2, 79.25 first half. General remarks without a condition: 9.34-42, 36.13-14, 46.85, 52.2.
 * Read with care: 13.1; 18.3; 23.10; 24.2; 25.7; 29.10; 30.1 in Aries; 38.8; 41.6 (mother or brother); 49.15 (4th or 10th); 49.22 (Venus or Mercury); 49.42 and 49.59, second halves; 49.58, 59.40, 59.41 and 79.27, which ask for a full or a thin Moon where the Sun does not allow it, and are written without the word or with a waning Moon; 54.5 and 54.6; 59.10; 62.6; 79.29.
 * Cannot be, because Mercury and Venus never leave the Sun so far: who looks at the Sun or Mercury when the other is meant (39 and 42), 49.12, 49.23, 49.25, 49.33, 49.62, and Vajra and Yava (53.25-26), which the author himself notes. They are kept as the verses give them.
 */
export const RULES: BookRule[] = b.done();
