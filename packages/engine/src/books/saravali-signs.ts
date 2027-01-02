/**
 * Saravali of Kalyana Varma, chapters 22 to 29: the Sun, the Moon (and the Moon in each navamsha), Mars, Mercury, Jupiter,
 * Venus and Saturn in the twelve signs, and what each other planet's sight on them there brings.
 *
 * Read from our own library text and compared with the 1907 Bombay edition where a reading was in doubt.
 * One row is one statement. A verse that mixes the plain with the grave (an illness, a slur) is split, so that the plain part can be told on its own.
 * Placements spoken of as "in a house of Mars" hold for both of his signs. A sight is a full sight; see `eyes` for the one exception.
 */
import type { BookRule, Grave, Topic } from "./rule.ts";
import { yes, type Graha, type Kit } from "./kit.ts";

/** Verse, who looks ("" when the verse speaks of the placement alone), tone, topics, what follows, why an ordinary report leaves it out. */
type Row = [at: number, eye: Graha | "", tone: "+" | "-" | "~", topics: string, says: string, grave?: Grave];
/** One planet in one sign, or in the signs of one lord, with its rows. */
interface Block { ch: number; g: Graha; signs: number[]; nav?: boolean; rows: Row[] }

/** Sun, Mercury and Venus never stand far enough apart for a full sight on one another, yet the book gives verses for it.
 *  For those pairs alone the partial sights of 4.32 count: a quarter on the 3rd and 10th, a half on the 5th and 9th, three quarters on the 4th and 8th.
 *  (Mercury and the Sun never reach even those: their verses are written here and can never hold.) */
const INNER: Graha[] = ["Su", "Me", "Ve"];
const PART: Record<number, string> = { 3: "a quarter", 10: "a quarter", 5: "a half", 9: "a half", 4: "a three-quarter", 8: "a three-quarter" };
/** How `eye` looks at `g`, in words, or null when it does not. */
export function eyes(k: Kit, eye: Graha, g: Graha): string | null {
  const from = `${k.name(eye)} in ${k.signName(k.sign(eye))}, house ${k.h(eye)}`;
  if (k.sees(eye, g)) return `seen by ${from}`;
  const n = k.h(g, eye);
  return INNER.includes(eye) && INNER.includes(g) && PART[n] ? `seen with ${PART[n]} sight by ${from}, the nearest these two come to a full one` : null;
}

const TONE = { "+": "good", "-": "hard", "~": "mixed" } as const;
function build(blocks: Block[]): BookRule[] {
  const count = new Map<string, number>(), nth = new Map<string, number>();
  for (const b of blocks) for (const r of b.rows) count.set(`${b.ch}.${r[0]}`, (count.get(`${b.ch}.${r[0]}`) ?? 0) + 1);
  return blocks.flatMap(({ ch, g, signs, nav, rows }) => rows.map(([v, eye, tone, topics, says, grave]): BookRule => {
    const at = `${ch}.${v}`, i = nth.get(at) ?? 0;
    nth.set(at, i + 1);
    return {
      id: `saravali.${at}${count.get(at)! > 1 ? String.fromCharCode(97 + i) : ""}`, at, kind: eye ? "look" : nav ? "division" : "sign",
      topics: topics.split(" ") as Topic[], tone: TONE[tone], ...(grave ? { grave } : {}), says,
      when: (k) => {
        if (!signs.includes(nav ? k.nav(g) : k.sign(g))) return null;
        const seen = eye ? eyes(k, eye, g) : "";
        if (seen === null) return null;
        const facts = [k.put(g)];
        if (nav) facts.push(`its navamsha is ${k.signName(k.nav(g))}`);
        if (seen) facts.push(seen);
        return yes(eye ? [g, eye] : [g], ...facts);
      },
    };
  }));
}

const ARIES = 0, TAURUS = 1, GEMINI = 2, CANCER = 3, LEO = 4, VIRGO = 5, LIBRA = 6, SCORPIO = 7, SAGITTARIUS = 8, CAPRICORN = 9, AQUARIUS = 10, PISCES = 11;
/** The signs of each lord. */
const OF: Record<"Su" | "Mo" | "Ma" | "Me" | "Ju" | "Ve" | "Sa", number[]> = { Su: [LEO], Mo: [CANCER], Ma: [ARIES, SCORPIO], Me: [GEMINI, VIRGO], Ju: [SAGITTARIUS, PISCES], Ve: [TAURUS, LIBRA], Sa: [CAPRICORN, AQUARIUS] };

const SUN: Block[] = [
  { ch: 22, g: "Su", signs: [ARIES], rows: [
    [2, "", "+", "fame learning work", "Known for learning, writing and the arts; loves a fight, fierce, hard-working, fond of travel, strong in bone, first among others."],
    [3, "", "+", "fame self", "Given to daring work, bright and full of courage; with the Sun exalted here, becomes a ruler."],
    [3, "", "-", "health", "Suffers from disorders of bile and blood.", "illness"],
  ] },
  { ch: 22, g: "Su", signs: OF.Ma, rows: [
    [4, "Mo", "+", "character wealth", "Generous, has many servants, graceful, liked by the other sex, soft of body."],
    [5, "Ma", "~", "self character", "Overwhelming courage in battle, hard-hearted, with reddish eyes, hands and feet, full of fire and strength."],
    [6, "Me", "-", "work wealth", "Serves others and is busy with other people's work, has little money or courage and many sorrows, unclean of body."],
    [7, "Ju", "+", "wealth work", "Has great wealth and gives freely; a minister, a judge or a commander, and among the best of men."],
    [8, "Ve", "-", "rivals family", "Has many enemies and few relatives, and lives in want."],
    [8, "Ve", "-", "marriage", "Is tied to a woman of bad ways.", "women"],
    [8, "Ve", "-", "health", "Suffers from a grave skin disease.", "illness"],
    [9, "Sa", "-", "health mind", "The body is flooded with pain; frantic over work, dull of mind and foolish."],
  ] },
  { ch: 22, g: "Su", signs: [TAURUS], rows: [
    [10, "", "~", "character work", "Bears hardship, is devoted, good at business and intelligent."],
    [10, "", "-", "health", "Suffers from disease of the face and eyes.", "illness"],
    [10, "", "-", "marriage", "Dislikes a woman who has no children.", "women"],
    [11, "", "+", "wealth learning", "Has good food, garlands, clothes and perfumes, and knows song, instruments and dance; is afraid of water."],
  ] },
  { ch: 22, g: "Su", signs: OF.Ve, rows: [
    [12, "Mo", "~", "character work", "Soft of speech, looks after many women, and lives by work connected with water."],
    [12, "Mo", "-", "marriage character", "Fond of courtesans.", "women"],
    [13, "Ma", "+", "character wealth fame", "Brave, fond of battle, bright, with wealth and fame won by daring."],
    [13, "Ma", "-", "self", "Is of misshapen build.", "illness"],
    [14, "Me", "+", "learning self", "Very skilled in writing, drawing, poetry, books and song, with a fine body."],
    [15, "Ju", "+", "work rivals self", "Has many friends and many enemies, is a king's minister or a contented ruler, handsome, with beautiful eyes."],
    [16, "Ve", "+", "work wealth marriage", "A ruler or a king's minister, with a spouse, money and many pleasures; wise, yet timid."],
    [17, "Sa", "-", "wealth character", "Lazy and poor, and uneven in conduct."],
    [17, "Sa", "-", "health", "Is tormented by disease.", "illness"],
    [17, "Sa", "-", "marriage character", "Low in ways, and keeps company with women much older.", "women"],
  ] },
  { ch: 22, g: "Su", signs: [GEMINI], rows: [
    [18, "", "+", "learning wealth character", "Intelligent, sweet of speech, affectionate, true to what was taught, skilled in crafts and sciences, very rich and noble in acts."],
    [19, "", "+", "learning character", "Skilled, versed in astrology, of middling looks, well liked and modest."],
    [19, "", "~", "mother", "Has two mothers."],
  ] },
  { ch: 22, g: "Su", signs: OF.Me, rows: [
    [20, "Mo", "-", "rivals family travel", "Troubled by enemies and by relatives, worn out by journeys abroad, and full of complaints."],
    [21, "Ma", "-", "rivals mind", "Lives with fear of enemies and quarrels, pained by fights and slander, dejected and shamefaced."],
    [22, "Me", "+", "fame family", "Lives like a king, is famous, has family around and is left alone by enemies."],
    [22, "Me", "-", "health", "Has disease of the eyes.", "illness"],
    [23, "Ju", "~", "learning work travel", "Has many sciences on the tongue, goes abroad as envoy of kings, and is fierce."],
    [23, "Ju", "-", "mind health", "Is always out of his mind.", "illness"],
    [24, "Ve", "+", "wealth marriage children health", "Happy with money, spouse and children, free of illness and content; cool in affection and restless."],
    [25, "Sa", "~", "family mind", "Has many servants, is anxious at heart, and is always busy supporting many relatives."],
    [25, "Sa", "-", "character", "Is a cheat.", "conduct"],
  ] },
  { ch: 22, g: "Su", signs: [CANCER], rows: [
    [26, "", "~", "work fame family", "Restless in work, famous for kingly qualities, good-looking, set against his own side, and worn out by toil."],
    [26, "", "-", "marriage", "Is unlucky with women."],
    [26, "", "-", "health", "Suffers from disorders of phlegm and bile.", "illness"],
    [27, "", "~", "character learning", "Proud, steady, with fine speech and a knowledge of countries and directions; fond of drink, and hostile to the father's family."],
  ] },
  { ch: 22, g: "Su", signs: [CANCER], rows: [
    [28, "Mo", "+", "fame wealth character", "A king or the equal of one, with lasting wealth from trade by water; hard-hearted."],
    [29, "Ma", "-", "family character", "Is estranged from relatives, and carries tales."],
    [29, "Ma", "-", "health", "Suffers from wasting disease and fistula.", "illness"],
    [30, "Me", "+", "learning fame rivals", "Famous for learning, honour and good name, a king's favourite, skilled, and without enemies."],
    [31, "Ju", "+", "work fame learning", "Among the best, a king's minister or an army commander, widely known, and rich in arts."],
    [32, "Ve", "~", "marriage wealth work", "Waits on women and gains money through them, does other people's work, is fierce in battle and kind in speech."],
    [33, "Sa", "-", "mind", "Thinks and acts contrary to others, and carries tales."],
    [33, "Sa", "-", "health", "Suffers from disorders of phlegm and wind.", "illness"],
    [33, "Sa", "-", "character", "Takes what belongs to others.", "conduct"],
  ] },
  { ch: 22, g: "Su", signs: [LEO], rows: [
    [34, "", "~", "rivals character", "Destroys enemies; quick to anger, notable in acts, full of energy, courage and fire, roams forests, hills and forts, eats meat and is fearsome."],
    [35, "", "+", "fame wealth character", "Deep, steady in courage, a ruler, rich and famous."],
    [35, "", "-", "health", "Is hard of hearing.", "illness"],
  ] },
  { ch: 22, g: "Su", signs: [LEO], rows: [
    [36, "Mo", "+", "marriage learning work", "Intelligent, happily married and a king's favourite."],
    [36, "Mo", "-", "health", "Suffers from phlegm.", "illness"],
    [37, "Ma", "+", "work character", "Brave, daring, industrious and fierce, and a leader."],
    [37, "Ma", "-", "marriage character", "Goes after other people's wives.", "conduct"],
    [38, "Me", "~", "learning character", "Learned and a writer, but wanders about, keeps company with gamblers, and has little money or courage."],
    [39, "Ju", "+", "learning work", "Builds temples, gardens and tanks; strong in courage, fond of solitude and of great intellect."],
    [40, "Ve", "-", "health", "Is overcome by piles and skin disease.", "illness"],
    [40, "Ve", "-", "character", "Merciless and without shame.", "conduct"],
    [41, "Sa", "-", "work", "Skilled at spoiling work, and a torment to others."],
    [41, "Sa", "-", "health", "Is impotent.", "conduct"],
  ] },
  { ch: 22, g: "Su", signs: [VIRGO], rows: [
    [42, "", "~", "learning character self", "Soft-bodied and bashful, a good writer and pleasing talker, intelligent and learned, serves the gods and elders, but weak and short of courage."],
    [43, "", "+", "work learning", "Skilled in massage and other personal service, delights in scripture, song and instruments, gentle and humble in speech."],
  ] },
  { ch: 22, g: "Su", signs: [LIBRA], rows: [
    [44, "", "-", "wealth travel", "Troubled by defeat, loss and expense, hungry for foreign roads, disliked, hurt in love by low people, and lives by trade in gold, iron and the like."],
    [45, "", "-", "work fame", "Disliked, busy with other people's work, unclean, humbled by the king, and brazen."],
    [45, "", "-", "marriage character", "Goes after other people's wives.", "conduct"],
  ] },
  { ch: 22, g: "Su", signs: [SCORPIO], rows: [
    [46, "", "-", "character", "Cannot be held back from a fight; careless of scripture, untruthful, foolish and hard-hearted.", "conduct"],
    [46, "", "-", "marriage", "The spouse is lost or bad, and he is ruled by a worthless woman.", "women"],
    [47, "", "-", "character father mother", "Angry, badly behaved, greedy, quarrelsome and untruthful, and out of favour with father and mother."],
    [47, "", "-", "health", "Is hurt by weapons, fire and poison.", "illness"],
  ] },
  { ch: 22, g: "Su", signs: [SAGITTARIUS], rows: [
    [48, "", "+", "wealth work learning", "Wealthy, a king's favourite, wise, devoted to gods and priests, skilled in weapons and the training of elephants, and fit for business."],
    [49, "", "+", "fame wealth family self", "Honoured by good people, calm, rich, broad, full and handsome of body, helpful to relatives and courageous."],
  ] },
  { ch: 22, g: "Su", signs: OF.Ju, rows: [
    [50, "Mo", "+", "wealth children learning", "Has eloquence, intelligence, money and children; the equal of a king, free of sorrow, with a good body."],
    [51, "Ma", "+", "fame wealth", "Wins fame in battle, speaks clearly, has money and comfort, and is fierce."],
    [52, "Me", "+", "learning fame", "Sweet of speech, knows scripts, poetry, the arts, good company, travel and metals, and is esteemed by people."],
    [53, "Ju", "+", "work wealth learning", "Moves in the king's palace or is a king, has elephants, horses and money, and is always learned."],
    [54, "Ve", "+", "marriage wealth", "Enjoys the best of partners, perfumes and garlands, and is at peace."],
    [55, "Sa", "-", "character", "Unclean, longs for other people's food, is fond of low company, and plays with animals."],
  ] },
  { ch: 22, g: "Su", signs: [CAPRICORN], rows: [
    [56, "", "-", "character family", "Greedy and never satisfied, rises by poor work, busy with many tasks, timid, without relatives, and changeable."],
    [56, "", "-", "marriage", "Is attached to bad women.", "women"],
    [57, "", "-", "family wealth travel", "Loves wandering, has little courage, loses everything by quarrels with his own side, and eats a great deal."],
  ] },
  { ch: 22, g: "Su", signs: OF.Sa, rows: [
    [58, "Mo", "-", "wealth marriage", "Clever at deceit, unsteady in mind, and loses money and happiness through women."],
    [59, "Ma", "-", "health rivals", "Is beset by diseases and enemies, wounded by a weapon in someone else's quarrel, and crippled.", "illness"],
    [60, "Me", "-", "character", "Brave, yet unmanly in nature, takes what belongs to others, and is not sound in every limb.", "conduct"],
    [61, "Ju", "+", "fame learning", "Does good works, is intelligent and high-minded, a refuge to everyone, and widely famous."],
    [62, "Ve", "+", "wealth", "Lives by conch, coral and gems, and is happy."],
    [62, "Ve", "+", "wealth marriage", "Grows rich on the money of courtesans.", "women"],
    [63, "Sa", "+", "rivals fame", "Destroys the enemy's side, and is raised and heartened by the king's honours."],
  ] },
  { ch: 22, g: "Su", signs: [AQUARIUS], rows: [
    [64, "", "~", "character work", "Full of courage and firm in work, but very angry, and blamed by good people."],
    [64, "", "-", "health", "Has heart disease.", "illness"],
    [64, "", "-", "marriage character", "Is attractive to other people's wives.", "conduct"],
    [65, "", "-", "wealth character", "Mostly unhappy, with little money, deceitful, unsteady in friendship, unclean, a tale-bearer and idle talker."],
  ] },
  { ch: 22, g: "Su", signs: [PISCES], rows: [
    [66, "", "+", "gains marriage rivals wealth", "Gathers friends, finds happiness through the love of women, is wise, destroys many enemies, and rises and falls in wealth and fame."],
    [67, "", "+", "children wealth siblings", "Gains a name through good children and servants, and money from goods of the water; has many brothers and sisters, and speaks well but not truly."],
    [67, "", "-", "health", "Suffers from a severe disease of the private parts.", "illness"],
  ] },
];

const MOON: Block[] = [
  { ch: 23, g: "Mo", signs: [ARIES], rows: [
    [1, "", "~", "self wealth character", "Golden in colour with round eyes, of lasting wealth, bold, restless and proud, in love with honour, affectionate, afraid of water."],
    [1, "", "~", "children siblings marriage", "Has many children but no brothers, is driven by desire, and gives way to women."],
    [1, "", "-", "health", "Has weak knees, bad nails, and a head marked by wounds.", "illness"],
    [2, "Su", "+", "fame character", "A very fierce ruler who is gentle to those who bow to him, steady, and fond of battle."],
    [3, "Ma", "~", "fame", "Is head of a district, but his body is hurt by fire, wind and the like, and he is troubled by spirits."],
    [3, "Ma", "-", "health", "Suffers from disease of the teeth and eyes.", "illness"],
    [4, "Me", "+", "learning fame", "Teaches many branches of learning, speaks well, is loved, and is a true poet of wide fame."],
    [5, "Ju", "+", "wealth work", "Rich in servants and money, a king's minister or an army commander."],
    [6, "Ve", "+", "children wealth marriage", "Well liked, has children and money, a fine spouse and ornaments, and enjoys little food."],
    [7, "Sa", "-", "wealth character", "Disliked, full of sorrow, wrapped in poverty, unclean and untruthful."],
  ] },
  { ch: 23, g: "Mo", signs: [TAURUS], rows: [
    [8, "", "+", "self character fame", "Broad-chested with thick curly hair, very generous, famous, handsome, with a bull's eyes and a swan's walk, graceful in step and patient."],
    [8, "", "~", "children wealth self", "Has mostly daughters, is driven by desire, enjoys comfort in the middle and end of life, and has a mark on the side, face or back."],
    [9, "Su", "+", "wealth work", "A farmer who works very hard, rich in servants and cattle, and very wealthy, with money lent out."],
    [10, "Ma", "-", "marriage mother", "Full of desire, loses spouse and friends over another woman, steals women's hearts, and is not good for the mother."],
    [11, "Me", "+", "learning character", "Wise, skilled in the rules of speech, cheerful, dear to all beings, with qualities beyond compare."],
    [12, "Ju", "+", "marriage children father mother fame", "Lasting children, marriage and friends; devoted to mother and father, very skilled, righteous and very famous."],
    [13, "Ve", "+", "wealth home", "Has and enjoys ornaments, vehicles, houses, beds, seats, perfumes, clothes and garlands."],
    [14, "Sa", "~", "wealth children family marriage", "Without money, brings harm, always disliked by women, but has children, friends and relatives."],
  ] },
  { ch: 23, g: "Mo", signs: [GEMINI], rows: [
    [16, "", "+", "self learning", "High-nosed and dark-eyed, versed in poetry, the arts and love, enjoys every pleasure, quick in mind, handsome, well liked, playful and kind in speech."],
    [16, "", "~", "marriage self", "Gives way to women, is long in the limbs with visible veins, and has the mark of a fish on the hand."],
    [16, "", "~", "mother", "Is brought up by two mothers."],
    [16, "", "-", "character", "Makes friends with the impotent.", "conduct"],
    [17, "Su", "~", "learning wealth", "Rich in wisdom, well known, handsome and very righteous, but very unhappy and with little money."],
    [18, "Ma", "+", "character learning wealth", "Very brave and very wise, with comforts, vehicles, wealth and beauty."],
    [19, "Me", "+", "wealth work fame", "Skilled at making money, never beaten, steady, a ruler whose command is not broken."],
    [20, "Ju", "+", "learning fame", "A teacher of the sciences, famous, truthful, very handsome, respected and eloquent."],
    [21, "Ve", "+", "marriage wealth", "Spends life at play among fine partners, garlands, clothes, vehicles, ornaments and jewels."],
    [22, "Sa", "-", "family marriage wealth", "Without relatives, without the comfort of a partner, without means, poor, and disliked by people."],
  ] },
  { ch: 23, g: "Mo", signs: [CANCER], rows: [
    [23, "", "+", "fortune home learning work", "Blessed with good fortune, house and friends, knows astrology, is grateful, a king's minister and fair in dealing."],
    [23, "", "~", "travel home self", "Travels and lives away, driven by desire and a little mad, loves water and flowers, builds houses, gardens and wells, and has gains and losses in turn."],
    [24, "Su", "-", "work wealth", "A king's man without luck or money, who carries out hard work or letters, and may hold a fort."],
    [25, "Ma", "~", "character mother", "Brave, kind and skilled, but crippled in body, and brings misfortune on the mother.", "illness"],
    [26, "Me", "+", "learning work wealth marriage children", "Of full mind and sound policy, with money, spouse and children, a king's minister, and happy."],
    [27, "Ju", "+", "fame marriage character", "A ruler with a ruler's qualities, happy, well married, with good policy, modesty and valour."],
    [28, "Ve", "+", "wealth", "Has money, gold, clothes, jewels and partners, and is handsome."],
    [28, "Ve", "-", "marriage work", "Is a leader of courtesans.", "women"],
    [29, "Sa", "-", "wealth travel mother", "A wanderer, unhappy and poor, and unlucky for the mother."],
    [29, "Sa", "-", "character", "Fond of lies, sinful and low.", "conduct"],
  ] },
  { ch: 23, g: "Mo", signs: [LEO], rows: [
    [30, "", "~", "character self", "Big-boned, broad in face and neck, with small tawny eyes and thin hair; generous, sharp, brave, eats meat, and looks at everything gravely."],
    [30, "", "~", "mother marriage travel", "Obedient to the mother, loves forests, hills and towns, and dislikes women."],
    [30, "", "-", "children", "Has no son.", "loss"],
    [30, "", "-", "health", "Suffers from hunger and thirst, and from pains of the stomach and teeth.", "illness"],
    [31, "Su", "~", "fame character", "A rival to kings, of outstanding qualities and high position, brave and well known, but given to wrong."],
    [32, "Ma", "+", "work wealth marriage children", "An army commander, fierce, with a fine spouse, children, money and vehicles, and among the best of men."],
    [33, "Me", "~", "wealth marriage", "Soft and graceful in nature, ruled by women and serving them, with money, comfort and pleasures."],
    [34, "Ju", "+", "family learning fame", "Nobly born, a credit to the family, widely learned, rich in qualities, and like a king."],
    [35, "Ve", "~", "marriage wealth learning", "Has a partner and wealth, is wise and skilled in love, and serves women."],
    [35, "Ve", "-", "health", "Is sickly.", "illness"],
    [36, "Sa", "-", "wealth work marriage", "A farmer without money, untruthful, keeper of a fort, without the comfort of a partner, and small in standing."],
  ] },
  { ch: 23, g: "Mo", signs: [VIRGO], rows: [
    [37, "", "+", "self learning character", "Long-armed, graceful, with fine teeth, eyes and ears; learned, a teacher, kind in speech, truthful and pure, steady and merciful to living things."],
    [37, "", "~", "children travel marriage", "Delights in foreign lands, is patient and fortunate, fond of women, and has mostly daughters."],
    [38, "Su", "~", "work fame marriage", "Keeps the king's treasury, famous, true to his word, notable in work, but without a spouse."],
    [39, "Ma", "~", "learning wealth mother", "A master of crafts, famous, rich, trained and steady, but unlucky for the mother."],
    [40, "Me", "+", "learning rivals", "Knows astrology and poetry, wins every dispute and quarrel, and is exceedingly skilled."],
    [41, "Ju", "+", "family work wealth", "Rich in relatives, happy, does the king's work, keeps his word, and has wealth."],
    [42, "Ve", "+", "wealth", "Rich, enjoys ornaments of every kind, and is always strong and glad."],
    [42, "Ve", "~", "marriage", "Has many wives.", "women"],
    [43, "Sa", "-", "mind wealth mother", "Weak of memory, poor, unhappy, without a mother, ruled by women, and supported by a woman's money."],
  ] },
  { ch: 23, g: "Mo", signs: [LIBRA], rows: [
    [44, "", "+", "wealth character work", "Rich in cattle, land and money of many kinds, pure, knows how to act boldly, devoted to gods and priests, and helpful to relatives."],
    [44, "", "~", "self marriage work", "High-nosed and long-eyed, thin in face and body, married more than once, gives way to women, and is set on buying and storing grain."],
    [45, "Su", "-", "wealth fame children", "Without money, a wanderer, humiliated, cut off from pleasures, without children or strength."],
    [45, "Su", "-", "health", "Is diseased.", "illness"],
    [46, "Ma", "~", "mind health", "Sharp and intelligent, with perfumes and garlands, but has eye trouble."],
    [46, "Ma", "-", "character", "A thief, petty, and attached to other people's wives.", "conduct"],
    [47, "Me", "+", "learning wealth fame", "Accomplished in the arts, with plenty of money and grain, good speech and learning, and known through the country."],
    [48, "Ju", "+", "fame work", "Honoured everywhere, and skilled in buying and selling jewels and other goods."],
    [49, "Ve", "+", "health wealth learning", "Graceful, free of illness, well liked, full in body, rich and wise, and knows many ways to an end."],
    [50, "Sa", "~", "wealth mother", "Rich, kind in speech, with vehicles, given to pleasure yet unhappy, and good to the mother."],
  ] },
  { ch: 23, g: "Mo", signs: [SCORPIO], rows: [
    [51, "", "~", "self work wealth", "Round in thigh and shin, hard of body, with fine eyes, a broad belly and head; well off, eager for work, very able and fierce."],
    [51, "", "-", "character", "Greedy, without faith, cruel in acts, a thief, heedless, and after other people's wives.", "conduct"],
    [51, "", "-", "wealth family", "Has no relatives, and loses money to the king.", "loss"],
    [51, "", "-", "health", "Is sickly in childhood, with a damaged chin and nails.", "illness"],
    [52, "Su", "~", "wealth learning", "Disliked by people, clever, a wanderer, rich, but without happiness."],
    [53, "Ma", "+", "fame rivals wealth", "Of matchless firmness, the equal of a king, wealthy, brave, unbeaten in battle, and a great eater."],
    [54, "Me", "~", "character learning children", "Not clever, harsh in speech but able to reason, makes false things, knows song, and is parent of twins."],
    [55, "Ju", "~", "work wealth self", "Devoted to work, wealthy and handsome, but disliked by people."],
    [56, "Ve", "~", "wealth marriage", "Very proud, very well liked, with money, vehicles and pleasures; his strength is wasted by women."],
    [57, "Sa", "-", "wealth character", "A miser, poor and untruthful."],
    [57, "Sa", "-", "children health", "Is diseased, and has low children.", "illness"],
  ] },
  { ch: 23, g: "Mo", signs: [SAGITTARIUS], rows: [
    [58, "", "+", "character learning family", "An eloquent speaker, skilled in crafts, brave, very strong, fond of relatives, grateful, self-assured, and keeps secrets."],
    [58, "", "~", "self home", "Stooped, round-eyed, broad in chest and waist, stout-armed, long in neck and shoulder, thick-lipped, strong in bone; lives by the water."],
    [59, "Su", "+", "fame wealth", "A ruler, rich, brave, famous for manliness, with matchless comforts and vehicles."],
    [60, "Ma", "+", "work wealth fame", "An army commander, wealthy, well liked, famous for manliness, with the best of servants."],
    [61, "Me", "+", "learning work", "Has many servants, is skilled in astrology, crafts and trades, and teaches naked ascetics or dancers."],
    [62, "Ju", "+", "self work wealth", "Of matchless body, a king's minister, with money, virtue and happiness."],
    [63, "Ve", "+", "children wealth marriage", "Happy, very graceful and well liked, with children, money and love, good friends and a good spouse."],
    [64, "Sa", "+", "learning character work", "Kind in speech, widely learned, truthful, gentle, nobly born, and a king's man."],
  ] },
  { ch: 23, g: "Mo", signs: [CAPRICORN], rows: [
    [65, "", "+", "learning character fame", "Knows song, serves truth and duty, is famous, slow to anger and a true poet."],
    [65, "", "~", "self health", "Afraid of the cold, tall, large-headed with fine eyes, a thin body, long neck and ears; driven by desire, short of energy, and very greedy."],
    [65, "", "-", "character", "Without pity or shame, and attached to the wife of a teacher or elder.", "conduct"],
    [66, "Su", "-", "wealth work", "Poor, unhappy, a wanderer, busy with other people's work, unclean, but with a mind for crafts."],
    [67, "Ma", "+", "wealth character", "Very wealthy, very generous, well liked, with money and vehicles, and fierce."],
    [68, "Me", "-", "learning marriage wealth", "Foolish, lives away from home, without a partner, restless, sharp, unhappy and without money."],
    [69, "Ju", "+", "fame marriage children", "A ruler of matchless valour with a ruler's qualities, and with many friends, children and a large household."],
    [70, "Ve", "~", "wealth", "Has money, ornaments, vehicles, garlands and fine partners, but is reproached, and has no children."],
    [71, "Sa", "-", "character wealth", "Lazy, unclean and restless with desire, though rich."],
    [71, "Sa", "-", "marriage character", "Goes to other people's wives, and is untruthful.", "conduct"],
  ] },
  { ch: 23, g: "Mo", signs: [AQUARIUS], rows: [
    [72, "", "-", "self wealth", "High-nosed, dry in body, broad in hands, feet, face and waist, large-headed; has craft and learning, but is unhappy and poor."],
    [72, "", "-", "character", "Given to drink, hostile to good people, without principle, deceitful, lazy and badly behaved.", "conduct"],
    [72, "", "-", "children", "Fathers another man's child.", "birth"],
    [73, "Su", "~", "work character", "Brave, of kingly looks, righteous and a farmer, but very unclean."],
    [74, "Ma", "-", "family wealth work", "Very truthful, but loses mother, elders and money, lazy, uneven, and busy with other people's work.", "loss"],
    [75, "Me", "+", "learning marriage", "Skilled in serving and entertaining, knows music, is dear to women, and has modest means and comfort."],
    [76, "Ju", "+", "wealth home character", "Enjoys villages, fields, orchards, fine houses and partners; noble and good."],
    [77, "Ve", "-", "children family", "Without children or friends, timid, blamed by teachers, and with little comfort."],
    [77, "Ve", "-", "character marriage", "Low and sinful, with a bad wife.", "women"],
    [78, "Sa", "+", "wealth home", "Rich, with a share of land and houses, but unclean, with long nails and hair."],
    [78, "Sa", "-", "character", "Deceitful, without principle, and after other people's wives.", "conduct"],
  ] },
  { ch: 23, g: "Mo", signs: [PISCES], rows: [
    [79, "", "+", "work learning character", "Rises by craft, skilled at beating enemies, knows the sciences and song, handsome, righteous, good-natured and generous."],
    [79, "", "+", "wealth work marriage", "Serves the king, comes upon stores of wealth, is happy and large-headed, fond of sea travel, a little angry, and gives way to women."],
    [80, "Su", "+", "wealth work marriage", "Of strong desires, happy, an army commander, rich, with a cheerful spouse."],
    [81, "Ma", "-", "fame character", "Brave, but humiliated, unhappy and given to wrong."],
    [81, "Ma", "-", "birth mother", "Is born of an unchaste mother.", "birth"],
    [82, "Me", "+", "fame wealth", "A ruler, extremely happy, surrounded by fine women, and compliant."],
    [83, "Ju", "+", "fame wealth", "Graceful, first among district heads, very rich and delicate, with many women around."],
    [84, "Ve", "+", "character learning marriage", "Well behaved, loving, devoted to dance, instruments and song, and steals women's hearts."],
    [85, "Sa", "-", "mother marriage children", "Crippled, a grief to the mother, sick with desire, without children, spouse or sense.", "loss"],
    [85, "Sa", "-", "marriage", "Is attached to low and ugly women.", "women"],
  ] },
];

/** Chapter 24: the navamsha the Moon holds, by its lord, and who looks at the Moon. */
const MOON_NAVAMSHA: Block[] = [
  { ch: 24, g: "Mo", signs: OF.Ma, nav: true, rows: [
    [1, "Ma", "~", "character", "Fierce, and cuts others down."],
    [1, "Sa", "-", "character", "Full of tricks, and a deceiver.", "conduct"],
    [2, "Su", "+", "work character", "Brave; puts down thieves, or serves as a guard."],
    [2, "Ju", "+", "fame learning", "Rules over people, is famous, and is honoured by the learned."],
    [3, "Ve", "+", "work wealth marriage", "A king's minister, wealthy, fond of partners and perfumes."],
    [3, "Me", "~", "character", "Quick and restless."],
  ] },
  { ch: 24, g: "Mo", signs: OF.Ve, nav: true, rows: [
    [4, "Ve", "+", "wealth marriage", "Has partners, clothes, food, drink, money and comfort."],
    [4, "Me", "+", "learning", "Knows the musical instruments, and is devoted to dance and song."],
    [5, "Ju", "+", "learning work", "First among poets, versed in statecraft, and a king's minister."],
    [5, "Ma", "~", "marriage work", "Driven by desire, with many servants."],
    [5, "Ma", "-", "marriage character", "Has an eye for other people's wives.", "conduct"],
    [6, "Su", "~", "learning character", "Very foolish but kind in speech, and always fond of food and drink."],
    [6, "Sa", "~", "work", "Has the skills of a carpenter."],
  ] },
  { ch: 24, g: "Mo", signs: OF.Me, nav: true, rows: [
    [7, "Me", "+", "learning work", "A master of crafts and a poet."],
    [7, "Ve", "+", "learning", "Broad in body, knows song, and is rich in good words."],
    [8, "Ju", "+", "work fame", "A king's minister, rich in qualities, well settled and handsome."],
    [8, "Ma", "~", "rivals", "Skilled in dispute, and fearsome."],
    [8, "Ma", "-", "character", "A great thief.", "conduct"],
    [9, "Sa", "+", "learning work", "Has a mind for the sciences and poetry, is wise, and works at a craft."],
    [9, "Su", "+", "fame work", "Appears on the stage or in the ring, and is famous."],
  ] },
  { ch: 24, g: "Mo", signs: OF.Mo, nav: true, rows: [
    [10, "Su", "~", "self health", "Thin in body, but sound and unhurt."],
    [10, "Ma", "~", "wealth character", "Skilled in guarding other people's money, and very greedy."],
    [11, "Sa", "-", "rivals", "Does what should not be done, and suffers from violence, prison and disputes.", "loss"],
    [11, "Ve", "-", "marriage", "Is disliked by women, or is like one who is neither man nor woman.", "conduct"],
    [12, "Ju", "+", "work fame", "A king's minister, or a king."],
    [12, "Me", "-", "character travel", "Sleeps a great deal, is always on the road, and does wrong."],
  ] },
  { ch: 24, g: "Mo", signs: OF.Su, nav: true, rows: [
    [13, "Su", "~", "fame wealth", "Hot-tempered, but gains fame and wealth."],
    [13, "Sa", "-", "character", "Sinful, merciless, a killer of living things.", "conduct"],
    [14, "Ma", "+", "wealth fame", "Rich in gold, famous, honoured by the king, and very fierce."],
    [14, "Ju", "+", "work fame", "An army commander, or a king."],
    [15, "Ve", "-", "children", "Longs for a child, or loses one.", "death"],
    [15, "Me", "+", "learning wealth", "Reads fate by the stars, loves the old histories, and comes upon treasure."],
  ] },
  { ch: 24, g: "Mo", signs: OF.Ju, nav: true, rows: [
    [16, "Ju", "+", "fame", "Clear and open, a king's favourite, and widely famous."],
    [16, "Ve", "+", "marriage", "Rich in the pleasures of love."],
    [17, "Me", "+", "work character", "Makes people laugh, is liked by the king, and leads an army."],
    [17, "Ma", "+", "work fame", "A master of weapons, known everywhere."],
    [18, "Su", "~", "fame", "A person of authority, yet known for many faults."],
    [18, "Sa", "-", "fame character", "Old in ways, low, and set aside by the strong."],
  ] },
  { ch: 24, g: "Mo", signs: OF.Sa, nav: true, rows: [
    [19, "Sa", "-", "children health", "A miser; sick, or loses a child.", "death"],
    [19, "Su", "-", "children health", "Has few children, is beset by illness, and is ill-formed.", "illness"],
    [20, "Ma", "+", "wealth", "The equal of a king, rich and comfortable, but unlucky with women."],
    [20, "Ve", "-", "marriage", "Uneven in conduct and slighted by women, yet steady."],
    [21, "Me", "-", "character", "Given to wrong, and bad in conduct.", "conduct"],
    [21, "Ju", "~", "work", "Devoted to his own work, but does not rise high."],
  ] },
];

const MARS: Block[] = [
  { ch: 25, g: "Ma", signs: [ARIES], rows: [
    [1, "", "+", "character work fame", "Full of fire, truthful and brave; a ruler, or praised in battle; daring in work, and head of an army, town, village or group."],
    [2, "", "+", "wealth character", "Impetuous and generous, rich in cattle, goats and grain, fierce, and fond of many women."],
  ] },
  { ch: 25, g: "Ma", signs: [TAURUS], rows: [
    [3, "", "-", "wealth children fame", "Talks a great deal, has little money and few children, is disliked, supports many people, and is not to be relied on."],
    [3, "", "-", "marriage character", "Leads good women astray.", "women"],
    [4, "", "-", "family character", "Wild in dress and play, often speaks ill, is devoted to music, and is hostile to relatives."],
    [4, "", "-", "family character", "Sinful, and the undoing of his family.", "conduct"],
  ] },
  { ch: 25, g: "Ma", signs: [GEMINI], rows: [
    [5, "", "+", "learning travel self", "Handsome, bears hardship, widely learned, skilled in poetry and many crafts and arts, and often abroad."],
    [6, "", "+", "character children work", "Righteous, skilled of mind, kind to children and friends, and busy in many works."],
  ] },
  { ch: 25, g: "Ma", signs: [CANCER], rows: [
    [7, "", "~", "home wealth", "Lives and eats in other people's houses, earns by farming, and in childhood longs for the food and clothes of kings."],
    [7, "", "-", "health", "Suffers from a defect of body and from illness.", "illness"],
    [8, "", "~", "wealth health", "Grows rich through water; again and again rises and again suffers; soft, and in everything dejected."],
  ] },
  { ch: 25, g: "Ma", signs: [LEO], rows: [
    [9, "", "~", "character home wealth", "Impatient, fierce and brave, takes charge of other people's money and children, and likes forests, cattle stations and meat."],
    [9, "", "-", "marriage", "The first wife dies.", "death"],
    [10, "", "~", "work character", "Kills snakes and wild animals, is full of courage, ready for work and well built, but gains no fruit of good deeds."],
    [10, "", "-", "children", "Has no son.", "loss"],
  ] },
  { ch: 25, g: "Ma", signs: [VIRGO], rows: [
    [11, "", "+", "fame wealth learning", "Honoured by good people, very rich, fond of love and song, gentle, kind in speech and learned, with many expenses and little valour."],
    [12, "", "+", "learning character", "Knows scripture, law and duty, has many crafts, likes bathing and perfumes, is handsome, and is afraid of enemies."],
  ] },
  { ch: 25, g: "Ma", signs: [LIBRA], rows: [
    [13, "", "~", "travel work character", "Always on the road, talks of poor trade, boastful, well liked, with few people of his own, eager to fight, and uses what belongs to others."],
    [13, "", "-", "health", "Has a defective limb.", "illness"],
    [14, "", "+", "marriage family", "Pleasing to women, elders and friends."],
    [14, "", "-", "marriage", "The first wife is lost.", "loss"],
    [14, "", "-", "wealth", "Loses money among liquor sellers and courtesans.", "women"],
  ] },
  { ch: 25, g: "Ma", signs: [SCORPIO], rows: [
    [15, "", "~", "work rivals", "Given to trade, skilled in action, and eager for war."],
    [15, "", "-", "character", "Head of a band of thieves, very sinful, with many offences, and treacherous in enmity.", "conduct"],
    [16, "", "~", "home marriage children", "Has land, children and a spouse."],
    [16, "", "-", "character", "Bent on treachery, killing and harm, and an informer.", "conduct"],
    [16, "", "-", "health", "Suffers from poison, fire, weapons and wounds.", "illness"],
  ] },
  { ch: 25, g: "Ma", signs: [SAGITTARIUS], rows: [
    [17, "", "~", "work character", "Fights from chariot, elephant and on foot against the enemy's army; harsh in speech, deceitful, and dependent on others."],
    [17, "", "-", "health", "Is thin from many wounds.", "illness"],
    [18, "", "~", "work wealth", "Finds comfort by great labour, loses comfort and money through anger, and is not attached to his elders."],
  ] },
  { ch: 25, g: "Ma", signs: [CAPRICORN], rows: [
    [19, "", "+", "wealth fame work", "Blessed, gathers wealth, has comforts and pleasures, is at ease, of the best mind and famous; an army commander or a king."],
    [20, "", "+", "marriage rivals work", "Has a good spouse, wins in battle, lives in the land of his own people, is independent, a protector, and of good conduct."],
  ] },
  { ch: 25, g: "Ma", signs: [AQUARIUS], rows: [
    [21, "", "-", "character wealth", "Without modesty or courage, old in looks, and loses money through envy, spite and lies."],
    [21, "", "-", "longevity", "Meets a bad end at death.", "death"],
    [22, "", "-", "wealth self", "Hairy, badly dressed and unlucky, loses money at gambling, earns a living with pain, and likes drink."],
    [22, "", "-", "health", "Is ill-formed.", "illness"],
  ] },
  { ch: 25, g: "Ma", signs: [PISCES], rows: [
    [23, "", "-", "children family wealth", "Has few children, lives away from home, is humbled by relatives, loses everything through trickery and cheating, and is dejected."],
    [23, "", "-", "health", "Suffers from illness.", "illness"],
    [24, "", "~", "character learning fame", "Crooked, sharp in grief, scornful of elders and priests, always short of something, yet knowing, fond of praise and famous."],
  ] },
  { ch: 25, g: "Ma", signs: OF.Ma, rows: [
    [25, "Su", "+", "wealth marriage children work", "Has money, spouse and children; a king's minister, a judge or commander, famous, a generous ruler."],
    [26, "Mo", "-", "mother family health", "Without a mother, without friends, disliked by his own people, wounded in body, jealous, and fond of girls.", "loss"],
    [27, "Me", "-", "character", "Skilled at taking other people's money, untruthful, devoted to desire, and disliked.", "conduct"],
    [27, "Me", "-", "marriage", "Is partner to a courtesan.", "women"],
    [28, "Ju", "+", "father mother wealth learning", "Wise, pleasant, well liked, dear to mother and father, rich, and a matchless master."],
    [29, "Ve", "~", "marriage wealth", "Gains money through a woman, more than once."],
    [29, "Ve", "-", "marriage", "Is put in prison on account of a woman.", "loss"],
    [30, "Sa", "~", "rivals family", "Puts down thieves and is brave, but weak in power and abandoned by his own people."],
    [30, "Sa", "-", "marriage", "Is partner to another man's wife.", "conduct"],
  ] },
  { ch: 25, g: "Ma", signs: OF.Ve, rows: [
    [31, "Su", "~", "home marriage rivals", "Delights in forests and hills, is disliked by women, has many enemies, and is fierce in dress and steady."],
    [32, "Mo", "~", "mother marriage", "Not good for the mother, uneven, afraid of battle, and dear to women."],
    [32, "Mo", "~", "marriage", "Has many wives.", "women"],
    [33, "Me", "~", "learning children wealth", "Fond of quarrels but gentle in speech and body, learned in the sciences, with few children and little money."],
    [34, "Ju", "+", "learning family fortune", "Knows instruments and song, has good fortune, is dear to relatives, and prospers."],
    [35, "Ve", "+", "work fame", "A king's minister and favourite, an army commander, of famous name, and happy."],
    [36, "Sa", "+", "fame wealth learning", "Happy, famous, rich, learned, with friends and family around; head of a guild, town or village."],
  ] },
  { ch: 25, g: "Ma", signs: OF.Me, rows: [
    [37, "Su", "+", "learning wealth character", "Has learning, money and valour, loves hills, forests and forts, and is full of courage."],
    [38, "Mo", "+", "work marriage", "Guards the women's quarters or keeps the king's house, has a young spouse, is modest and very well liked."],
    [39, "Me", "~", "learning work", "Skilled in writing, arithmetic and poetry, talks much with sweet untruths, serves as an envoy, and bears many pains."],
    [40, "Ju", "+", "work travel", "The king's own man, known to all, goes abroad as an envoy, is skilled in every work, and leads."],
    [41, "Ve", "+", "wealth marriage", "Does the work of women, prospers and is well liked, and enjoys fine clothes and food."],
    [42, "Sa", "-", "work wealth", "Spends life among mines, hills and forts, farms, is very brave, but very unhappy, unclean and without wealth."],
  ] },
  { ch: 25, g: "Ma", signs: [CANCER], rows: [
    [43, "Su", "+", "work character", "Full of fire, steady, a judge or commander."],
    [43, "Su", "-", "health", "Suffers from disorders of bile.", "illness"],
    [44, "Mo", "-", "health character", "Is tormented by many diseases, ill-formed, low in conduct and full of grief.", "illness"],
    [45, "Me", "-", "family character", "Unclean, bad in conduct and shameless, with a small family, and cast out by his own people.", "conduct"],
    [46, "Ju", "+", "fame work learning", "Famous, a king's minister, learned, generous and blessed, but without pleasures."],
    [47, "Ve", "-", "marriage wealth", "Made anxious by attachment to women, humbled by the wrongs they do, and his money is lost."],
    [48, "Sa", "~", "travel wealth self", "Travels by water, is without money, but has the graceful manner of a king and is always handsome."],
  ] },
  { ch: 25, g: "Ma", signs: [LEO], rows: [
    [49, "Su", "+", "family character", "Helpful to those who bow to him, with friends and family around, fierce, and roams cattle stations, forests and hills."],
    [50, "Mo", "~", "mother fame", "Intelligent, hard of body, widely famous and sought by women, but not good for the mother."],
    [51, "Me", "~", "learning character", "Knows many crafts, loves poetry and the arts, is very skilled, but greedy and uneven in conduct."],
    [52, "Ju", "+", "work learning", "Stands close to the king, a teacher, pure in mind, an army commander."],
    [53, "Ve", "+", "marriage self", "Enjoys love in many forms, is liked by women, always young, and cheerful."],
    [54, "Sa", "-", "wealth home", "Old in looks, without means, drifts from house to house, and is unhappy."],
  ] },
  { ch: 25, g: "Ma", signs: OF.Ju, rows: [
    [55, "Su", "+", "fame home", "Honoured by the world and well liked, finds a home in forests, hills and forts, and is hard-hearted."],
    [56, "Mo", "~", "learning rivals", "Wise and learned, but quarrelsome and always at odds with the ruler."],
    [56, "Mo", "-", "health", "Is crippled.", "illness"],
    [57, "Me", "+", "learning work", "Intelligent, very skilled, a master of crafts, and thoroughly learned."],
    [58, "Ju", "~", "wealth rivals marriage", "Rich, safe from enemies, devoted to exercise, but without a spouse or comfort."],
    [59, "Ve", "+", "marriage wealth", "Very dear to young women, with ornaments of many kinds, generous, given to pleasure, and well liked."],
    [60, "Sa", "-", "self travel", "Generous, but ill-built, cruel in battle, a wanderer without a grain of comfort, and follows another faith."],
  ] },
  { ch: 25, g: "Ma", signs: OF.Sa, rows: [
    [61, "Su", "+", "wealth marriage children", "Very dark and brave, with spouse, children and wealth in plenty, and very sharp."],
    [62, "Mo", "~", "wealth mother", "Rich, generous, with ornaments, but restless, unsteady in friendship, and harmful to the mother."],
    [63, "Me", "-", "wealth character", "Gentle in going, but poor, never content, without courage, tricky and unrighteous."],
    [64, "Ju", "+", "fame longevity family", "Good-looking, with a ruler's qualities, steady in what he starts, long-lived, and blessed with relatives."],
    [65, "Ve", "~", "wealth marriage", "Has pleasures of many kinds, is rich, devoted to the care of women, and fond of quarrels."],
    [66, "Sa", "~", "fame wealth children", "A ruler, very rich, wise and skilled in war, with many children, but disliked by women and without comfort."],
  ] },
];

const MERCURY: Block[] = [
  { ch: 26, g: "Me", signs: [ARIES], rows: [
    [1, "", "~", "learning character self", "Fond of strife, a knower and teacher, thin, devoted to music, dance and love, skilled in writing, untruthful, and dear to rakes and rogues."],
    [2, "", "-", "wealth character", "Eats much, loses what was earned with great toil, and is now unsteady, now firm."],
    [2, "", "-", "wealth character", "Makes false things, cheats, and has many debts and spells of prison.", "loss"],
  ] },
  { ch: 26, g: "Me", signs: [TAURUS], rows: [
    [3, "", "+", "learning fame character", "Able, bold, generous and famous, knows scripture and science, likes exercise, clothes, ornaments and garlands, and is steady by nature."],
    [4, "", "+", "wealth marriage", "Has wealth and a spouse, speaks kindly and pleasantly, is heeded, and is given to music, humour and love."],
  ] },
  { ch: 26, g: "Me", signs: [GEMINI], rows: [
    [5, "", "~", "wealth character marriage", "Well dressed, kind in speech, known for wealth, boastful and proud, gives up comfort, has little taste for love, and loves dispute."],
    [5, "", "~", "marriage children", "Has children by two wives.", "women"],
    [6, "", "+", "learning children", "Knows scripture, rites and arts, a poet, independent, well liked, generous, active, with many children and friends."],
  ] },
  { ch: 26, g: "Me", signs: [CANCER], rows: [
    [7, "", "~", "learning travel family", "Wise, fond of foreign lands, in love with love and song, restless, talks a great deal, and quarrels with his own relatives."],
    [8, "", "~", "fame work wealth", "A good poet, busy in many works, known through the family's name, but loses money through the hatred of women and behaves badly."],
  ] },
  { ch: 26, g: "Me", signs: [LEO], rows: [
    [9, "", "~", "learning wealth fame", "Known in the world and rich, but without learning or art, untruthful, weak of memory and short of courage."],
    [9, "", "-", "siblings", "Is the destruction of his brothers.", "death"],
    [10, "", "-", "work marriage children family", "Unlucky with women, independent, in lowly work and service, without children, at odds with his own family, yet pleasing to people."],
  ] },
  { ch: 26, g: "Me", signs: [VIRGO], rows: [
    [11, "", "+", "learning character", "Loves righteousness, eloquent and clever, knows writing and poetry, devoted to science and crafts, sweet-natured, with little strength in love."],
    [12, "", "+", "fame character", "First and honoured among friends, full of courtesy and debate, famous for his qualities, generous and strong."],
  ] },
  { ch: 26, g: "Me", signs: [LIBRA], rows: [
    [13, "", "+", "work wealth learning", "Fond of crafts and debate, clever in speech, spends as he likes, trades in many directions, and honours priests, guests, gods and elders."],
    [14, "", "~", "character fame", "Well regarded and devout, but skilled at feigned attentions, deceitful, and quick both to anger and to forgive."],
  ] },
  { ch: 26, g: "Me", signs: [SCORPIO], rows: [
    [15, "", "-", "character", "Beset by toil, grief and harm, foolish, greedy and hostile to good people, without principle or shame.", "conduct"],
    [15, "", "-", "marriage", "Keeps company with wicked women.", "women"],
    [16, "", "-", "character wealth", "Harsh in punishment, fraudulent, held back in hateful works, in debt, with a taste for low things, and takes what is not his.", "conduct"],
  ] },
  { ch: 26, g: "Me", signs: [SAGITTARIUS], rows: [
    [17, "", "+", "fame learning work", "Known for generous qualities, has learning, scripture, valour and good conduct; a minister or family priest, chief of the family, a great man."],
    [18, "", "+", "learning character", "Devoted to rites and teaching, intelligent, eloquent, true to vows, generous, and skilled in writing."],
  ] },
  { ch: 26, g: "Me", signs: [CAPRICORN], rows: [
    [19, "", "-", "work character", "Foolish, does other people's work, lacks the merits of the family, is beset by many sorrows, and given to sleep and wandering."],
    [19, "", "-", "character", "Low and impotent.", "conduct"],
    [20, "", "-", "family character", "A tale-bearer, untrue in acts, left by relatives, unsettled, unclean, shaken by fear and harsh."],
  ] },
  { ch: 26, g: "Me", signs: [AQUARIUS], rows: [
    [21, "", "-", "character fame", "Busy in talk, thought and work, but scatters virtue and money, leaves duties undone, and is humbled by others, unclean and ignorant."],
    [22, "", "-", "marriage character", "Without pleasures, poor in speech, very unlucky, very timid, unclean, and ruled by others; at war with his spouse."],
    [22, "", "-", "health", "Is impotent.", "conduct"],
  ] },
  { ch: 26, g: "Me", signs: [PISCES], rows: [
    [23, "", "~", "character marriage travel", "Devoted to good conduct and cleanliness, lives abroad, has a good spouse, does good work, is liked by good people, and follows another faith."],
    [23, "", "-", "children wealth", "Has no children, and is poor.", "loss"],
    [24, "", "~", "work learning wealth", "Skilled at needlework and the like, without science, scripture or art, able at gathering other people's money but poor himself."],
  ] },
  { ch: 26, g: "Me", signs: OF.Ma, rows: [
    [25, "Su", "+", "character fame family", "Truthful, rich in comfort, honoured by the king, and patient with relatives."],
    [26, "Mo", "~", "marriage work", "Charms young women, serves others a great deal, and is very unclean and low in conduct."],
    [27, "Ma", "~", "wealth work learning", "Learned and good in speech, very rich, a king's favourite and brave, but fond of untruth and quarrels."],
    [28, "Ju", "~", "wealth self", "Happy, smooth-bodied, with much hair, very rich, gives orders, and does wrong."],
    [29, "Ve", "+", "work fame marriage", "Does the king's work, well liked, a leader of groups and towns, clever in speech, trusted, and happily partnered."],
    [30, "Sa", "-", "family character", "Very unhappy, fierce, given to violence, and always without his own family."],
  ] },
  { ch: 26, g: "Me", signs: OF.Ve, rows: [
    [31, "Su", "-", "wealth health fame", "Pained by poverty and sorrow, diseased, serves others, and is scorned by people.", "illness"],
    [32, "Mo", "+", "wealth health work", "Trusted, rich, firm in devotion, free of illness, steady in family, famous, and a king's minister."],
    [33, "Ma", "-", "health rivals", "Beset by diseases and enemies, in pain, insulted by the king, and shut out of every land.", "loss"],
    [34, "Ju", "+", "fame learning", "Wise, heeded by all, famous, and leader of a country, town or guild."],
    [35, "Ve", "+", "marriage wealth", "Well liked, graceful and happy, enjoys clothes and ornaments, and steals the hearts of young women."],
    [36, "Sa", "-", "family health", "Unhappy, grieving over relatives, ill, full of misfortunes, and unclean.", "loss"],
  ] },
  { ch: 26, g: "Me", signs: OF.Me, rows: [
    [37, "Su", "+", "fame character", "Speaks the truth sweetly, a king's favourite, a master, graceful, and loved by the world."],
    [38, "Mo", "+", "learning work", "Very sweet, too talkative and fond of quarrels, but devoted to learning, firm, and good in every work."],
    [39, "Ma", "~", "learning work", "Brilliant of mind, a king's servant and very dear, but unclean, with scars on the body."],
    [40, "Ju", "+", "work wealth", "A king's minister and the foremost of them, handsome, generous, with wealth and attendants, and brave."],
    [41, "Ve", "~", "work learning", "Wise, a king's servant, an envoy or a keeper of treaties."],
    [41, "Ve", "-", "marriage", "Is attached to low women.", "women"],
    [42, "Sa", "+", "work wealth", "Always up and doing, modest, succeeds in what he starts, and is rich in possessions."],
  ] },
  { ch: 26, g: "Me", signs: [CANCER], rows: [
    [43, "Su", "~", "work", "A washerman, a maker of garlands, a builder of houses or a worker in gems."],
    [44, "Mo", "-", "marriage health", "Loses strength through women, suffers in body on their account, and is without comfort."],
    [45, "Ma", "-", "learning character", "Of little learning, far too talkative, and kind only in speech."],
    [45, "Ma", "-", "character", "Loves lies, makes forgeries, and steals.", "conduct"],
    [46, "Ju", "+", "learning fortune work", "Intelligent, very dear, fortunate, a favourite of kings, and thorough master of learning."],
    [47, "Ve", "+", "self learning", "As handsome as the god of love, kind in speech, versed in song and instruments, well liked and graceful."],
    [48, "Sa", "-", "character siblings", "Fond of show and wrongdoing, goes to prison, has no merits, and is disliked by brothers and teachers.", "loss"],
  ] },
  { ch: 26, g: "Me", signs: [LEO], rows: [
    [49, "Su", "-", "character wealth", "Jealous, rich in money and qualities, but violent, petty, of unsteady fortune, and shameless."],
    [50, "Mo", "+", "self learning wealth", "Handsome, very clever, devoted to poetry, the arts, song and dance, rich, and good in conduct and dress."],
    [51, "Ma", "-", "health character", "In pain, scarred and uneven in body, neither clever nor graceful.", "illness"],
    [51, "Ma", "-", "character", "Low, and impotent.", "conduct"],
    [52, "Ju", "+", "learning fame wealth", "Delicate, very wise, a master of speech, very famous, with attendants and vehicles."],
    [53, "Ve", "+", "self work wealth", "Of outstanding beauty, graceful, kind in speech, rich in vehicles, very steady, a minister or a ruler."],
    [54, "Sa", "-", "self", "Long-limbed, rough, plain, strong-smelling with sweat, very unhappy and without comfort."],
  ] },
  { ch: 26, g: "Me", signs: OF.Ju, rows: [
    [55, "Su", "-", "health", "Brave and calm, but sick, with disease of the urine and the stone.", "illness"],
    [56, "Mo", "+", "work wealth", "A writer, very delicate, trusted and esteemed, with comforts and great wealth."],
    [57, "Ma", "~", "work", "A scribe, or chief over guilds, hired men, towns, or even thieves and forest people."],
    [58, "Ju", "+", "learning work", "Of good memory, mind and family, handsome, nobly learned, a king's minister, keeper of the treasury or scribe."],
    [59, "Ve", "+", "learning wealth work", "Teaches girls and boys to write, is rich, delicate and brave."],
    [60, "Sa", "-", "work character", "Keeps to forts and forests, eats much, behaves badly, is very unclean, and fails in every work."],
  ] },
  { ch: 26, g: "Me", signs: OF.Sa, rows: [
    [61, "Su", "~", "self fame", "A wrestler, very strong, a great eater, hard-hearted but kind in speech, and famous."],
    [62, "Mo", "+", "wealth work", "Lives by water and prospers, or deals in flowers, liquor and roots; timid in looks and slow to move."],
    [63, "Ma", "~", "character", "Quick in speech but very gentle, bashful, lazy and slow, yet a source of comfort."],
    [64, "Ju", "+", "wealth fame", "Rich in money and grain, honoured by village, town and guild, happy and famous."],
    [65, "Ve", "-", "marriage learning children", "Plain, short of sense, ruled by desire, with very many children and a partner of low ways."],
    [66, "Sa", "-", "wealth work", "Does wrong, is very poor, a labourer, very unhappy and dejected."],
  ] },
];

const JUPITER: Block[] = [
  { ch: 27, g: "Ju", signs: [ARIES], rows: [
    [1, "", "+", "learning wealth children work", "Gifted in debate, earns jewels and ornaments by effort, has courage, children, money and strength, is bold, and known for his work."],
    [2, "", "~", "rivals wealth character", "Vigorous, with many enemies, heavy expenses and scars on the body; fierce, and a commander who punishes hard."],
  ] },
  { ch: 27, g: "Ju", signs: [TAURUS], rows: [
    [3, "", "+", "marriage wealth character", "Full and broad of body, handsome, devoted to gods, priests and cows, faithful to his own spouse, rich, with good dress, farms and cattle."],
    [4, "", "+", "learning wealth work", "Has good things and ornaments, is distinguished in speech and mind, politic, modest, and skilled in the practice of medicine."],
  ] },
  { ch: 27, g: "Ju", signs: [GEMINI], rows: [
    [5, "", "+", "learning wealth character", "Has wealth laid by, is highly intelligent, expert in science, fine-eyed, eloquent, courteous, skilled and righteous."],
    [6, "", "+", "fame learning", "Honoured by elders and relatives, wins a good name at auspicious rites, is devoted to ritual, and is a true poet."],
  ] },
  { ch: 27, g: "Ju", signs: [CANCER], rows: [
    [7, "", "+", "learning wealth fame", "Learned, handsome, wise, loves righteousness, good-natured, very strong and famous, lord of much grain, mines and money."],
    [8, "", "+", "children fame work", "Truthful and collected, with lasting children, honoured by the world, famous, a ruler, notable in work, and devoted to friends."],
  ] },
  { ch: 27, g: "Ju", signs: [LEO], rows: [
    [9, "", "+", "fame learning wealth", "Firm in enmity and courage, steady, warm to friends, learned, rich, of cultured family, kingly in valour, and shines in assemblies."],
    [10, "", "+", "rivals home", "Destroys every enemy with his anger, is firm and broad of body, and lives among hills, forts and forests."],
  ] },
  { ch: 27, g: "Ju", signs: [VIRGO], rows: [
    [11, "", "+", "learning character work", "Intelligent, righteous, able in action, fond of perfumes, flowers and clothes, and certain of his aim in what he does."],
    [12, "", "+", "wealth learning", "Rich through learning and crafts, generous, pure in conduct, skilled, and versed in pictures and letters."],
  ] },
  { ch: 27, g: "Ju", signs: [LIBRA], rows: [
    [13, "", "+", "children travel wealth", "Intelligent, with many children, travels abroad, has great wealth, likes ornament, is modest, and earns through actors and dancers."],
    [14, "", "+", "work learning", "Handsome, given to learning, the greatest among merchants and caravans, worships gods and guests, and is wise."],
  ] },
  { ch: 27, g: "Ju", signs: [SCORPIO], rows: [
    [15, "", "+", "learning work marriage", "Skilled in many sciences, a ruler, author of many commentaries, builder of temples and towns, well married, with few children."],
    [16, "", "-", "work character", "Much toil, with faults that cling; religious for show, and given to ugly conduct."],
    [16, "", "-", "health", "Suffers from disease.", "illness"],
  ] },
  { ch: 27, g: "Ju", signs: [SAGITTARIUS], rows: [
    [17, "", "+", "learning character wealth", "A teacher of vows, initiations and rites, steady in wealth, generous, a friend to his own side, devoted to service and learning."],
    [18, "", "+", "work travel release", "Head of a district or a minister, lives in many lands, and turns his mind to quiet places, holy waters and shrines."],
  ] },
  { ch: 27, g: "Ju", signs: [CAPRICORN], rows: [
    [19, "", "-", "work wealth character", "Of little vigour, bears much toil and pain, mean in conduct, foolish, ends in poverty, and serves others."],
    [20, "", "-", "character family travel", "Lacks grace, mercy, cleanliness, duty and love for relatives; weak of body, timid, lives away from home, and is dejected."],
  ] },
  { ch: 27, g: "Ju", signs: [AQUARIUS], rows: [
    [21, "", "-", "character work", "A tale-bearer, ill-behaved, busy with poor crafts and works of water, chief of a group, fond of low people, and cruel."],
    [22, "", "-", "wealth learning", "Greedy, loses money by faults of speech, and lacks wisdom and other merits."],
    [22, "", "-", "health", "Is beset by illness.", "illness"],
    [22, "", "-", "marriage character", "Goes to the wife of a teacher or elder.", "conduct"],
  ] },
  { ch: 27, g: "Ju", signs: [PISCES], rows: [
    [23, "", "+", "learning fame work", "Knows scripture and science, is honoured by friends and good people, a leader for the king, praised, rich, unassailable, proud, and steady in undertakings."],
    [24, "", "+", "work learning fame", "Knows policy, training, law and the conduct of war, is famous, calm in act, and firm in courage."],
  ] },
  { ch: 27, g: "Ju", signs: OF.Ma, rows: [
    [25, "Su", "+", "character children fortune", "Righteous, afraid of untruth, very fortunate, with a famous child, and very hairy."],
    [26, "Mo", "+", "learning wealth marriage", "Skilled in history and poetry, with many jewels, a favourite of women, a ruler, and wise."],
    [27, "Ma", "~", "work wealth marriage", "A king's man, brave and fierce, politic and modest, without money, and with spouse and servants who do not obey."],
    [28, "Me", "-", "character", "Skilled at finding other people's faults; dutiful, modest and grateful on the surface, and a hypocrite."],
    [28, "Me", "-", "character", "Untruthful, a cheat and a sinner.", "conduct"],
    [29, "Ve", "+", "home wealth marriage", "Has houses, beds, clothes, perfumes, garlands, ornaments, partners and wealth, and is very timid."],
    [30, "Sa", "~", "character family", "Unclean, greedy and sharp, but daring, esteemed and accomplished; unsteady in friends and children."],
  ] },
  { ch: 27, g: "Ju", signs: OF.Ve, rows: [
    [31, "Su", "+", "wealth work travel", "Has servants and cattle, travels a great deal, is long-limbed and wise, and serves as a king's minister."],
    [32, "Mo", "+", "wealth mother marriage", "Very rich and very sweet, dear to the mother and to women, with great enjoyment of life."],
    [33, "Ma", "+", "wealth work", "Dear to the young, wise, brave, rich and happy, and a king's man."],
    [34, "Me", "+", "learning wealth", "Wise, clever, sweet, with good wealth and means, rich in qualities, pleasing in conduct and handsome."],
    [35, "Ve", "+", "wealth home", "Very graceful and rich, wears fine ornaments, is neat, and has the best of beds and clothes."],
    [36, "Sa", "~", "wealth fame marriage", "Wise, rich in money and grain, the greatest among people of village and town, but unclean, plain, and without a spouse."],
  ] },
  { ch: 27, g: "Ju", signs: OF.Me, rows: [
    [37, "Su", "+", "family wealth children", "Noble, the best of the village, head of a household, with spouse, children and money."],
    [38, "Mo", "+", "wealth mother marriage children", "Rich, dear to the mother, blessed, with comfort, spouse and children, and matchless in looks."],
    [39, "Ma", "+", "rivals wealth fame", "Wins lasting territory, is marked in body, rich, and esteemed in the world."],
    [40, "Me", "+", "learning children marriage", "Skilled in astrology, with spouse and many children, a writer of aphorisms, and very harsh in speech."],
    [41, "Ve", "+", "work marriage", "Does the work of temples, and steals the hearts of women."],
    [41, "Ve", "-", "marriage", "Keeps company with courtesans.", "women"],
    [42, "Sa", "+", "fame work", "A leader of guilds, groups, countries, villages and towns, with a good body."],
  ] },
  { ch: 27, g: "Ju", signs: [CANCER], rows: [
    [43, "Su", "~", "fame wealth marriage", "Famous, a leader of groups, at first without comfort, money or spouse, and rich later."],
    [44, "Mo", "+", "wealth marriage children", "Exceedingly brilliant, a ruler, rich in treasury and vehicles, with the best of spouse and children."],
    [45, "Ma", "+", "marriage wealth learning", "Married young, rich, with gold and ornaments, wise and brave, with a wounded body."],
    [46, "Me", "+", "family wealth work", "Rich on account of relatives, sometimes in quarrels, free of sin, trusted, and a minister."],
    [47, "Ve", "+", "wealth marriage", "Has great wealth and ornaments of many kinds, is happy and well liked."],
    [47, "Ve", "~", "marriage", "Has many wives.", "women"],
    [48, "Sa", "+", "fame wealth", "The greatest man of village, army and town, talkative, very rich, and enjoys life in old age."],
  ] },
  { ch: 27, g: "Ju", signs: [LEO], rows: [
    [49, "Su", "+", "fame wealth character", "Dear to good people, famous, a ruler, rich in great wealth, and very good in conduct."],
    [50, "Mo", "+", "wealth marriage character", "Very well liked, very rich by the luck of women, master of his senses, but unclean."],
    [51, "Ma", "+", "work character", "True to good people and elders, notable in work, fierce, very skilled, pure, brave and hard."],
    [52, "Me", "+", "learning work fame", "Versed in house building and science, pleasing in speech, the foremost of ministers, and renowned."],
    [53, "Ve", "+", "marriage fame", "Dear to women, well liked, honoured by the king, and full of courage."],
    [54, "Sa", "~", "learning marriage", "Talks much and sweetly, is without comfort of his own, has varied gains, is sharp, and has happiness through a spouse like a goddess."],
  ] },
  { ch: 27, g: "Ju", signs: OF.Ju, rows: [
    [55, "Su", "-", "rivals wealth family", "At odds with the ruler, distressed, and left by money and relatives.", "loss"],
    [56, "Mo", "+", "wealth marriage", "Has comforts of many kinds, is very well liked by women, and is proud of honour, money and power."],
    [57, "Ma", "-", "health family character", "Maimed in battle, hard, a killer who torments others, and his household is lost.", "loss"],
    [58, "Me", "+", "work wealth children", "A minister or a ruler, with children, money, good fortune and comfort, and a joy to all."],
    [59, "Ve", "+", "wealth longevity learning", "Happy, rich, wise, free of fault, long-lived, well liked, and surrounded by fortune."],
    [60, "Sa", "-", "fame wealth", "Unclean and fearful, reviled by village, town and guild, dejected, without comfort, pleasure or duty."],
  ] },
  { ch: 27, g: "Ju", signs: OF.Sa, rows: [
    [61, "Su", "+", "fame wealth", "Wise, a ruler, prosperous by nature, with many pleasures, and very valiant."],
    [62, "Mo", "+", "marriage character wealth", "Has a spouse of good family devoted to the parents; wise, rich, welcome, good in conduct and very righteous."],
    [63, "Ma", "+", "work fame", "Brave, a king's soldier, proud, vigorous, well dressed, famous, and honoured by the noble."],
    [64, "Me", "+", "work wealth gains", "Fond of love, chief of a group or a leader of caravans, rich, famous, with very many friends."],
    [65, "Ve", "+", "home marriage wealth", "Has the best of food, drink, house, bed, seat and spouse, with ornaments and clothes."],
    [66, "Sa", "+", "learning fame wealth", "Matchless in learning and conduct, the greatest man of a country, rich in servants and cattle, and enjoys life."],
  ] },
];

const VENUS: Block[] = [
  { ch: 28, g: "Ve", signs: [ARIES], rows: [
    [1, "", "-", "character rivals", "Full of faults and quarrelsome, and roams forests and hills."],
    [1, "", "-", "health", "Is blind at night.", "illness"],
    [1, "", "-", "marriage character", "Steals other men's wives, goes to courtesans, and is put in prison on account of a woman.", "conduct"],
    [2, "", "~", "work character", "Leads an army, town, guild or group; bold, but trusts no one."],
    [2, "", "-", "character", "Petty and hard, and a thief.", "conduct"],
  ] },
  { ch: 28, g: "Ve", signs: [TAURUS], rows: [
    [3, "", "+", "wealth marriage family", "Has partners and jewels, farms and lives by cattle, has perfumes, garlands and clothes, is generous, supports relatives, and is good-looking."],
    [4, "", "+", "wealth learning character", "Rich, with many branches of learning, gives much, does good to living things, is first in qualities and helpful."],
  ] },
  { ch: 28, g: "Ve", signs: [GEMINI], rows: [
    [5, "", "+", "learning fame self", "Known for science, the arts and letters, handsome, given to desire, devoted to drawing and writing, a poet, loved and good."],
    [6, "", "+", "wealth learning gains", "Earns by song and dance, has many friends, is devoted to gods and priests, and firm in affection."],
  ] },
  { ch: 28, g: "Ve", signs: [CANCER], rows: [
    [7, "", "+", "character wealth", "Devoted to love and duty, wise, strong, gentle, chief among the gifted, gains the comfort and wealth he wants, good-looking and politic."],
    [8, "", "-", "health", "Suffers greatly from diseases that come of women and drink.", "illness"],
    [8, "", "-", "family", "Is troubled by faults that come from his own family."],
  ] },
  { ch: 28, g: "Ve", signs: [LEO], rows: [
    [9, "", "~", "marriage wealth", "Devoted to women, gains comfort, money and delight, is short of courage, fond of relatives, and knows both joy and sorrow."],
    [10, "", "+", "character", "Helps others, is approved by elders, priests and teachers, and is not given to many worries."],
  ] },
  { ch: 28, g: "Ve", signs: [VIRGO], rows: [
    [11, "", "+", "learning character", "Free of heavy worries, gentle and skilled, serves others, knows the arts, sweet in talk with women, and takes trouble over money and love."],
    [12, "", "~", "learning", "Dejected and without comforts, yet a scholar of holy places and assemblies."],
    [12, "", "-", "marriage", "Loves women of bad ways.", "women"],
  ] },
  { ch: 28, g: "Ve", signs: [LIBRA], rows: [
    [13, "", "+", "wealth travel work", "Earns by hard work, brave, with varied garlands and clothes, fond of foreign lands, able to protect, and quick in the hardest tasks."],
    [14, "", "+", "wealth fame learning", "Rich, of fine merit, famous for worship of gods and priests, learned and well liked."],
  ] },
  { ch: 28, g: "Ve", signs: [SCORPIO], rows: [
    [15, "", "-", "character siblings", "Fond of hatred, boastful, cool to brothers and sisters, unlucky, though his enemies come to grief."],
    [15, "", "-", "character", "Cruel, without principle, very deceitful and sinful.", "conduct"],
    [16, "", "-", "wealth character", "Has many debts and is poor; noble, hates women of bad ways, is skilled in killing, and is blamed for his conduct."],
    [16, "", "-", "health", "Has a disease of the private parts.", "illness"],
  ] },
  { ch: 28, g: "Ve", signs: [SAGITTARIUS], rows: [
    [17, "", "+", "fortune wealth fame learning", "Enjoys the fruit of duty, good work and wealth, dear to the world, handsome, known through the family, learned, with cattle and ornaments."],
    [18, "", "+", "wealth marriage work", "Has good money, spouse and fortune, a king's minister, very clever, full and tall, and honoured by good people."],
  ] },
  { ch: 28, g: "Ve", signs: [CAPRICORN], rows: [
    [19, "", "-", "wealth character", "Troubled by expense and fear, weak of body, greedy for money, skilled at lies and cheating."],
    [19, "", "-", "health", "Has heart disease.", "illness"],
    [19, "", "-", "marriage", "Is attached to an old woman.", "women"],
    [20, "", "-", "work mind", "Fails in what he does, works for others, is very unhappy and confused, and bears hardship."],
    [20, "", "-", "health", "Is impotent.", "conduct"],
  ] },
  { ch: 28, g: "Ve", signs: [AQUARIUS], rows: [
    [21, "", "-", "work children family", "Anxious, always busy with work that bears no fruit, and at enmity with elders and children."],
    [21, "", "-", "health", "Is troubled by illness.", "illness"],
    [21, "", "-", "marriage character", "Goes to other men's wives, and is without principle.", "conduct"],
    [22, "", "-", "wealth self", "Cut off from baths, pleasures, ornaments and clothes, and unclean."],
  ] },
  { ch: 28, g: "Ve", signs: [PISCES], rows: [
    [23, "", "+", "wealth rivals fame", "Courteous, generous and gifted, very rich, subdues enemies, famous in the world, the best of men, and dear to the king."],
    [24, "", "+", "learning fame family", "Eloquent, intelligent, generous, gains wealth and honour from good people, is heeded, upholds the family, and is wise."],
  ] },
  { ch: 28, g: "Ve", signs: OF.Ma, rows: [
    [25, "Su", "~", "marriage wealth", "A wise ruler, but pained on account of women, through whom money and comfort are lost."],
    [26, "Mo", "-", "marriage character", "Bound, very restless, sick with desire, and tied to a woman of low ways.", "women"],
    [27, "Ma", "-", "wealth work", "Without money, comfort or vehicles, does other people's work, and is unclean in act."],
    [28, "Me", "-", "character family", "Foolish, bold, without modesty, and speaks ill of his own relatives."],
    [28, "Me", "-", "character", "Ignoble, a thief, petty and cruel.", "conduct"],
    [29, "Ju", "+", "self children marriage", "Fine-eyed, generous, with a good, long body and many children."],
    [30, "Sa", "-", "character work", "Very unclean, lazy, a wanderer who serves the people he likes."],
    [30, "Sa", "-", "character", "Is a thief.", "conduct"],
  ] },
  { ch: 28, g: "Ve", signs: OF.Ve, rows: [
    [31, "Su", "+", "marriage wealth", "Has the best of spouses, is rich, and among the best of men, but is conquered through women."],
    [32, "Mo", "+", "mother wealth", "Child of a mother of the best family, with comfort, money and gifts, noble in mind and handsome."],
    [33, "Ma", "-", "marriage home", "Loses house and spouse on account of a woman, and is ruled by desire.", "loss"],
    [33, "Ma", "-", "marriage", "The wife behaves badly.", "women"],
    [34, "Me", "+", "character learning fame", "Handsome, sweet, well liked, happy, steady and intelligent, full of courage, with every good quality, and famous."],
    [35, "Ju", "+", "marriage children home wealth", "Has spouse, children, houses and vehicles, and everything he wants to do."],
    [36, "Sa", "-", "wealth character", "Has little comfort and little money, and behaves badly."],
    [36, "Sa", "-", "health", "Is diseased.", "illness"],
    [36, "Sa", "-", "marriage", "Is partner to an unchaste woman.", "women"],
  ] },
  { ch: 28, g: "Ve", signs: OF.Me, rows: [
    [37, "Su", "+", "work learning wealth", "Serves the king's mother and wives, is a scholar, rich, and has comforts."],
    [38, "Mo", "+", "self wealth", "Dark-eyed, with fine hair, beds, seats and vehicles, delicate, and well liked."],
    [39, "Ma", "~", "marriage wealth", "Devoted to love and very well liked, but loses money over a woman."],
    [40, "Me", "+", "learning wealth fame", "Wise, sweet, rich, with vehicles and attendants, well liked, head of a group or master of wealth."],
    [41, "Ju", "+", "learning work", "Very happy, a maker of likenesses, knowing, and a teacher, yet humble of heart."],
    [42, "Sa", "-", "fame mind", "Very unhappy, humiliated, restless, disliked and foolish."],
  ] },
  { ch: 28, g: "Ve", signs: [CANCER], rows: [
    [43, "Su", "+", "marriage wealth", "The spouse is hard-working, pure of body, a ruler's child, quick to anger, and rich."],
    [44, "Mo", "+", "children mother", "Has a stepmother, a daughter first and then many children, and is happy, well liked and graceful."],
    [45, "Ma", "~", "learning wealth family marriage", "Versed in the fine arts, very rich and well liked, makes relatives prosper, but is pained on account of women."],
    [46, "Me", "~", "marriage learning family", "Has a learned spouse, is happy, rich and wise, but always grieved on account of relatives."],
    [47, "Ju", "+", "wealth children family", "Has servants, money, children, vehicles, pleasures, relatives and friends, and is dear to the king."],
    [48, "Sa", "-", "marriage wealth", "Mastered by women, poor, plain, restless and without comforts."],
    [48, "Sa", "-", "fame", "Is fallen from his standing.", "conduct"],
  ] },
  { ch: 28, g: "Ve", signs: [LEO], rows: [
    [49, "Su", "~", "marriage wealth", "Jealous, dear to young women, sick with desire, gains money through a woman, and owns camels."],
    [50, "Mo", "~", "mother marriage wealth", "Has a stepmother, is pained on account of a woman, is rich, and changes his mind often."],
    [51, "Ma", "~", "work wealth fame", "A king's man, famous, rich and well liked, a favourite through a woman."],
    [51, "Ma", "-", "marriage character", "Is devoted to other men's wives.", "conduct"],
    [52, "Me", "~", "wealth character", "Hoards, is greedy, fond of women, brave and rich."],
    [52, "Me", "-", "character marriage", "An adulterer, deceitful and untruthful.", "conduct"],
    [53, "Ju", "+", "wealth work", "Has vehicles, money and servants, and is a king's minister."],
    [53, "Ju", "~", "marriage", "Takes many wives.", "women"],
    [54, "Sa", "~", "fame wealth", "A ruler or the image of one, famous, rich in treasury and vehicles, handsome, but with sorrow."],
    [54, "Sa", "-", "marriage", "Is partner to a widow.", "women"],
  ] },
  { ch: 28, g: "Ve", signs: OF.Ju, rows: [
    [55, "Su", "+", "wealth travel learning", "Very fierce in mind, brave, wise, rich, very dear, and goes abroad."],
    [56, "Mo", "+", "fame wealth work", "Famous, a king's man, with great pleasures and food, and matchless in strength."],
    [57, "Ma", "~", "wealth marriage", "Much disliked by women, with strange turns of joy and sorrow, but rich, with cattle, and among the foremost."],
    [58, "Me", "+", "wealth", "Has ornaments, good food and drink, and is rich in money and vehicles."],
    [59, "Ju", "+", "wealth children marriage", "Rich in elephants, horses and cattle, with spouse and many children, very happy, and of great wealth."],
    [60, "Sa", "+", "wealth", "Money keeps coming; happy, with pleasures, rich and well liked."],
  ] },
  { ch: 28, g: "Ve", signs: OF.Sa, rows: [
    [61, "Su", "+", "wealth character marriage", "Calm, irresistible to women, of great wealth, truthful, happy and brave."],
    [62, "Mo", "+", "wealth self", "Vigorous, very brave, rich, well built, well liked and handsome."],
    [63, "Ma", "~", "health", "Ill, worn by toil and beset by misfortune, but happy afterwards.", "illness"],
    [63, "Ma", "-", "marriage", "Is the cause of his wife's ruin.", "loss"],
    [64, "Me", "+", "learning wealth", "Wise, gathers money, has a taste for treasure, is exceedingly learned, truthful and happy."],
    [65, "Ju", "+", "marriage learning", "Loves clothes, garlands and perfumes, delicate, versed in song and instruments, with a good spouse."],
    [66, "Sa", "+", "wealth self", "Has servants, vehicles, money and pleasures; dark, large and pleasing in body, and unclean."],
  ] },
];

const SATURN: Block[] = [
  { ch: 29, g: "Sa", signs: [ARIES], rows: [
    [1, "", "-", "character family wealth", "Worn by vice and toil, fierce, ruins his own people, harsh and bold in speech, blamed, without money, and badly dressed."],
    [2, "", "-", "character", "Angry, in lowly work, blamed, fond of enmity, dishonest, cruel, spiteful and sinful.", "conduct"],
  ] },
  { ch: 29, g: "Sa", signs: [TAURUS], rows: [
    [3, "", "-", "wealth character", "Without money, a servant, unfit in speech, untrue in act, with bad friends."],
    [3, "", "-", "marriage", "Wins the heart of old women, and is addicted to women.", "women"],
    [4, "", "-", "work character", "Serves other men's wives, dishonest, plain to see through, caught up in many works, and confused.", "conduct"],
  ] },
  { ch: 29, g: "Sa", signs: [GEMINI], rows: [
    [5, "", "-", "wealth character", "Troubled by many debts and by bonds, toils hard, is a hypocrite and adviser, without good speech, always secretive, and given to desire.", "loss"],
    [6, "", "-", "character", "Makes tricks, is spoiled by anger, busier than others, deceitful and ill-behaved, in bonds or at leisure, and fond of outdoor games."],
  ] },
  { ch: 29, g: "Sa", signs: [CANCER], rows: [
    [7, "", "~", "marriage learning", "Has a dear partner, is wise, very gentle, devoted to the best, but poor."],
    [7, "", "-", "health mother", "Is very ill in childhood, loses the mother, and is always sickly.", "illness"],
    [8, "", "~", "fame family", "Distinguished, harasses others, at odds with relatives, contrary, the equal of a king in middle life, and grows in comforts."],
  ] },
  { ch: 29, g: "Sa", signs: [LEO], rows: [
    [9, "", "-", "learning work family", "Given to reading and writing, knowing, but blamed, ill-behaved, lives by wages, without his own side and without joy."],
    [9, "", "-", "marriage", "Is without a partner.", "loss"],
    [10, "", "-", "work character", "Busy with low work, swollen with anger, driven by wishes, and worn out by loads, roads, toil and pain."],
  ] },
  { ch: 29, g: "Sa", signs: [VIRGO], rows: [
    [11, "", "~", "work children wealth", "Lives on other people's food, has few advisers, knows nothing of crafts or stories, acts unfitly, yet has fine children and money."],
    [11, "", "-", "character", "Like a eunuch, very deceitful, and fond of courtesans.", "conduct"],
    [12, "", "~", "work character", "Without money, helps others, is devoted to work, and looks before he acts."],
    [12, "", "-", "marriage character", "Ruins young girls.", "conduct"],
  ] },
  { ch: 29, g: "Sa", signs: [LIBRA], rows: [
    [13, "", "+", "wealth travel fame", "Intent on wealth, fine in speech, gains honour and money by travel abroad, a ruler or well taught, his money safe with his own people."],
    [14, "", "+", "fame", "Eldest in assemblies, holds a place won by age, and is good."],
    [14, "", "-", "marriage", "Keeps actresses and women of bad ways.", "women"],
  ] },
  { ch: 29, g: "Sa", signs: [SCORPIO], rows: [
    [15, "", "-", "character wealth", "Given to hatred, uneven, hurt by poison and weapons, violently angry, greedy, proud, rich, and able to take what is not his."],
    [16, "", "-", "wealth health", "Shut out from festive music, cruel in acts, with many sorrows, and troubled by loss, expense and disease.", "illness"],
  ] },
  { ch: 29, g: "Sa", signs: [SAGITTARIUS], rows: [
    [17, "", "+", "learning children fame", "Of a mind suited to law, teaching, scripture and science; famous for his child's merits, his own duty and his good conduct."],
    [18, "", "+", "wealth fame", "In the last part of life enjoys the highest fortune and is honoured; speaks little, has many names, and is gentle."],
  ] },
  { ch: 29, g: "Sa", signs: [CAPRICORN], rows: [
    [19, "", "+", "learning fame family", "Gifted in learning, with many crafts, best of the family, honoured by his own and by others, and famous."],
    [19, "", "~", "marriage home", "Is master of other men's women and fields.", "women"],
    [20, "", "+", "learning travel character", "Fond of baths and ornaments, versed in action and the arts, lives away from home, brave and courteous."],
  ] },
  { ch: 29, g: "Sa", signs: [AQUARIUS], rows: [
    [21, "", "-", "character", "Very great, but firm and fierce, with bad friends."],
    [21, "", "-", "character marriage", "Full of falsehood, a rogue and cheat, addicted to drink and women.", "conduct"],
    [22, "", "-", "learning work", "A stranger to knowledge and tradition, very harsh in speech, and always starting many works."],
    [22, "", "-", "marriage character", "Goes after other men's wives.", "conduct"],
  ] },
  { ch: 29, g: "Sa", signs: [PISCES], rows: [
    [23, "", "+", "family learning wealth", "Loves rites, crafts and learning, calm and first among relatives and friends, of growing wealth and sound policy, and takes trouble over the testing of gems."],
    [24, "", "+", "character fame", "Devoted to duty and lawful dealing, modest and gifted, and rises to position late."],
  ] },
  { ch: 29, g: "Sa", signs: OF.Ma, rows: [
    [25, "Su", "+", "work wealth", "Devoted to farming, rich, with cows, buffaloes, goats and sheep, blessed, and hard-working."],
    [26, "Mo", "-", "wealth character", "Restless, low by nature, without comfort or money."],
    [26, "Mo", "-", "marriage", "Is attached to low and plain women.", "women"],
    [27, "Ma", "-", "character", "Given to killing living things, petty, a notorious chief of thieves, fond of women, meat and drink.", "conduct"],
    [28, "Me", "-", "wealth character", "Eats a great deal, and is without comfort or wealth."],
    [28, "Me", "-", "character", "Untruthful, unrighteous, and a known thief.", "conduct"],
    [29, "Ju", "+", "wealth work fortune", "Has comfort, money and good fortune, and is a king's minister and the first of them."],
    [30, "Ve", "-", "self", "Very restless, very plain, and without pleasures."],
    [30, "Ve", "-", "marriage character", "Is attached to other men's wives and women who sell themselves.", "conduct"],
  ] },
  { ch: 29, g: "Sa", signs: OF.Ve, rows: [
    [31, "Su", "~", "learning wealth", "Clear in speech and learned, but without money, eats in other people's houses, and is very frail."],
    [32, "Mo", "+", "marriage work family", "Draws strength from women and is loved by them, is honoured by the king's ministers, and has a large household."],
    [33, "Ma", "~", "wealth rivals", "Knows all about war but runs from it, talks a great deal, and is surrounded by people and money."],
    [34, "Me", "-", "character", "Always laughing, serves women, and is low and unmanly.", "conduct"],
    [35, "Ju", "+", "character work", "Shares in other people's sorrow and joy, does their work, is dear to the world, generous and hard-working."],
    [36, "Ve", "+", "wealth marriage", "Takes pleasure in wine and women, has jewels, is full of courage, and dear to the king."],
  ] },
  { ch: 29, g: "Sa", signs: OF.Me, rows: [
    [37, "Su", "~", "wealth character", "Utterly without comfort or money, but righteous, free of anger, patient in hardship and steady."],
    [38, "Mo", "+", "fame marriage wealth", "The equal of a king, smooth of body, gains wealth and honour from women, or does their work."],
    [39, "Ma", "~", "fame health", "A famous wrestler, easily confused, a bearer of great loads, with an ill-formed body."],
    [40, "Me", "+", "wealth learning work", "Rich, skilled in fighting, a dancing master, good at song, and very able in crafts."],
    [41, "Ju", "+", "work fame", "Trusted in the king's house, with every quality, dear to good people, and rich in hidden merit."],
    [42, "Ve", "+", "marriage release", "Skilled in the circle of women and loved by them, and a practitioner or teacher of Yoga."],
  ] },
  { ch: 29, g: "Sa", signs: [CANCER], rows: [
    [43, "Su", "-", "father wealth marriage", "Loses the father in childhood; without money, comfort or spouse, content with poor food, and sinful.", "loss"],
    [44, "Mo", "~", "wealth mother siblings", "Rich, but his birth is unlucky for the mother, and he is troubled by brothers and sisters."],
    [45, "Ma", "~", "wealth health", "Given wealth by a king, with gold and jewels around, but a defect of limb."],
    [45, "Ma", "-", "marriage family", "Has bad relatives and a bad wife.", "women"],
    [46, "Me", "~", "rivals character", "Harsh and talkative, quiets his enemies, is a hypocrite, yet of excellent acts."],
    [47, "Ju", "+", "home children marriage wealth", "Has fields, houses, friends, children, money, jewels and a spouse."],
    [48, "Ve", "-", "family self", "Born in a great family, but without beauty, grace or comforts."],
  ] },
  { ch: 29, g: "Sa", signs: [LEO], rows: [
    [49, "Su", "-", "wealth character", "Without comfort or money, ignoble, fond of lies, attached to drink, ill-built, a hireling, unhappy and alone."],
    [50, "Mo", "+", "wealth marriage fame", "Has jewels, money and partners of many kinds, is widely famous, and a king's favourite."],
    [51, "Ma", "-", "travel marriage children", "Wanders every day, unlucky, lives in hills and forts, without spouse or children.", "loss"],
    [51, "Ma", "-", "character", "A petty thief.", "conduct"],
    [52, "Me", "-", "work wealth", "Dishonest, lazy, without money, does women's work, unclean and dejected."],
    [53, "Ju", "+", "fame children character", "Leads village, town and guild, is rich, has children, is trusted, and good in conduct."],
    [54, "Ve", "~", "marriage wealth", "Disliked by women, handsome, slow to find comfort, rich, and ends well."],
  ] },
  { ch: 29, g: "Sa", signs: OF.Ju, rows: [
    [55, "Su", "+", "children wealth fame", "Is father to other people's children, and through them gains money, name, fame and honour."],
    [56, "Mo", "~", "mother marriage children", "Without a mother, good in conduct, with two names, and blessed with spouse, children and money.", "loss"],
    [57, "Ma", "-", "health", "Has wind disease.", "illness"],
    [57, "Ma", "-", "character fame", "Disliked by people, sinful, petty and blamed for his conduct.", "conduct"],
    [58, "Me", "+", "fame learning wealth", "The equal of a king, happy, a teacher, honoured, rich, gentle and well liked."],
    [59, "Ju", "+", "work fame", "A ruler or a ruler's equal, a minister or the head of an army, and free of every disaster."],
    [60, "Ve", "~", "father mother work", "Has two mothers or two fathers, lives by forests and hills, is varied in ways, and gifted in work."],
  ] },
  { ch: 29, g: "Sa", signs: OF.Sa, rows: [
    [61, "Su", "-", "health marriage travel", "Ill, with a plain spouse, lives on other people's food, bears great sorrow and loads, and is fond of wandering.", "illness"],
    [62, "Mo", "~", "wealth mother travel", "Rich, but restless, harmful to the mother, and pained by travel."],
    [62, "Mo", "-", "character", "Untrue, sinful and fond of lies.", "conduct"],
    [63, "Ma", "+", "fame character", "Very brave and valiant, famous for his qualities, leader of a great body of people, sharp and daring."],
    [64, "Me", "~", "work wealth", "Bears loads, is dark of mood yet good-looking, knows travel, has little money, and is blessed."],
    [65, "Ju", "+", "fame longevity health", "A ruler of full merit who founds a royal line, long-lived and free of illness."],
    [66, "Ve", "+", "wealth", "Rich, well liked, happy, with money, food and drink at hand."],
    [66, "Ve", "-", "marriage character", "Is devoted to other men's wives.", "conduct"],
  ] },
];

/** 23.15: the two halves of Taurus. */
const TAURUS_HALVES: BookRule[] = [
  { id: "saravali.23.15a", at: "23.15", kind: "sign", topics: ["mother"], tone: "hard", grave: "death", says: "Born with the Moon in the first half of Taurus, the mother dies before long.",
    when: (k) => (k.sign("Mo") === TAURUS && k.deg("Mo") < 15 ? yes(["Mo"], `Moon at ${k.deg("Mo").toFixed(1)} degrees of Taurus, in its first half`) : null) },
  { id: "saravali.23.15b", at: "23.15", kind: "sign", topics: ["father"], tone: "hard", grave: "loss", says: "Born with the Moon in the second half of Taurus, there is separation from the father.",
    when: (k) => (k.sign("Mo") === TAURUS && k.deg("Mo") >= 15 ? yes(["Mo"], `Moon at ${k.deg("Mo").toFixed(1)} degrees of Taurus, in its second half`) : null) },
];

export const RULES: BookRule[] = [...build([...SUN, ...MOON, ...MOON_NAVAMSHA, ...MARS, ...MERCURY, ...JUPITER, ...VENUS, ...SATURN]), ...TAURUS_HALVES];
/** Rules the sky can never meet, with the reason. */
export const NEVER: string[] = RULES.filter((r) => /^(22|26)\./.test(r.at) && ((r.at.startsWith("22.") && [6, 14, 22, 30, 38, 52, 60].includes(+r.at.slice(3))) || (r.at.startsWith("26.") && [25, 31, 37, 43, 49, 55, 61].includes(+r.at.slice(3))))).map((r) => r.id);

/*
 * Left out, and why
 * 22.1   An introduction.
 * 23.86  Weighs the results of chapter 23 (full when the sign, its lord and the Moon are all strong). It gives no result of its own.
 * 24.22 to 24.24  Weigh the results of chapter 24: full in vargottama, middling in the Moon's own navamsha, slight in another's, the reverse for harm;
 *        and the navamsha result replaces the sign result when the navamsha lord is strong. They give no result of their own.
 */
