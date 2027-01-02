/** The states (avasthas) of the planets, all the sets Parashara gives, with the variants of other books: age, wakefulness, mood, Lajjita and its group, Shayana and its group with the sub-state,
 * and the Moon's own moments. Verses are those of BPHS ch. 45 in Santhanam's edition; "Khemaraj" is the Bombay edition, pūrva-khaṇḍa ch. 30. The effects are the books' claims in our own short words;
 * `grave` marks every one that speaks of death or disease, so that a page can hold it back. */
import { LORDS, EXALT, NAKSHATRAS, GRAHAS, compound, houseFrom, isOdd, natural, VIM_YEARS, type Dignity, type Graha } from "../zodiac.ts";
import { aspects, benefic, type Chart } from "../chart.ts";
import { wars } from "../shadbala.ts";
import { mod } from "../angle.ts";
import { divisionOf, signDignity, type DivisionChoice } from "./divisions.ts";

export interface StateDef { id: string; name: string; /** Plain sense of the name. */ sense: string; rule: string; effect: string; grave?: true; source: string }
const def = (id: string, name: string, sense: string, rule: string, effect: string, source: string, grave?: true): StateDef => ({ id, name, sense, rule, effect, source, ...(grave && { grave }) });

// ---------------------------------------------------------------- the tables

/** Share of the promise given: a quarter, half, all, a little, none (BPHS 45.4). The book gives no figure for "a little". */
export const AGE_STATES: (StateDef & { gives: string })[] = [
  { ...def("bala", "Bala", "infant", "first 6° of an odd sign, last 6° of an even one", "Gives a quarter of what it promises; fortunes grow with time.", "BPHS 45.3-4; Phaladeepika 3.10"), gives: "a quarter" },
  { ...def("kumara", "Kumara", "youth", "second 6° of an odd sign, fourth of an even one", "Gives half of what it promises, with effort; a pleasant life.", "BPHS 45.3-4; Phaladeepika 3.10"), gives: "half" },
  { ...def("yuva", "Yuva", "prime", "the middle 6°", "Gives all it promises; standing like a ruler's.", "BPHS 45.3-4; Phaladeepika 3.10"), gives: "all" },
  { ...def("vriddha", "Vriddha", "old", "fourth 6° of an odd sign, second of an even one", "Gives very little; its time is one of weak health.", "BPHS 45.3-4; Phaladeepika 3.10", true), gives: "very little" },
  { ...def("mrita", "Mrita", "spent", "last 6° of an odd sign, first of an even one", "Gives nothing; the books call its time a deathly one.", "BPHS 45.3-4; Phaladeepika 3.10", true), gives: "nothing" },
];
export const WAKING_STATES: (StateDef & { gives: string })[] = [
  { ...def("jagrat", "Jagrat", "awake", "in its own or exaltation sign", "Gets its work done in full.", "BPHS 45.5-6"), gives: "all" },
  { ...def("svapna", "Svapna", "dreaming", "in a friend's or a neutral's sign", "Gives a middling result.", "BPHS 45.5-6"), gives: "half" },
  { ...def("sushupti", "Sushupti", "asleep", "in an enemy's sign or fallen", "Gives no result.", "BPHS 45.5-6"), gives: "nothing" },
];
export type MoodSchool = "parashara" | "shambhu" | "phaladeepika" | "saravali";
/** The moods: nine by Parashara and by Saravali, ten by Shambhu Hora Prakasha, eleven names in Phaladeepika. */
export const MOODS: Record<MoodSchool, StateDef[]> = {
  parashara: [
    def("dipta", "Dipta", "shining", "in its exaltation", "Its period brings land, courage, wealth, vehicles, family and honour from rulers.", "BPHS 45.8-10; Khemaraj 30.9"),
    def("svastha", "Svastha", "at home", "in its own sign", "Its period brings ease, money and favour from above, learning, good name and land.", "BPHS 45.8-10; Khemaraj 30.10"),
    def("mudita", "Mudita", "glad", "in a great friend's sign", "Its period brings clothes, scents, pilgrimage, patience, sacred stories and ornaments.", "BPHS 45.8-10; Khemaraj 30.11"),
    def("shanta", "Shanta", "calm", "in a friend's sign", "Its period brings happiness, good conduct, family, land and the respect of the powerful.", "BPHS 45.8-10; Khemaraj 30.12"),
    def("dina", "Dina", "plain", "in a neutral's sign", "Its period brings a loss of place, quarrels with kin, poor work and ill health.", "BPHS 45.8-10; Khemaraj 30.13", true),
    def("duhkhita", "Duhkhita", "uneasy", "in an enemy's sign", "Its period brings many sorrows, life away from home, and fear of thieves, fire and rulers.", "BPHS 45.8-10 in Sharma's and the Khemaraj text (Santhanam's English has no line for it); Khemaraj 30.14"),
    def("vikala", "Vikala", "weakened", "joined by a malefic", "Its period brings a troubled mind, the death of friends, and losses by theft.", "BPHS 45.8-10; Khemaraj 30.15", true),
    def("khala", "Khala", "in rough company", "in the sign of a malefic", "Its period brings quarrels, separation, loss of a parent, of money and of land.", "BPHS 45.8-10; Khemaraj 30.16", true),
    def("kopa", "Kopa", "scorched", "in one sign with the Sun", "Its period brings many wrongs, loss of learning, money and family, and eye trouble.", "BPHS 45.8-10; Khemaraj 30.17", true),
  ],
  shambhu: [
    def("dipta", "Dipta", "shining", "in its exaltation", "Bravery, wealth, charm, and victory over rivals.", "Shambhu Hora Prakasha 2.44, 46"),
    def("svastha", "Svastha", "at home", "in its own sign", "Splendour, success, family, command and vehicles.", "Shambhu Hora Prakasha 2.44, 47"),
    def("harshita", "Harshita", "delighted", "in a friend's sign", "Gold, love, comfort, gems and good works.", "Shambhu Hora Prakasha 2.44, 48"),
    def("shanta", "Shanta", "calm", "mostly in divisions of benefics", "Many friends and children, learning, calm, a place near the ruler, and a happy marriage.", "Shambhu Hora Prakasha 2.44, 49"),
    def("shakta", "Shakta", "able", "clear of the Sun's light", "Rivals overcome, a gentle and helpful nature, wide fame, and a love of scents and flowers.", "Shambhu Hora Prakasha 2.44, 50"),
    def("pidita", "Pidita", "pressed", "joined by a malefic or beaten in a planetary war", "Worry, fear of rivals, changes of place, and bad habits.", "Shambhu Hora Prakasha 2.45, 52"),
    def("bhita", "Bhita", "afraid", "in an enemy's sign", "Always fearful, without friends or money, and troubled by rulers and thieves.", "Shambhu Hora Prakasha 2.45, 55"),
    def("vikala", "Vikala", "weakened", "lost in the Sun's light", "A weak, thin body, little help to others, and defeat by rivals.", "Shambhu Hora Prakasha 2.44, 51"),
    def("khala", "Khala", "in rough company", "in a malefic's sign", "Life far from home, want of money, worry over the partner, anger, and quarrels with friends.", "Shambhu Hora Prakasha 2.45, 54"),
    def("dina", "Dina", "low", "in its sign of fall", "Poverty, fear of rulers and rivals, falling fortunes, and a turning from justice.", "Shambhu Hora Prakasha 2.45, 53"),
  ],
  phaladeepika: [
    def("pradipta", "Pradipta", "blazing", "in its exaltation", "Gives all its good.", "Phaladeepika 3.18-20"), def("sukhita", "Sukhita", "content", "in its moolatrikona", "Gives most of its good.", "Phaladeepika 3.18-20"),
    def("svastha", "Svastha", "at home", "in its own sign", "Gives much good.", "Phaladeepika 3.18-20"), def("mudita", "Mudita", "glad", "in a friend's sign", "Gives good.", "Phaladeepika 3.18-20"),
    def("shanta", "Shanta", "calm", "mostly in divisions of benefics", "Gives good.", "Phaladeepika 3.18-20"), def("shakta", "Shakta", "able", "clear of the Sun's light", "Gives good.", "Phaladeepika 3.18-20"),
    def("nipidita", "Nipidita", "pressed", "beaten in a planetary war", "Gives little good.", "Phaladeepika 3.18-20"), def("khala", "Khala", "in rough company", "mostly in divisions of malefics", "Gives little good.", "Phaladeepika 3.18-20"),
    def("duhkhita", "Duhkhita", "uneasy", "in an enemy's sign", "Gives little good.", "Phaladeepika 3.18-20"), def("atibhita", "Atibhita", "very afraid", "in its sign of fall", "Gives next to nothing.", "Phaladeepika 3.18-20"),
    def("vikala", "Vikala", "weakened", "lost in the Sun's light", "Gives nothing.", "Phaladeepika 3.18-20"),
  ],
  saravali: [
    def("dipta", "Dipta", "shining", "in its exaltation", "Courage that burns up rivals, and every kind of wealth.", "Saravali 5.2-4, 5"), def("svastha", "Svastha", "at home", "in its own sign", "Gold and family, houses and grain, and a judge's place under a ruler.", "Saravali 5.2-4, 6"),
    def("mudita", "Mudita", "glad", "in a friend's sign", "A pleasant nature, a partner, jewels, victory and every comfort.", "Saravali 5.2-4, 7"), def("shanta", "Shanta", "calm", "mostly in divisions of benefics", "A quiet mind, comfort and wealth; learned, helpful, devout, a ruler's adviser.", "Saravali 5.2-4, 8"),
    def("shakta", "Shakta", "able", "clear of the Sun's light", "Partner, clothes and scents, liked by all, and a name known everywhere.", "Saravali 5.2-4, 9"), def("nipidita", "Nipidita", "pressed", "beaten in a planetary war", "Grief, illness and rivals; parted from his own people, wandering from land to land.", "Saravali 5.2-4, 10", true),
    def("bhita", "Bhita", "afraid", "in its sign of fall", "Troubled by rivals even on a throne; loses helpers, is beaten and grows poor.", "Saravali 5.2-4, 11"), def("vikala", "Vikala", "weakened", "lost in the Sun's light", "Loses his place, poor, wandering, and afraid of rivals.", "Saravali 5.2-4, 12"),
    def("khala", "Khala", "in rough company", "mostly in divisions of malefics", "Grief over the partner's keep, all money lost, and no end of troubles.", "Saravali 5.2-4, 13"),
  ],
};
export const LAJJITA_STATES: StateDef[] = [
  def("lajjita", "Lajjita", "ashamed", "in the 5th house with Rahu, Ketu, the Sun, Saturn or Mars", "Turns away from the sacred, loses good sense, worries over a child's health, quarrels.", "BPHS 45.11-18, 24-29", true),
  def("garvita", "Garvita", "proud", "in its exaltation or moolatrikona", "New houses and gardens, rank, skill in the arts, steady gains and growing trade.", "BPHS 45.11-18, 24-29"),
  def("kshudhita", "Kshudhita", "hungry", "in an enemy's sign, joined or looked at by an enemy, or with Saturn", "Grief, trouble with kin, a weakening body, rivals and money worries.", "BPHS 45.11-18, 24-29", true),
  def("trishita", "Trishita", "thirsty", "in a watery sign, looked at by an enemy and by no benefic", "Illness through passion, wasted effort, loss through one's own people, weakness, loss of honour.", "BPHS 45.11-18, 24-29", true),
  def("mudita", "Mudita", "glad", "in a friend's sign, joined or looked at by a friend, or with Jupiter", "Fine homes, clothes and land, joy in family, victory, and growth in learning.", "BPHS 45.11-18, 24-29"),
  def("kshobhita", "Kshobhita", "shaken", "with the Sun, and looked at by a malefic or an enemy", "Poverty, bad temper, hurt to the feet, and income stopped by those in power.", "BPHS 45.11-18, 24-29", true),
];
const SH = (id: string, name: string, sense: string) => ({ id, name, sense });
export const SHAYANA_STATES = [SH("shayana", "Shayana", "lying down"), SH("upavesha", "Upavesha", "sitting"), SH("netrapani", "Netrapani", "hand over the eyes"), SH("prakasha", "Prakasha", "shining out"), SH("gamana", "Gamana", "setting out"), SH("agamana", "Agamana", "coming back"), SH("sabha", "Sabha", "in the assembly"), SH("agama", "Agama", "arriving"), SH("bhojana", "Bhojana", "eating"), SH("nrityalipsa", "Nrityalipsa", "longing to dance"), SH("kautuka", "Kautuka", "at play"), SH("nidra", "Nidra", "sleeping")];
export const SUB_STATES = [{ id: "drishti", name: "Drishti", sense: "looking on", gives: "a middling share" }, { id: "cheshta", name: "Cheshta", sense: "acting", gives: "all" }, { id: "vicheshta", name: "Vicheshta", sense: "idle", gives: "very little" }] as const;
/** What each planet does in each of the twelve states at birth (BPHS 45.40-146). "!" opens a line that speaks of death, disease or someone's conduct with partners. */
const DOES: Record<Graha, string> = {
  Su: `!Poor digestion, many illnesses, heavy legs and heart pain.|Poverty, hard labour, quarrels, and losses in one's work.|Always cheerful, wise and helpful, strong, rich and favoured by rulers.|Generous and rich, a fine speaker, strong, good-looking, with many good deeds.|Lives away from home, unhappy, idle, fearful and short of temper.|!Drawn to others' partners, without kin, restless, and a carrier of tales.|Helpful and virtuous, with wealth, gems, land, new homes and warm friends.|Troubled by rivals, unsteady, thin and proud.|!Pain in the joints, money lost over love affairs, headaches and untruth.|Honoured by the learned, a scholar and poet, admired by rulers.|Cheerful and knowing, performs rites, moves among rulers, skilled in poetry.|!Drowsy, lives far away, money lost, and harm to the partner.`,
  Mo: `Respected but slow and given to pleasure, with loss of money.|!Ill, dull, with little money, hard, and tempted by what belongs to others.|!Long illness, much talk and bad conduct.|Famous, favoured by rulers, with vehicles and ornaments, and visits holy places.|!Waning: harsh, with eye trouble; waxing: beset by fear.|!Proud, with trouble in the feet, secret faults, and little money or peace.|First among people, honoured by kings, handsome, loving and virtuous.|!Talkative and virtuous; when waning, two marriages, illness and a hard temper.|When full: honour, vehicles, helpers, partner and children; when waning, none of it.|When strong: strength, music and an eye for beauty; when waning, bad conduct.|Rank, riches, and skill in love and play.|With Jupiter and waxing: greatness; alone: money lost over love, and a desolate home.`,
  Ma: `!Wounds, itching and sores.|Strong, rich and prominent, but untruthful and without scruple.|In the ascendant: poverty; elsewhere: rule over a town.|!Shines by merit and is honoured by rulers; in the 5th, loss of children and partner; with Rahu, a great fall.|!Always moving, with sores, quarrels in love and falling means.|Virtuous, rich in gems, fond of arms, a defeater of enemies and a help to his people.|Exalted: skilled in war, upright and rich; in the 5th or 9th: little learning; in the 12th: no family; elsewhere: a court scholar, rich and giving.|!Little virtue, ear disease and sharp pains, timid, with bad friends.|Strong: fond of sweet food; weak: low conduct and no honour.|Wealth through rulers, and a house full of gold, diamonds and coral.|Curious and playful, with friends and children; exalted, honoured by rulers and the good.|!Hot-tempered, without sense or money, off the right path, and ill.`,
  Me: `!In the ascendant: lameness and red eyes; elsewhere: given to pleasure and sly.|In the ascendant: full of good qualities; seen by malefics, poor; by benefics, well off.|Without learning or friends but respected; in the 5th, little joy from family and gains from rulers.|Giving, kind and good, deeply learned, clear in judgement, a check on the wicked.|Often at court, and fortune settles in the home.|The same as Gamana: often at court, and fortune settles in the home.|Exalted: rich and good at all times, a ruler or minister, devout, and freed at the end.|Gains by serving low people; and children who bring fame.|!Money lost in lawsuits, wasting from fear of rulers, unsteady, and no married joy.|!Honour, vehicles, coral, children, friends and fame for learning; in a malefic's sign, loose living.|!In the ascendant: skilled in music; in the 7th or 8th: loose living; in the 9th: good deeds and heaven.|!Poor sleep, neck trouble, quarrels with kin, and loss of money and honour.`,
  Ju: `Strong but soft of speech, fair-brown, with full cheeks, and afraid of rivals.|!Talkative and proud, troubled by rulers and rivals, with sores on limbs and face.|!Ill and without money, fond of song and dance, and drawn outside his own people.|Virtuous, happy and bright, a visitor to Krishna's holy places; exalted, great and very rich.|Bold, happy in friends, learned, rich in many ways and versed in the Veda.|Helpers, an excellent partner and fortune never leave the house.|A great speaker, rich in gems, elephants and chariots, and supremely learned.|Vehicles, honour, family, friends and learning; noble, and a lover of letters.|Always good food, vehicles, and fortune that never leaves the house.|Honoured by rulers, rich, knows law and ritual, and first among scholars of language.|Curious, very rich, the light of his circle, kind, strong, and a court scholar.|Foolish in every undertaking, lastingly poor, and without good deeds.`,
  Ve: `!Strong, but with tooth trouble, hot-tempered, poor and loose.|The nine gems and gold, lasting joy, victory and growing honour.|!In the ascendant, 7th or 10th: money lost to eye disease; elsewhere: large houses.|In a good sign: proud as an elephant, like a ruler, skilled in poetry and song.|!The mother's life is short; parted from his own people and afraid of rivals.|!Great wealth, pilgrimages and zeal, with disease of hands and feet.|First at court, full of virtue, rich, generous and a rider of horses.|!No income, trouble from rivals, parted from children and kin, ill, and no married joy.|!Hunger, illness and many fears; in Virgo, very rich and honoured by scholars.|A writer, clever, plays the lute and drum, good and very rich.|Like Indra: great in the assembly, learned, and fortune stays at home.|Works for others, finds fault, brave, talkative, and wanders the earth.`,
  Sa: `!Hunger and thirst, illness in childhood, and wealth later.|!Hard pressed by rivals, in danger, with sores, proud, and punished by rulers.|A lovely partner, wealth, royal favour, friends, many arts and fine speech.|Great virtue and wealth, clever, playful, bright, kind and devoted to Shiva.|Very rich, with children, takes his rivals' land, and a court scholar.|Foolish, without joy of family, always wandering without support.|Great stores of gems and gold, wise in policy and very bright.|!Ill, and unable to win a ruler's favour.|!Enjoys good food, but with weak sight and an unsteady, confused mind.|Upright, very rich, honoured by rulers, brave, and a hero in battle.|Land and money, happy, loved, and learned in poetry and the arts.|Rich, full of virtues, brave, defeats fierce enemies, and skilled in pleasure.`,
  Ra: `Much sorrow; in Aries, Taurus, Gemini or Virgo, wealth and grain.|!Sores, company of rulers, high honour, and never easy about money.|!Eye disease, fear of bad people, snakes and thieves, and falling means.|High place, good works, rising wealth, a chief at court, and success abroad.|Many children, learned, rich, giving and honoured by rulers.|Hot-tempered, without sense or money, crooked, mean and ruled by desire.|Learned but sparing, with many virtues, wealth and ease.|Always anxious, at law with rivals, without his own people, losing money, sly and thin.|Without food, dull, timid, and no joy of partner or children.|!A great disease hard to cure, sore eyes, fear of rivals, and loss of money and virtue.|!No settled place, drawn to others' partners and others' goods.|A store of virtues, with partner and children, brave, proud and very rich.`,
  Ke: `!In Aries, Taurus, Gemini or Virgo, great wealth; in other signs, growing illness.|!Skin disease, and fear of rivals, wind disorders, snakes and thieves.|!Eye disease, and fear of bad people, snakes, rivals and ruling houses.|Rich and upright, lives abroad, eager, sincere, and serves a ruler.|Many children and great wealth, learned, virtuous, giving, the best of people.|!Many illnesses, loss of money, hurts with his teeth, tells tales and blames others.|!Talkative, very proud, mean, loose, and clever in crooked arts.|!Known for bad deeds, at law with kin, wicked, and pressed by illness and rivals.|!Always hungry, poor and ill, and roams the earth.|!Disabled by illness, with a mark on the eye, insolent, and plots harm.|Loves dancers, loses his place, goes wrong, and roams in poverty.|Great wealth and grain, virtues, and time spent in pleasure.`,
};
export interface StateEffect { text: string; grave?: true }
/** Effects of the twelve states for each planet, in the order of SHAYANA_STATES. */
export const SHAYANA_EFFECTS: Record<Graha, StateEffect[]> = Object.fromEntries(GRAHAS.map((g) => [g, DOES[g].split("|").map((t) => (t[0] === "!" ? { text: t.slice(1), grave: true as const } : { text: t }))])) as Record<Graha, StateEffect[]>;

// ---------------------------------------------------------------- the twelve, worked from the birth

/** Number of the first sound of the name, 1 to 5 (the table under BPHS 45.34-37): a k chh d dh bh v = 1; i kh j dh n m sh = 2; u g jh t p y sh = 3; e gh t th ph r s = 4; o ch th d b l h = 5. */
const SOUND: Record<string, number> = {};
["अआकछडधभव", "इईखजढनमश", "उऊऋगझतपयष", "एऐघटथफरस", "ओऔचठदबलह"].forEach((row, i) => { for (const ch of row) SOUND[ch] = i + 1; });
// Plain Latin letters cannot tell the hard t, th, d, dh, n from the soft ones; the soft ones are far commoner at the start of a name.
const LATIN: [string, number][] = [["ksh", 1], ["chh", 1], ["sh", 2], ["ch", 5], ["kh", 2], ["gh", 4], ["jh", 3], ["th", 4], ["dh", 1], ["ph", 4], ["bh", 1], ["gy", 2], ["jn", 2], ["ai", 4], ["au", 5], ["ee", 2], ["oo", 3], ["a", 1], ["ā", 1], ["i", 2], ["ī", 2], ["u", 3], ["ū", 3], ["e", 4], ["o", 5], ["k", 1], ["q", 1], ["c", 1], ["x", 1], ["g", 3], ["j", 2], ["z", 2], ["t", 3], ["ṭh", 5], ["ḍh", 2], ["ṭ", 4], ["d", 5], ["ḍ", 1], ["n", 2], ["p", 3], ["f", 4], ["b", 5], ["m", 2], ["y", 3], ["r", 4], ["l", 5], ["v", 1], ["w", 1], ["ś", 2], ["ṣ", 3], ["s", 4], ["h", 5]];
/** The name's number from a name in Devanagari or Latin letters; null when its first sound is not in the book's table. */
export function nameNumber(name: string): number | null { const t = name.trim().toLowerCase(); return SOUND[t[0]] ?? LATIN.find(([k]) => t.startsWith(k))?.[1] ?? null; }

const ADD: Record<Graha, number> = { Su: 5, Mo: 2, Ma: 2, Me: 3, Ju: 5, Ve: 3, Sa: 3, Ra: 4, Ke: 4 };
export interface ShayanaInput {
  /** Number of the planet, Sun 1 to Ketu 9; of its star and the birth star, Ashvini 1; of the navamsha within the sign, 1 to 9 (or the running degree, 1 to 30); the ghatika running since sunrise, 1 to 60; the ascendant, Aries 1. */
  planet: number; star: number; navamsha: number; birthStar: number; ghatika: number; ascendant: number; name?: number | null;
}
/** The rule by itself (BPHS 45.31-37): planet x star x navamsha, plus birth star, ghatika and ascendant; what is left after twelves is the state. Its square plus the name's number, less twelves, plus the planet's own number, less threes, is the sub-state. */
export function shayanaNumbers(x: ShayanaInput): { total: number; state: number; sub: 0 | 1 | 2 | null } {
  const total = x.planet * x.star * x.navamsha + x.birthStar + x.ghatika + x.ascendant, state = mod(total - 1, 12) + 1;
  // A remainder of nought counts as the last of the row, in the state as in the sub-state (0 is the third, Vicheshta).
  return { total, state, sub: x.name ? (mod((mod(state * state + x.name, 12) + ADD[GRAHAS[x.planet - 1]]) % 3 - 1, 3) as 0 | 1 | 2) : null };
}
export interface ShayanaOptions {
  /** Instant of the sunrise before birth (`dayFacts(...).sunrise`), or the ghatikas gone since then. One of the two is needed. */ sunrise?: number; ghatikas?: number;
  /** The name, or the number of its first sound (1-5); without it no sub-state can be given. */ name?: string | number;
  /** Third factor: the navamsha within the sign (the verse as Santhanam reads it, default) or the running degree (Balabhadra's Hora Ratna, V. Subrahmanya Sastri on Jataka Parijata 2.85, and the Khemaraj gloss). */ by?: "navamsha" | "degree";
}
export interface ShayanaState { number: number; id: string; name: string; sense: string; effect: string; grave?: true; total: number; sub: (typeof SUB_STATES)[number] | null; source: string }
/** The twelve states of Shayana and the rest, for the birth chart. Null without the time since sunrise. */
export function shayanadi(c: Chart, o: ShayanaOptions): Record<Graha, ShayanaState> | null {
  const gone = o.ghatikas ?? (o.sunrise === undefined ? undefined : (c.jdUT - o.sunrise) * 60);
  if (gone === undefined || gone < 0) return null;
  const name = typeof o.name === "string" ? nameNumber(o.name) : (o.name ?? null), ghatika = Math.floor(gone + 1e-9) + 1;
  return Object.fromEntries(GRAHAS.map((g, i) => {
    const p = c.p[g], third = o.by === "degree" ? Math.floor(p.deg) + 1 : divisionOf(9, p.lon).part, r = shayanaNumbers({ planet: i + 1, star: p.nak + 1, navamsha: third, birthStar: c.p.Mo.nak + 1, ghatika, ascendant: c.ascSign + 1, name });
    const e = SHAYANA_EFFECTS[g][r.state - 1];
    return [g, { number: r.state, ...SHAYANA_STATES[r.state - 1], effect: e.text, ...(e.grave && { grave: e.grave }), total: r.total, sub: r.sub === null ? null : SUB_STATES[r.sub], source: "BPHS 45.30-146" }];
  })) as Record<Graha, ShayanaState>;
}
export interface StateNote { planet: Graha; text: string; grave?: true; source: string }
/** General rules on the twelve states (BPHS 45.147-155) that hold in this chart. */
export function shayanaNotes(c: Chart, s: Record<Graha, ShayanaState>): StateNote[] {
  const out: StateNote[] = [], add = (planet: Graha, verse: string, text: string, grave?: true) => out.push({ planet, text, source: "BPHS 45." + verse, ...(grave && { grave }) });
  for (const g of GRAHAS) {
    const id = s[g].id, h = c.p[g].house, good = benefic(c, g), resting = id === "nidra" || id === "shayana";
    if (good && id === "shayana") add(g, "147", "A benefic lying down does good at all times.");
    if (!good && id === "bhojana") add(g, "148", "A malefic that is eating spoils the matters of its house.");
    if (!good && id === "nidra" && h === 7 && !GRAHAS.some((x) => x !== g && !benefic(c, x) && aspects(x).includes(houseFrom(c.signs[g], c.signs[x])))) add(g, "149", "A malefic asleep in the 7th, unseen by another malefic, does good there.");
    if (!good && resting && h === 5) add(g, "150", "A malefic at rest in the 5th does good there.");
    if (!good && resting && h === 8) add(g, "151-152", "A malefic at rest in the 8th is read as a danger to life from those in power; a benefic with it or looking at it softens this.", true);
    if (!good && (id === "shayana" || id === "bhojana") && h === 10) add(g, "153", "A malefic lying down or eating in the 10th brings hardship through one's own deeds.");
    if (g === "Mo" && h === 10 && (id === "kautuka" || id === "prakasha")) add(g, "154", "The Moon at play or shining out in the 10th makes a royal yoga.");
  }
  return out;
}

// ---------------------------------------------------------------- the states of a whole chart

export interface StateHeld extends StateDef { /** Why it holds here. */ why: string; /** From the sign held, or from company, aspect, light or war. */ by: "sign" | "company" }
export interface PlanetStates { id: Graha; sign: number; age: (typeof AGE_STATES)[number]; waking: (typeof WAKING_STATES)[number];
  /** Every mood that holds, in the book's order; a planet can have one from its sign and others from its company. Phaladeepika and Saravali name none for a neutral's sign, so theirs can be empty. */ moods: StateHeld[]; lajjita: StateHeld[];
  /** What the book says when a state of the Lajjita group falls in this house (BPHS 45.19-23). */ notes: StateNote[] }
export interface StateOptions { /** Read the states in a division instead of the birth chart. */ n?: number; choice?: DivisionChoice;
  /** Friendship: natural and temporary together (default) or natural alone; the temporary part from the birth chart (default) or from the division. */ relations?: "compound" | "natural"; relationsFrom?: "rashi" | "division";
  /** Wakefulness by dignity (default) or by thirds of the sign (Khemaraj 30.3-5). */ waking?: "dignity" | "thirds"; moods?: MoodSchool }
/** Lords of a planet's places in the sixfold set of divisions, for the schools that ask whether it lies "in the divisions of benefics". */
const SIX = [1, 2, 3, 9, 12, 30];
export function planetStates(c: Chart, o: StateOptions = {}): PlanetStates[] {
  const n = o.n ?? 1, at = Object.fromEntries(GRAHAS.map((g) => [g, divisionOf(n, c.p[g].lon, o.choice)])) as Record<Graha, ReturnType<typeof divisionOf>>;
  const signs = Object.fromEntries(GRAHAS.map((g) => [g, at[g].sign])) as Record<Graha, number>, asc = divisionOf(n, c.asc, o.choice).sign, ties = o.relationsFrom === "division" ? signs : c.signs;
  const birth = n === 1 && !o.choice && o.relations !== "natural";
  const tie = (a: Graha, b: Graha) => (a === b ? 0 : o.relations === "natural" ? natural(a, b) : compound(a, b, ties)), sees = (a: Graha, b: Graha) => a !== b && aspects(a).includes(houseFrom(signs[b], signs[a]));
  const good = Object.fromEntries(GRAHAS.map((g) => [g, benefic(c, g)])) as Record<Graha, boolean>, lost = wars(c).map((w) => w.loser), list = (x: Graha[]) => x.join(", ");
  return GRAHAS.map((g) => {
    const s = signs[g], deg = n === 1 && !o.choice ? c.p[g].deg : at[g].deg, d: Dignity = birth ? c.p[g].dignity : signDignity(g, s, ties, o.relations), lord = LORDS[s], up = d === "exalted", home = d === "own" || d === "moolatrikona";
    const t = tie(g, lord), house = houseFrom(s, asc), others = GRAHAS.filter((x) => x !== g), withIt = others.filter((x) => signs[x] === s), seen = others.filter((x) => sees(x, g));
    const friends = (x: Graha) => tie(g, x) > 0, foes = (x: Graha) => tie(g, x) < 0, i = Math.min(4, Math.floor(deg / 6)), third = Math.min(2, Math.floor(deg / 10));
    const waking = o.waking === "thirds" ? (isOdd(s) ? third : 2 - third) : up || home ? 0 : d === "debilitated" || t < 0 ? 2 : 1;
    // Divisions of benefics or of malefics: more than half of the six places held, so a three-three split is neither.
    const kind = SIX.map((k) => LORDS[divisionOf(k, c.p[g].lon).sign]).filter((l) => good[l]).length, bright = g !== "Su" && g !== "Ra" && g !== "Ke" && !c.p[g].combust && (g !== "Mo" || good.Mo);
    const bad = withIt.filter((x) => x !== "Su" && !good[x]), fallen = d === "debilitated";
    const facts: Record<string, [boolean, string, "sign" | "company"]> = {
      exalted: [up, "exalted", "sign"], moola: [d === "moolatrikona", "in its moolatrikona", "sign"], own: [d === "own", "in its own sign", "sign"], home: [home, "in its own sign", "sign"], great: [!up && !home && t === 2, `${lord} is a great friend`, "sign"], friend: [!up && !home && t === 1, `${lord} is a friend`, "sign"],
      anyFriend: [!up && !home && t > 0, `${lord} is a friend`, "sign"], neutral: [!up && !home && t === 0, `${lord} is neutral`, "sign"], enemy: [!up && !home && t < 0, `${lord} is an enemy`, "sign"], fallen: [fallen, "in its sign of fall", "sign"],
      badCompany: [bad.length > 0, "with " + list(bad), "company"], badSign: [!up && !home && ["Su", "Ma", "Sa"].includes(lord), `in a sign of ${lord}`, "sign"], combust: [c.p[g].combust, "lost in the Sun's light", "company"], withSun: [withIt.includes("Su"), "with the Sun", "company"],
      goodParts: [kind > 3, `${kind} of 6 places belong to benefics`, "company"], badParts: [kind < 3, `${6 - kind} of 6 places belong to malefics`, "company"], bright: [bright, "clear of the Sun's light", "company"], beaten: [lost.includes(g), "beaten in a planetary war", "company"], pressed: [bad.length > 0 || lost.includes(g), lost.includes(g) ? "beaten in a planetary war" : "with " + list(bad), "company"],
    };
    const school = o.moods ?? "parashara", moods = MOODS[school].flatMap((m, k) => { const [ok, why, by] = facts[MOOD_TEST[school][k]]; return ok ? [{ ...m, why, by }] : []; });
    const shame = (["Ra", "Ke", "Su", "Sa", "Ma"] as Graha[]).filter((x) => withIt.includes(x)), watery = s % 4 === 3, foeWith = withIt.filter(foes), foeSees = seen.filter(foes), friendWith = withIt.filter(friends), friendSees = seen.filter(friends), stir = seen.filter((x) => !good[x] || foes(x));
    const held: [boolean, string, "sign" | "company"][] = [
      [house === 5 && shame.length > 0, "in the 5th with " + list(shame), "company"], [EXALT[g][0] === s || d === "moolatrikona", d === "moolatrikona" ? "in its moolatrikona" : "exalted", "sign"],
      [(!up && !home && t < 0) || foeWith.length > 0 || foeSees.length > 0 || withIt.includes("Sa"), !up && !home && t < 0 ? `in the sign of ${lord}, an enemy` : foeWith.length ? "with an enemy, " + list(foeWith) : foeSees.length ? "seen by an enemy, " + list(foeSees) : "with Saturn", !up && !home && t < 0 ? "sign" : "company"],
      [watery && foeSees.length > 0 && !seen.some((x) => good[x]), "in a watery sign, seen by " + list(foeSees) + " and by no benefic", "company"],
      [(!up && !home && t > 0) || friendWith.length > 0 || friendSees.length > 0 || withIt.includes("Ju"), !up && !home && t > 0 ? `in the sign of ${lord}, a friend` : friendWith.length ? "with a friend, " + list(friendWith) : friendSees.length ? "seen by a friend, " + list(friendSees) : "with Jupiter", !up && !home && t > 0 ? "sign" : "company"],
      [withIt.includes("Su") && stir.length > 0, "with the Sun, seen by " + list(stir), "company"],
    ];
    const lajjita = LAJJITA_STATES.flatMap((m, k) => (held[k][0] ? [{ ...m, why: held[k][1], by: held[k][2] }] : [])), has = (...ids: string[]) => lajjita.some((x) => ids.includes(x.id)), notes: StateNote[] = [];
    if (house === 10 && has("lajjita", "trishita", "kshudhita", "kshobhita")) notes.push({ planet: g, text: "In the 10th, this state brings many hardships in work.", source: "BPHS 45.19-23" });
    if (house === 5 && has("lajjita")) notes.push({ planet: g, text: "In the 5th, this state is read as grief over children.", grave: true, source: "BPHS 45.19-23" });
    if (house === 7 && has("kshobhita", "trishita")) notes.push({ planet: g, text: "In the 7th, this state is read as a danger to the partner.", grave: true, source: "BPHS 45.19-23" });
    if (has("kshudhita", "kshobhita")) notes.push({ planet: g, text: "The matters of the house it holds suffer.", source: "BPHS 45.11-18" });
    return { id: g, sign: s, age: AGE_STATES[isOdd(s) ? i : 4 - i], waking: WAKING_STATES[waking], moods, lajjita, notes };
  });
}
/** The test behind each mood, in the order of MOODS. */
const MOOD_TEST: Record<MoodSchool, string[]> = {
  parashara: ["exalted", "home", "great", "friend", "neutral", "enemy", "badCompany", "badSign", "withSun"],
  shambhu: ["exalted", "home", "anyFriend", "goodParts", "bright", "pressed", "enemy", "combust", "badSign", "fallen"],
  phaladeepika: ["exalted", "moola", "own", "anyFriend", "goodParts", "bright", "beaten", "badParts", "enemy", "fallen", "combust"],
  saravali: ["exalted", "home", "anyFriend", "goodParts", "bright", "beaten", "fallen", "combust", "badParts"],
};

// ---------------------------------------------------------------- the Moon's moments

export interface Moment { number: number; of: number; text: string; grave?: true }
const moments = (s: string): StateEffect[] => s.split("|").map((t) => (t[0] === "!" ? { text: t.slice(1), grave: true as const } : { text: t }));
/** Phaladeepika 4.12-19: the Moon's 60 doings, 12 states and 36 hours within one star. */
const KRIYA = moments("fallen from his place|practising austerity|!drawn to others' partners|a gambler|riding a great elephant|on a throne|a ruler of people|a destroyer of enemies|a commander|virtuous|!exhausted or dead|!beheaded|!hurt in hand and foot|a prisoner|lost|a king|studying the Vedas|asleep|of good conduct|a doer of duty|of good family|one who finds treasure|of a famous line|a skilled teacher|a slayer of foes|!ill|beaten by a foe|gone from his country|a servant|one who has lost his money|at court|a wise adviser|in charge of another's land|living with his wife|frightened by an elephant|afraid of battle|very timid|in hiding|a giver of food|falling into fire|hungry|eating rice|wandering|eating meat|!wounded by a weapon|being married|holding a ball|playing at dice|a king|in sorrow|in bed|served by enemies|among friends|a yogi|with his wife|eating sweet food|drinking milk|doing good|at ease|happy");
const AVASTHA = moments("away from home|dear to a great king|!life at risk in service|fit to rule|glad in the merits of his line|!ill|holding court|afraid|hungry|marrying a young woman|longing for a fine bed|eating well");
const VELA = moments("!headache|joy|a sacrifice|living in comfort|!eye disease|happiness|play with young women|!high fever|gold ornaments|tears|!swallowing poison|!love-making|!stomach ache|water play, laughter and painting|anger|dancing|food with ghee|sleep|giving|!toothache|a quarrel|a journey|excitement or madness|swimming|enmity|bathing at will|hunger|fear|gaining sacred learning|wantonness|company|fighting|a good deed|a bad deed|a cruel act|gladness");
/** Khemaraj 30.20-23: twelve states that run on from star to star, each 11 and a quarter ghatikas long. */
const PRAVASA = [["pravasa", "Pravasa", "travel; life away from home"], ["nashta", "Nashta", "loss of money"], ["mrita", "Mrita", "!fear of death"], ["jaya", "Jaya", "victory"], ["hasya", "Hasya", "laughter and love"], ["rati", "Rati", "pleasure"], ["muda", "Muda", "joy and play"], ["supta", "Supta", "!sleep, quarrel and a weary body"], ["bhukta", "Bhukta", "good food, yet worry and loss"], ["jvara", "Jvara", "!fever"], ["kampa", "Kampa", "!trembling"], ["susthita", "Susthita", "steadiness and ease"]];
export interface MoonMoments { star: number; starName: string; /** How much of the star the Moon has crossed, 0 to 1. */ gone: number; kriya: Moment; avastha: Moment; vela: Moment; pravasa: { number: number; id: string; name: string; text: string; grave?: true }; source: string }
export function moonMoments(c: Chart): MoonMoments {
  const width = 360 / 27, star = c.p.Mo.nak, gone = Math.min(1 - 1e-12, Math.max(0, (c.p.Mo.lon - star * width) / width));
  // The star is taken as 60 ghatikas, whatever the clock time the Moon needs for it, as in the star-age of the dashas.
  const pick = (list: StateEffect[]): Moment => { const i = Math.floor(gone * list.length + 1e-9); return { number: i + 1, of: list.length, ...list[i] }; };
  const k = Math.floor(((star + gone) * 60 * 4) / 45 + 1e-9) % 12, [id, name, text] = PRAVASA[k];
  return { star, starName: NAKSHATRAS[star].en ?? "", gone, kriya: pick(KRIYA), avastha: pick(AVASTHA), vela: pick(VELA), pravasa: { number: k + 1, id, name, ...(text[0] === "!" ? { text: text.slice(1), grave: true as const } : { text }) }, source: "Phaladeepika 4.12-20; Khemaraj 30.20-23" };
}

// ---------------------------------------------------------------- what each planet is doing: the 27 samayas

const SAMAYA = [["Snana", "bathing", "good family, children, respect, success and position"], ["Vastradharana", "putting on clothes", "gems, money, position and clothes"], ["Pundradharana", "putting on the sacred mark", "well loved, gains abroad, hard work and honour"], ["Upadesha", "teaching", "land, vehicles and happiness"], ["Shiva-puja", "worship of Shiva", "fond of land; rulers' anger, expense and lawsuits"], ["Aupasana", "tending the sacred fire", "wealth, with a liking for bad company"], ["Vishnu-archana", "worship of Vishnu", "!bile, grief, and high learning"], ["Vipra-aradhana", "honouring the learned", "good fortune, gains from land, victory and rich kin"], ["Namaskara", "bowing", "gentle speech, vehicles, and skill on either side of an argument"],
  ["Adri-pradakshina", "walking round the hill", "!stomach illness, lawsuits and fines"], ["Vaishvadeva", "offering to all the gods", "a place with the ruler, good family, steady progress"], ["Atithi-satkara", "welcoming a guest", "tricks, and gains of money"], ["Bhojana", "eating", "!ill, cast out of his circle, deceitful"], ["Ambhapana", "drinking water", "poor food and poor conduct"], ["Ahamkara", "pride", "pride, and quarrels with people"], ["Tambula", "chewing betel", "good position, high learning, money and fame"], ["Nripalapa", "talking with the king", "respect and piety"], ["Kirita-dharana", "putting on the crown", "high rank in the army, learning and wealth"],
  ["Ekanta-sambhashana", "private talk", "idle and soft-spoken"], ["Alasya", "idleness", "well taught but careless"], ["Shayana", "lying down", "!hot-tempered, ill, and at odds with the family"], ["Amrita-pana", "drinking nectar", "foolish and harsh to elders; other texts give good results"], ["Madhu-pana", "drinking honey wine", "health, good children, a beautiful partner and rich food"], ["Dhanarjana", "earning money", "respect, much wealth and skill"], ["Bhikshatana", "begging", "loss, and poor teaching"], ["Nidra", "sleeping", "!long illness, and drink"], ["Sambhoga", "being with the beloved", "low company, cunning and revenge"]];
export interface Samaya { number: number; name: string; sense: string; text: string; grave?: true; source: string }
/** Ascendant's sign number x the planet's x its Vimshottari years, less twenty-sevens (Jyotisharnava Navanitam, as given in the notes to Saravali 5.4). */
export function samayas(c: Chart): Record<Graha, Samaya> {
  return Object.fromEntries(GRAHAS.map((g) => { const k = mod((c.ascSign + 1) * (c.signs[g] + 1) * VIM_YEARS[g] - 1, 27), [name, sense, text] = SAMAYA[k]; return [g, { number: k + 1, name, sense, ...(text[0] === "!" ? { text: text.slice(1), grave: true as const } : { text }), source: "notes to Saravali 5.4, after Jyotisharnava Navanitam" }]; })) as Record<Graha, Samaya>;
}
