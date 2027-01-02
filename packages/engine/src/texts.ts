/**
 * The words of the reading. FIRST DRAFT, written for this product and not copied from any book or site.
 * Every line is waiting for the Jyotishi to approve, change or strike out (docs/JYOTISHI.md).
 */
import type { Graha } from "./zodiac.ts";

export const TEXT_STATUS = "draft" as "draft" | "approved";

export const HOUSES = [
  { name: "self", area: "body, character and direction" }, { name: "means", area: "savings, speech and family" },
  { name: "effort", area: "courage, skills and siblings" }, { name: "home", area: "mother, home and peace of mind" },
  { name: "creation", area: "children, learning and talent" }, { name: "contest", area: "work under pressure, debts and rivals" },
  { name: "partnership", area: "marriage and agreements" }, { name: "depths", area: "change, shared money and hidden things" },
  { name: "fortune", area: "faith, father, teachers and long journeys" }, { name: "action", area: "work, standing and public life" },
  { name: "gains", area: "income, friends and wishes" }, { name: "release", area: "rest, spending, distance and the inner life" },
];

export const ASC = [
  "You meet life head-on. You start quickly, dislike waiting, and are at your best with something to win.",
  "You are steady and hard to hurry. You trust what you can touch, build slowly, and keep what you build.",
  "Your mind is always in motion. You learn by talking, connect people and ideas, and need variety to stay well.",
  "You feel first and think after. Home, memory and belonging matter, and you protect your own fiercely.",
  "You carry yourself with warmth and pride. You want to be useful in a way that is seen, and you give generously when respected.",
  "You notice what others miss. Careful, helpful and exact, you improve whatever you touch, including yourself.",
  "You look for balance. You weigh both sides, value fairness and beauty, and do your best work with a partner.",
  "You go deep or not at all. Private, loyal and strong-willed, you come back stronger from whatever breaks you.",
  "You need a horizon. Hopeful and frank, you learn by travel and teaching, and dislike small rooms and small minds.",
  "You climb. Patient, practical and dry-humoured, you take responsibility early and grow lighter with age.",
  "You think for yourself. Friendly yet detached, you care about people in groups and ideas ahead of their time.",
  "You soak up the mood of a room. Imaginative and kind, you need quiet to find where you end and others begin.",
];
export const MOON = [
  "Feelings arrive fast and leave fast. Action calms you more than advice.", "You settle through comfort, routine and good food. Sudden change unsettles you.",
  "You think your way through feeling. Talking or writing it out is how you rest.", "Your moods run with the tide. Care given and care received are your food.",
  "You need to be appreciated, and you bloom when you are. A slight stays with you.", "You soothe yourself by putting things in order. Worry is the shadow of that gift.",
  "Harmony is a need, not a preference. You find it hard to be content alone for long.", "You feel intensely and say little. Trust, once given, is total.",
  "You recover through hope, movement and meaning. Heaviness does not suit you.", "You keep feelings under control and take comfort in getting things done.",
  "You step back to understand what you feel. Friends steady you more than family does.", "You feel what others feel. Music, water, prayer or sleep restore you.",
];
export const NAK_TEXT: [symbol: string, deity: string, text: string][] = [
  ["horse's head", "the Ashvins, healers", "quick to help and quick to begin"], ["womb", "Yama", "able to bear what others cannot, with strong wants"],
  ["blade", "Agni", "sharp, honest and able to cut through"], ["cart", "Brahma", "magnetic, creative and fond of beauty that lasts"],
  ["deer's head", "Soma", "curious and gentle, always looking for something finer"], ["teardrop", "Rudra", "stormy and clear by turns, renewed by upheaval"],
  ["quiver", "Aditi", "able to return and begin again, generous and light"], ["cow's udder", "Brihaspati", "nourishing, dutiful and trusted with responsibility"],
  ["coiled serpent", "the Nagas", "penetrating, private and hard to deceive"], ["throne", "the ancestors", "proud of lineage and natural in authority"],
  ["front of a couch", "Bhaga", "warm, artistic and fond of good company"], ["back of a couch", "Aryaman", "dependable in promises, friendship and marriage"],
  ["hand", "Savitar", "skilled with the hands and quick with a remedy"], ["bright jewel", "Tvashtar", "a designer's eye, elegant and exact"],
  ["shoot in the wind", "Vayu", "independent, flexible and best left free"], ["archway", "Indra and Agni", "single-minded once a goal is chosen"],
  ["lotus", "Mitra", "devoted, able to make friends in strange places"], ["earring", "Indra", "protective, senior before their time, private about burdens"],
  ["bundle of roots", "Nirriti", "drawn to the bottom of things, unafraid to start over"], ["fan", "the Waters", "persuasive and hard to defeat"],
  ["elephant's tusk", "the All-gods", "principled, patient and finally victorious"], ["ear", "Vishnu", "a listener and learner who carries tradition onward"],
  ["drum", "the Vasus", "rhythmic, prosperous and at home in groups"], ["empty circle", "Varuna", "a healer who keeps secrets and needs solitude"],
  ["sword", "Aja Ekapada", "intense and idealistic, willing to burn for a cause"], ["twins", "Ahir Budhnya", "deep, calm and restrained, wise with age"],
  ["fish", "Pushan", "a kind guide who sees others safely home"],
];
export const GRAHA_THEME: Record<Graha, string> = {
  Su: "confidence, authority and father", Mo: "mind, mother and comfort", Ma: "drive, courage and property", Me: "speech, trade and learning",
  Ju: "wisdom, children and good fortune", Ve: "love, art and comfort", Sa: "work, patience and time", Ra: "ambition and the unfamiliar", Ke: "letting go and seeing plainly",
};
/** Planet by house, 1 to 12. */
export const IN_HOUSE: Record<Graha, string[]> = {
  Su: ["You are visible whether you mean to be or not. Lead, but let others finish their sentences.", "You earn through authority and speak plainly. Money and family pride are close cousins here.", "Courage and a strong voice. You do well writing, selling or running your own thing.", "Your standing depends on a settled home, and a parent's influence is strong.", "Talent wants a stage. You teach and create well, and care about your children's honour.", "You win against odds. Service, health, law or competition suit you.", "You choose strong partners. Marriage works when neither has to be the boss.", "You go through deep changes of identity, and you understand what others hide.", "Principles guide you. A father or teacher shapes the path, for good or as something to grow past.", "Made for public work. Position comes, and is kept by keeping your word.", "Powerful friends and steady gains. Aim high; your circle will match it.", "You recharge away from the crowd. Work abroad, in institutions or behind the scenes suits you."],
  Mo: ["You are open and changeable, and people sense your mood at once.", "Income ebbs and flows; food, family and a kind voice are your wealth.", "A restless, imaginative mind that needs to express itself daily.", "Home is where you are whole. A close bond with mother, land or homeland.", "A tender, playful heart. You love children and make things from feeling.", "You worry over work and health; routine and useful service settle you.", "You look for a caring partner and feel incomplete alone. Choose calm over charm.", "Feelings run deep and hidden. You read a change of mood before others notice it.", "Faith comes naturally, and travel or teachers lift your spirits.", "You work well with the public. Reputation moves with your mood, so keep steady habits.", "Friends are family, and wishes come true through people.", "You need more rest and solitude than others. Dreams and distant places call."],
  Ma: ["Bold and direct, with energy to burn. Exercise is medicine; haste is the risk.", "You fight for money and speak sharply when tired. Count to ten, then spend.", "Fearless initiative. You make your own luck by moving first.", "Heat in the home. Property comes, and so do arguments, unless you build something together.", "Competitive mind, good for sport, engineering and strategy.", "Rivals strengthen you. Among the best places for winning a hard contest.", "Passion and friction in partnership. A partner with their own fire balances it.", "You handle crisis well. Avoid needless risk and settle debts early.", "You act on what you believe, and argue for it. Pilgrimage by effort, not by comfort.", "Drive that gets results. Technical, uniformed or independent work suits you.", "You go after goals and get them; friends are fellow fighters.", "Energy leaks into worry or late nights. Give it a hidden task, a craft or a practice."],
  Me: ["Quick, youthful and talkative. You think on your feet.", "You earn with words and numbers, and know the price of things.", "Writing, media, trade and short trips come easily.", "A house full of books and conversation, and a learned streak from the mother's side.", "A clever, playful intellect; good at teaching, code, markets or games.", "You solve problems for a living. Do not let the mind argue with itself at night.", "You need a partner you can talk to. Agreements and clients are your field.", "A researcher's mind, good with what is hidden: tax, psychology, investigation.", "You study widely and publish or teach what you find.", "Work built on communication. Several roles at once keep you happy.", "Gains through networks and information; many acquaintances.", "Imagination and foreign ideas. Write things down, as thoughts drift away."],
  Ju: ["Goodwill surrounds you. Optimism and good counsel are your protection.", "Wealth through wisdom; a truthful voice and a generous table.", "Learning turned into action, though you may wait to be sure.", "A peaceful home, a good education and inner contentment.", "Blessings through children, students and creativity. A gifted teacher.", "You serve well and defeat rivals by fairness. Watch excess in food and promises.", "A wise or well-placed partner, and marriage as a source of growth.", "Protection in crisis; interest in hidden knowledge; shared money needs honest books.", "Among the best places: teachers, faith and fortune arrive on time.", "A respected career in guidance, law, teaching or finance.", "Gains that grow with good company. Help others win and you do too.", "Generous to a fault, protected from afar, drawn to quiet practice."],
  Ve: ["Charm and taste. People like you first and learn why later.", "Earns through beauty, food, voice or finance, and enjoys spending it.", "Artistic hands and pleasant speech; affectionate siblings or neighbours.", "A lovely home, vehicles and comfort. You need beauty around you to rest.", "Romance and art. You create best when in love with the subject.", "Love meets duty. Small irritations matter; good at healing and design work.", "Partnership is central and usually sweet. Do not lose yourself in it.", "Intense private bonds; gains through a partner or inheritance.", "Love of travel, culture and grace; fortune through people of taste and through the arts.", "A career in art, hospitality, luxury or diplomacy, and a well-liked name.", "Pleasant friends and pleasant gains. Wishes come easily; choose worthy ones.", "Private pleasures, foreign comforts and quiet generosity."],
  Sa: ["Serious early, lighter later. You carry weight and are trusted for it.", "Money comes slowly and stays. Speak a little more warmly than you feel.", "Courage built by persistence. You outlast louder people.", "Distance or duty in the early home; your own foundations are laid late and laid well.", "Creation takes time. Children or projects bring responsibility and depth.", "You wear down any obstacle. Excellent for service, law and long tasks.", "Marriage is serious: later, older or tested, and then lasting.", "You learn patience from difficulty, and endure what would tire others.", "Faith is earned, not inherited. Duty to elders matters.", "A slow, sure climb to real authority. Never cut a corner here.", "Lasting gains after long effort, and a few loyal, older friends.", "You need solitude and spend carefully. Service in quiet places brings peace."],
  Ra: ["You reinvent yourself. Unusual, magnetic, never quite like the rest.", "An appetite for wealth; earn from new or foreign fields, and check the fine print.", "Daring communication and technology; bold moves pay.", "A home far from the first one, and restlessness until you choose where you belong.", "Unusual talents and unconventional ideas; avoid gambling with what you cannot lose.", "You beat rivals by methods they did not expect.", "A partner from another background, or a marriage with its own rules.", "Drawn to mysteries and sudden change. Keep records and good advisers.", "You question inherited belief and find your own teacher.", "Big ambition and sudden rise. Build substance under the visibility.", "Large networks and large gains, often from new fields.", "Foreign lands, vivid dreams and hidden spending. Guard your sleep."],
  Ke: ["Inward and hard to read. You know things without knowing how.", "Little interest in display. Family speech may be spare or blunt.", "Quiet courage; you act without needing an audience.", "At home nowhere and anywhere. Peace comes from within.", "Sharp intuition and old skills; worldly praise matters less.", "Enemies lose interest. A gift for healing and detailed work.", "You need space inside closeness. A partner who respects silence suits you.", "A natural researcher of the hidden, calm in crisis.", "Direct spiritual experience over ritual.", "You do the work and forget the credit. Remember to ask for it.", "Few friends, few wants, unexpected gains.", "The classic seat of release: meditation and solitude come easily."],
};
export const DASHA: Record<Graha, string> = {
  Su: "a time to stand up and be counted: position, responsibility, father and health habits come forward",
  Mo: "a time of feeling, home and people: moves, care, mother and public contact come forward",
  Ma: "a time of action: property, contests, old problems faced at last and quick decisions come forward",
  Me: "a time of learning and trade: study, writing, business and contracts come forward",
  Ju: "a time of growth: teachers, children, faith, study and honest gain come forward",
  Ve: "a time of relationship and comfort: love, marriage, art, vehicles and income come forward",
  Sa: "a time of work and settling accounts: discipline, delays that teach, elders and lasting results come forward",
  Ra: "a time of ambition and the unfamiliar: sudden rises, foreign links and restlessness come forward",
  Ke: "a time of letting go: endings, study, research and the inner life come forward",
};
/** Simple customary practices. Nothing for sale, nothing that replaces a doctor, lawyer or accountant. */
export const PRACTICE: Record<Graha, string> = {
  Su: "Rise before the Sun, offer water at dawn, and keep your word to your father and seniors.",
  Mo: "Keep regular sleep, spend time near water, and look after your mother or someone who mothered you.",
  Ma: "Train the body daily, give blood if you are able, and settle quarrels with brothers and sisters.",
  Me: "Write every day, feed birds or green fodder to a cow, and tell the exact truth in small matters.",
  Ju: "Learn from a teacher, teach someone younger, and give time or food on Thursdays.",
  Ve: "Keep your surroundings clean and beautiful, honour your partner, and make something with your hands.",
  Sa: "Do the dull work first, help labourers and the old, and be on time.",
  Ra: "Clear clutter, avoid shortcuts, and give to people who are strangers to you.",
  Ke: "Sit in silence daily, care for a dog or another animal, and give away what you no longer use.",
};
