/**
 * Jatakabharana of Dhundhiraja (Partha-pura on the Godavari, 16th century): the calendar of birth, the twelve houses, planets in houses and signs and who looks at them,
 * royal, sky-shape, solar and lunar yogas, planets together, childhood dangers and the periods.
 * Read from the Bombay print with Shyamasundarlal's Hindi and compared with the Benares print of 1951 where the page was not clear. Neither numbers its chapters,
 * and the verses start again at 1 under each head, so the chapters are numbered here in the order of the book:
 *   1 the sixty years, 2 the Sun's two courses, 3 seasons, 4 months, 5 halves of the month, 6 day and night, 7 tithis, 8 weekdays, 9 birth stars, 10 the rising navamsa, 11 yogas of Sun and Moon,
 *   12 karanas, 13 knots between stars, 14 ganas, 15 the rising sign, 16 the figure of the man counted from the Sun's star,
 *   17 to 28 what to judge from each house in turn, 29 to 36 the Sun to Rahu and Ketu in the twelve houses, 37 to 43 who looks at each house,
 *   44 to 50 the Sun to Saturn in the signs and who looks at them there; the later chapters are named where they begin.
 * Years, months, seasons, tithis, weekdays, yogas and karanas are read from the almanac given with the chart. The Sun's northward course is his stay from Capricorn to Gemini.
 * The print is an extended text: a leap month (4.13) is left out, because the almanac given here does not tell one.
 */
import { vargaSign } from "../vargas.ts";
import { eyes } from "./saravali-signs.ts";
import { cond, say, type Found, type Part } from "./facts.ts";
import { EXALT, GRAHAS, KENDRA, LORDS, mod, ORDINAL, SEVEN, TRIKONA, yes, type From, type Graha, type Kit } from "./kit.ts";
import { scribe, th, type When } from "./phala.ts";
import type { BookRule, Kind } from "./rule.ts";

const NAMES: Record<Graha, string> = { Su: "Sun", Mo: "Moon", Ma: "Mars", Me: "Mercury", Ju: "Jupiter", Ve: "Venus", Sa: "Saturn", Ra: "Rahu", Ke: "Ketu" };
const b = scribe("jbharana"), FIVE: Graha[] = ["Ma", "Me", "Ju", "Ve", "Sa"], FOUL: Graha[] = ["Su", "Ma", "Sa"], KIND: Graha[] = ["Me", "Ju", "Ve"];
/** One line, one verse: "topics: text", or "12 topics: text" when the count jumps. */
const table = (ch: string, kind: Kind, rows: string, when: (i: number) => When, first = 1) => {
  let v = first; b.as(kind);
  for (const line of rows.trim().split("\n")) {
    const m = /^(?:(\d+) )?([a-z ]+): (.+)$/.exec(line.trim()); if (!m) throw new Error(`jbharana ${ch}: cannot read "${line}"`);
    if (m[1]) v = +m[1];
    b.put(`${ch}.${v}`, m[2], m[3], when(v - first)); v++;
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
self character: ~ Handsome, long-necked, with few children, very brave and very clever.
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
  (i) => born((k) => Math.floor(k.deg("As") / (30 / 9)) === i, (k) => `the ${ORDINAL[i + 1]} ninth of ${k.signName(k.sign("As"))} rises`));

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
work learning: + Guards land, is well behaved in the family, of great and wide fame, and expert in the sciences.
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
w("17.20", "self", "illness- A wound or scar.", hards(6));
w("17.20", "self", "~ A mole or birthmark, and no wound.", softs(6), (k) => say(!hards(6)(k), "no hard planet stands in the 6th"));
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
w("23.2", "marriage", "+ Marries without delay.", (k) => { const n = [9, 12, 3].find((n) => [1, 7].every((h) => ["Mo", "Me", "Ju", "Ve"].includes(cusp(k, n, h)))); return say(n, `in the ${{ 9: "ninth", 12: "twelfth", 3: "third" }[n ?? 3]} parts the first and seventh houses belong to ${k.name(cusp(k, n ?? 3, 1))} and ${k.name(cusp(k, n ?? 3, 7))}`, cusp(k, n ?? 3, 1), cusp(k, n ?? 3, 7)); });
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
w("25.7", "work fame", "+ A minister or a ruler, by the standing of the family, above all when gentle planets look on.", "Su Ma Mo in 9");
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

/* END */
export const RULES: BookRule[] = b.done();
