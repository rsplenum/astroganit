/**
 * Chamatkara Chintamani of Narayana Bhatta: each of the nine planets in each of the twelve houses, one verse each (Saturn in the 10th has two).
 *
 * Read from the Banaras edition of 1924 with its word order and Hindi, and checked against a Marathi edition of Shaka 1847 where a word was in doubt.
 * The two number their verses differently, so `at` here is planet.house: 1 the Sun, 2 the Moon, 3 Mars, 4 Mercury, 5 Jupiter, 6 Venus, 7 Saturn, 8 Rahu, 9 Ketu.
 * The poet often asks "without Mercury in the 11th, how can there be gain?"; such a verse is read as what that place gives.
 */
import { pen, say, type Found, type Part } from "./facts.ts";
import { GRAHAS, type Graha, type Kit } from "./kit.ts";
import type { BookRule } from "./rule.ts";

const { w, as, done } = pen("chamatkar");
/** House, topics, what follows, and any condition beyond the house itself. */
type Row = [house: number, topics: string, text: string, ...more: Part[]];
const page = (g: Graha, rows: Row[]) => rows.forEach(([h, t, text, ...more]) => w(`${GRAHAS.indexOf(g) + 1}.${h}`, t, text, `${g} in ${h}`, ...more));
const clear = (g: Graha) => (k: Kit): Found => say(!k.combust(g), `${k.name(g)} is clear of the Sun's light`, g);
as("house");

page("Su", [
  [1, "self", "+ Tall of body. || -[mind family] The heart aches over partner, children and kin. || illness- Wind and bile keep troubling the body. || -[travel wealth] Always wandering, and wealth rises and falls."],
  [2, "fortune home", "+ Great fortune, the comfort of cattle and vehicles, and money spent on good things. || -[family marriage gains] Quarrels in the family over the partner, and efforts for gain that come to nothing."],
  [3, "character fame", "+ Renowned for power and courage, always beats rivals in battle, goes to holy places and does well by the ruler. || -[siblings] Brothers and sisters are a cause of pain."],
  [4, "self", "+ Of striking beauty. || -[family travel rivals mind] At odds with kin, lives away from home, loses face in a contest with rivals, and the mind never finds peace."],
  [5, "mind learning", "+ A mind sharp as a blade of grass, versed in mantras and secret counsel. || loss-[children] Grief over the first child. || conduct- Takes pleasure in tricking others, hoards, and is careless. || death- The end comes from a disease of the belly."],
  [6, "rivals", "+ Destroys enemies. || ~[wealth] Money goes out on account of the ruler or of friends. || -[mother travel] Trouble through the mother's family or from animals, and distress on journeys from people of the wild."],
  [7, "gains mind", "- Small returns in buying and selling, steady worry, and envy of others that keeps sleep away. || illness-[marriage health] The partner suffers and the body has its pains."],
  [8, "work", "~ Always eager for work, and always in hardship. || conduct-[marriage character] Goes after partners from other lands and takes to things best left alone. || loss-[wealth] Wealth wears away through thieves or through delay. || illness- Disease of the private parts."],
  [9, "work mind", "~ Rises high by good works and by austerities done half unwillingly, yet the mind has no rest from worry. || conduct- Ill-natured. || -[siblings] A brother or sister is a cause of pain."],
  [10, "work", "+ Effort brings success like a ruler's. || -[mother family mind] The mother suffers, loved ones are parted, and weariness sets in."],
  [11, "gains work rivals", "+ Wealth comes through the ruler's door and riches of many kinds through a seal of office; enemies fall into the fire of this person's power. || -[children] Pain on account of children."],
  [12, "rivals", "+ Wins the day against opponents. || illness- A fault of the eyes, and pain in the body. || -[family travel wealth] Trouble from the father's brothers, and loss on the road."],
]);
page("Mo", [
  [1, "wealth self", "+ In Aries, Taurus or Cancer: a master of wealth, charming and full of joy.", "Mo sign Ar Ta Cn"],
  [1, "wealth self", "- In a sign other than Aries, Taurus and Cancer: poor and thin of body. || illness-[mind health] Slow of mind and hard of hearing.", "not Mo sign Ar Ta Cn"],
  [2, "wealth self marriage", "+ Gains of grain, great comfort of body, pleasure in love, and a charm few can resist."],
  [3, "wealth character fame siblings", "+ Earns by courage, keeps to austerity even amid pleasure, is bright with the fame of good deeds, and has much happiness from brothers and sisters."],
  [4, "work marriage children", "+ Always in charge of everything at the ruler's door, and well content with partner and children. || -[home] The early years do not know such comfort."],
  [5, "children mind wealth home", "+ Joy through children, a clear mind, gains of gems and land, and many returns from lending and trade."],
  [6, "rivals fame", "~ Shines even while at odds with the ruler; beaten enemies rise again and again, but without force. || conduct-[mother] Not devoted to the mother."],
  [7, "marriage wealth travel", "+ Comfort through marriage, wealth from trade along the roads, warm love for the partner, and a liking for sweet food. || conduct- Of a greedy heart."],
  [7, "self rivals", "- With the Moon in her dark half: thin, and overcome by opponents.", (k) => say(!k.waxing, "the Moon is in her dark half", "Mo")],
  [8, "mind rivals", "- Fears, enemies and tight places; the Moon here gives distress. || illness- Healers gather in the house and remedies are always on the boil: serious illness."],
  [9, "fortune fame self character", "+ Praised by the people, the learned and the bards; greatly fortunate from youth on, with comfort of body and daring."],
  [10, "work family fame marriage", "+ Does what is right, has happiness from kin and good from rulers and others, and is dearly loved amid new comforts. || -[children] Little happiness from the first child."],
  [11, "gains work home", "+ Honour, office and fine clothes come step by step from the ruler; riches and the partner are at ease in the home, and goods are gained. || -[work] Some work turns out amiss."],
  [12, "rivals family marriage", "- Worry over enemies, sorrow through the father's brothers and the mother's side, little love from the partner, and a wish left unfulfilled. || +[release wealth] Always spends on happy and worthy occasions. || illness- Worry over the eyes and other parts of the body."],
]);
page("Ma", [
  [1, "mind work", "- The heart burns, and just when work bears fruit a fresh setback comes, even to one brave as a second lion. || loss-[marriage family] Blows fall on the partner and the family. || illness- Danger from blows, iron and fire; pain in the head and eyes."],
  [2, "wealth family", "- Family and wealth are there and bring no joy: guards money as a monkey guards a necklace. || +[rivals] Whoever has lost an argument to this person does not stand up again."],
  [3, "character wealth", "+ Strength of arm, and wealth won by that arm. || -[siblings fame] More trouble through brothers and sisters than can be told, and austerities that others laugh at."],
  [4, "home family", "- No comfort worth the name from friends, even when other planets are kind. || +[wealth home work] Robes and land by the ruler's favour."],
  [5, "health", "+ Strong digestion. || loss-[children] Mars alone here takes away children, born or unborn. || conduct-[character mind] The mind leans to wrongdoing and always burns within."],
  [6, "rivals mind wealth", "+ Strong enemies cannot stand in battle even before this person's aides; wise; money melts away and comes again in plenty. || -[mother] No such happiness for the mother's brothers."],
  [7, "travel work", "- Ties of marriage and trade keep this person on the road with no way home. || -[rivals] Broken again and again by the blows of rivals. || loss-[marriage] Mars here breaks the couple: the partner is lost."],
  [8, "fortune family work", "- Other planets, however well placed, can do nothing to help: a friend treated well turns enemy, and effort meets with obstacles."],
  [9, "fortune mind", "+ Fierce of mind, with strong fortune and wealth. || loss-[siblings] The eldest brother, or the partner's, is not there. || -[gains] Courage goes to waste, and little is left at the end."],
  [10, "work fame home", "+ Glad events fill the house, people give their service, and even from a humble start this person rises unaided to be the ornament of all, like a second lion."],
  [11, "gains fame wealth", "+ Puts down enemies, is well received by sheer force even when harsh of speech, and grows rich by cattle and vehicles. || -[children] Children suffer. || -[wealth] At the end, ill talk of others empties everything once."],
  [12, "fame rivals", "- False reports, fear of thieves, quarrels, and suffering that hangs on other people's will. || loss-[wealth] Wealth is destroyed. || illness- Hurt by iron weapons, even with a hundred eyes to keep watch."],
]);
page("Me", [
  [1, "self mind work", "+ Wipes out the harm of other planets; a great mind that earns by speech or writing, a body bright as gold, and knowledge of healing. || illness- Hard to cure when ill."],
  [2, "mind fame wealth", "+ Wise and strong of arm, shines in an assembly like Vyasa himself, gives like the wishing tree, and tastes pleasures as a bee does flowers."],
  [3, "work character siblings", "+ Befriends merchants and lives by trade, wins over by wit those whom no one can win, is modest, and younger brothers and sisters cling to this person as creepers to a tree. || ~[release] Either enjoys a great deal or gives it all up."],
  [4, "work learning family", "+ Moves among fine friends, holds a special charge at the ruler's court, and is a writer or one whose words others write down. || -[father wealth] The father's wealth does not come."],
  [5, "mind wealth", "+ A mind that brings in money. || loss-[children] In the early years a pregnancy does not hold. || conduct- A good deal of deceit and of harmful rites."],
  [6, "rivals", "~ At odds with people, and holds enemies in check. || +[wealth learning] Learns from ascetics, spends well, deals in treasures and makes money by force of effort. || illness- Wind is held up in the body."],
  [7, "marriage", "+ Brings happiness to the partner. || illness-[marriage] Little vigour in love."],
  [7, "self wealth", "+ When Mercury is clear of the Sun: a body that shines like gold, and riches no one can match.", clear("Me")],
  [8, "fame wealth marriage", "+ Known at home and in other lands, gains treasure from the ruler or by trade, and has play and affection in love. || death+ Lives a hundred years."],
  [9, "fortune mind character", "+ Righteous and very wise, initiated in rites or bathed in the Ganges, a sun that lights up the family, mighty through the ruler, and a check on foul tongues."],
  [10, "work fame father", "+ Says little and gains much; worthy of respect, with the father's wealth, and with power to reward and to punish as a just ruler does."],
  [11, "gains self children", "+ Gain, charm and freedom from debt; can give well at a wedding in the family and send the learned away content."],
  [12, "home rivals wealth", "+ The learned come to the house, enemies take fright in battle, and no rogue gets to enjoy the store of gold."],
]);
page("Ju", [
  [1, "self character", "+ Carries weight by virtue; well dressed, happy and bright of body. || ~[wealth] Wealth goes out on living well. || death+[release] A good state is to be expected after this life. || illness- Little vigour."],
  [2, "learning work", "+ A mind for poetry, and the strength to command and to punish. || -[wealth] Money comes with difficulty and will not stay, whatever the effort. || illness- A fault of the mouth, and quickly worn out by pleasures."],
  [3, "siblings", "+ Happiness from brothers and sisters. || conduct- Smallest among the small, ungrateful, and no true friend to friends. || -[gains] Even when luck rises, the gain is less than it should be."],
  [4, "home fame rivals", "+ Horses neigh at the gate, the learned chant the Veda there, and rivals come to serve. || -[mind] Even so, the heart burns within."],
  [5, "mind learning", "~ A mind set on pleasure; a talker, a planner or a writer. || +[children wealth] A child brings great prosperity. || -[gains] Trouble comes just as the fruit is ripe."],
  [6, "rivals", "+ Destroys enemies, is proud of strength, and is beaten by no one in battle; has the comfort of cattle. || illness-[health mother] Ill, and the mother is ill too. || -[mother] The mother's brothers do not share in that comfort."],
  [7, "mind wealth self", "+ Great understanding and great riches; stands above the rest of the family, and is as handsome as the god of love. || ~[marriage] Proud, and not much drawn to love."],
  [8, "home", "- Soon leaves the father's house. || death-[longevity home] Neither that house nor the body lasts long. || illness- The body does not stay free of illness for long. || death+[release] Reaches heaven at the end."],
  [9, "fortune home fame family", "+ A house of four storeys, dear to the ruler and to the learned, with kin who are modest. || -[fortune] Religious duty falls short through laziness."],
  [10, "work home father fame", "+ A flag flies over the hall and pictures fill the house; brighter than father and forefathers, and feeds many every day. || -[children] Does not find contentment in children."],
  [11, "gains mind father children", "+ Gold, silver and whatever else is wanted can be had; the sages call this person wise; carries the father's burden and has five children. || ~[wealth] The wealth serves others more than it serves splendour."],
  [12, "release fame wealth", "- Spends on good causes but with pride, so there is no fame in it, and does things that destroy wealth. || conduct- The mind turns to cheating others."],
]);
page("Ve", [
  [1, "self marriage work", "+ With Venus in sound condition: a fine body, fine company, plenty of love, fine deeds and fine comforts.", (k) => say(!k.unable("Ve"), "Venus is neither fallen, in a foe's sign nor lost in the Sun's light", "Ve")],
  [2, "self mind wealth marriage", "+ A lovely face and sweet speech, a fine mind, beautiful clothes, and a wish for a beautiful partner."],
  [3, "siblings", "+ Kin are not lost. || ~[marriage children] Little pleasure in love, and not content even with the happiness of children. || -[character] Though a commander, loses heart when it is time to give or to fight."],
  [4, "fame home mother", "+ Stands higher than others and need not care for their anger or favour; the house is filled with gifts from dependants; looks after the mother from birth."],
  [5, "children wealth learning", "+ A good child, aims gained by effort, abundance, good counsel and sweet food, and the power to write poetry."],
  [6, "rivals wealth work", "- Enemies thrive as if fed on nectar, spending is just as high, work already finished goes wrong, and bad advice brings pain. || -[father] No happiness from elders."],
  [7, "marriage children", "+ The partner brings a jewel of a child; fond of pleasure, lives away from home, makes little effort, and charms everyone. || illness- No comfort in the hips and waist."],
  [8, "home", "+ The comfort of cattle and vehicles. || ~[wealth work] Success comes the hard way, and debts grow again even as they are repaid. || death+ Lives long and well. || conduct- Petty and harsh in speech."],
  [9, "wealth fortune siblings", "+ The whole town pays interest to this person; the house is known by its flag of religion; happiness from brothers and sisters, and comfort of body."],
  [10, "wealth work", "+ Gold by the scale comes through a priest's work, public show or daily disputes. || loss-[children] The seed of the family is held back. || -[mind] Loss comes from one's own mistake and nothing else."],
  [11, "gains self fame character", "+ Gains, beauty, good nature, bright fame, love of truth and many virtues; great pleasures and power, like a ruler."],
  [12, "release", "+ Comfort from play and good works; now and then money comes, and the heat of bile settles. || -[fame family] Virtue and fame run down; always at odds with friends and at variance with people."],
]);
page("Sa", [
  [1, "wealth character", "~ Full of wealth, full of craving, quarrelsome, and coarse of sight. || conduct- A look like poison that brings others anguish; eaten up by envy. || illness- The body is troubled by disease."],
  [2, "family travel wealth", "~ Leaves the family in search of comfort, and then there is nothing this person does not enjoy; gains from metals. || conduct- Speaks bitter words even to friends."],
  [3, "mind character", "~ Neither company nor work cools the mind; speaks to the point, holds firm hopes and is happy, yet wears a sour face even when honoured. || -[fortune] Good fortune never comes without obstacles."],
  [4, "home father mother family", "- The father's wealth and house go far away; blame from kin; father and mother suffer; losses in house and vehicles. || illness- Disease of wind."],
  [5, "children wealth mind", "- Sorrow on account of children, unsteady riches, a mind that is not clear, little love for gods or grammar, and quarrels with friends. || illness- Pain in the chest and belly."],
  [6, "rivals work home", "+ Need fear no enemy, ruler or robber; no fighter stands up to this person; has buffaloes and other cattle. || loss-[mother] The mother's brothers are lost."],
  [7, "marriage wealth mind", "- Good partner, friend and wealth do not stay long; without drive, downcast and unsettled. || illness-[marriage] Husband and wife are both ill. || conduct- Small of mind and greedy."],
  [8, "mind", "~ Sees small faults, so no one can play a trick on this person. || loss-[family wealth] Parted without cause from those who are close, and wealth is destroyed. || illness- Ill."],
  [9, "character fortune release", "~ Bitter of mind but not of conduct; loves yoga, is driven by passion, and either works on or renounces the world. || -[family mind] Grief through friends, from a low state of mind."],
  [10, "work", "~ Well-being grows slowly, victory in strife is slow, and earnings are small. || loss-[mother father] Father and mother are not there; raised on goat's milk and by own strength. || conduct- Does harsh things everywhere because of holding power."],
  [10, "home wealth", "- The treasure laid up and the crops sown are lost, by a plain cause or by fate. || loss-[mother father] No happiness from the mother, and the father is not seen in childhood."],
  [11, "gains wealth mind character", "+ Lasting wealth and a steady mind; illness does not stay; brave, and craftier than a hundred others. || death+ Life is long. || loss-[children] Children do not stay."],
  [12, "travel home", "~ Happy out of doors and abroad, not at home. || conduct- Without courage or without shame. || illness- Weak of sight."],
  [12, "rivals fortune", "+ As lord of the ascendant here, destroys enemies and enjoys the fruit of sacrifices.", (k) => say(k.lord(1) === "Sa", `Saturn rules the ascendant, ${k.signName(k.sign("As"))}`, "Sa")],
]);
page("Ra", [
  [1, "rivals", "+ Breaks the strength of enemies. || conduct- Cannot keep to a given word. || -[marriage] Not content in marriage, whatever it offers."],
  [2, "wealth", "+ Guards wealth without fear. || loss-[family] The family is ruined and the close circle lost. || conduct- Speaks untruth. || -[rivals] In danger from weapons, and comes under the power of bad people."],
  [3, "character siblings fortune", "+ Neither elephant nor lion is a match for this arm; the whole world becomes a brother; once fortune has come there is no need to strive."],
  [4, "mind", "- A fire burns in the heart that nothing outside can cool. || illness-[mother] The mother's body is not free of illness."],
  [4, "home work", "+ In Aries, Cancer or a sign of Mercury: the very friend of the ruler.", "Ra sign Ar Cn Ge Vi"],
  [5, "children", "+ Gives children. || -[marriage mind] Worry over the partner heats the heart; no device helps beyond what fate allots. || illness- Disease of the belly, with no good way to eat."],
  [6, "rivals mind wealth", "+ Burns down a forest of enemies; strength, mind, wealth and a steady heart come with it, and no one on earth is this person's equal."],
  [7, "mind fame", "- Tossed about as by fire under a pan; separation and blame do not die down. || loss-[marriage] The partner is lost to a wasting disease."],
  [8, "fame fortune", "~ Praised by rulers and the learned, blamed by kin; fortune comes once and falls come many times. || -[father family wealth] The father's wealth and the people around leave. || illness- A knot in the belly from overwork."],
  [9, "fortune character family fame", "+ Wise, does not forget a kindness, looks after kin, is honoured for virtue, lights up an assembly, and loves gods and holy places; lively and kind."],
  [10, "marriage", "+ Much enjoyment of love. || -[character mind] Proud through the company of foreigners, and too harassed by people to lie down in peace. || conduct- Spends money on drink and does cruel work."],
  [11, "gains work children", "+ Always gains through foreigners, goes about proudly with servants, has no need to go abroad, and has the happiness of children. || conduct- Takes what is others', makes trouble and befriends rogues."],
  [12, "mind work family", "- Low spirits, effort that turns to harm, friendship with the bad and enmity with the good. || +[release] In the end the wish of the heart is fulfilled. || illness- Sharp pain in the side."],
]);
page("Ke", [
  [1, "family mind marriage", "- Brings distress to kin; fear of bad people, unease, worry over partner and family, and always upset. || illness- Pain from wind in many forms."],
  [2, "work wealth family", "- Uneasy on account of the ruler, loss of grain, opposed by the family, and no one speaks kindly. || illness- Disease of the mouth."],
  [2, "family wealth", "+ In its own sign, or a sign of Mercury: very great happiness.", "Ke sign Sc Ge Vi"],
  [3, "rivals wealth fame", "+ Destroys enemies; wealth, pleasures, power and brilliance, along with disputes. || -[family mind] Friends are lost; troubled by fear, alarm and worry. || illness- Lasting pain in the arms."],
  [4, "mother home father", "- Never any comfort from the mother or from friends; the father's wealth is lost; restless, and not long in the same home."],
  [4, "family", "+ In its exaltation: happiness from kin.", "Ke exalted"],
  [5, "mind children work", "- Own way of thinking brings pain; few children; serves others though strong. || illness-[siblings] Brothers and sisters suffer from blows, wind and the like."],
  [6, "rivals health home", "+ Enemies are destroyed, the body stays healthy and diseases end; the comfort of cattle. || -[mother mind] Humbled by the mother's brother, and small of mind."],
  [7, "travel wealth marriage", "- Much worry over the road and turning back from it; own wealth lost, or danger from water; the partner and others suffer; spending and unrest."],
  [7, "gains", "+ In Scorpio: always brings gain.", "Ke sign Sc"],
  [8, "travel wealth", "- Danger from vehicles and the like, and own money is held up. || illness- Piles and other troubles of the lower gut."],
  [8, "wealth", "+ In Scorpio, Virgo, Aries, Taurus or Gemini: gain of money.", "Ke sign Sc Vi Ar Ta Ge"],
  [9, "fortune children", "+ Suffering ends, fortune grows through foreigners, and there is a longing for a child. || -[siblings fame] Trouble for brothers and sisters; austerity and gifts are laughed at. || illness- Disease of the arms."],
  [10, "father fortune travel", "- No happiness from the father; unlucky and in hardship, and hurt by vehicles."],
  [10, "rivals", "+ In Taurus, Aries, Scorpio or Virgo: destroys enemies.", "Ke sign Ta Ar Sc Vi"],
  [11, "gains fortune learning self", "+ Every kind of gain; fortunate, learned, good to look at, well built, well dressed and brilliant. || illness-[children] The children are unlucky and suffer in the belly."],
  [12, "release fame rivals", "+ Always like a ruler, spends on good things, and destroys enemies in battle. || -[mother] No comfort from the mother's brothers. || illness- Pain in the lower belly, private parts, feet and eyes."],
]);

export const RULES: BookRule[] = done();

/*
 * Every one of the 109 verses on places has a rule. Left out of single verses, and why.
 * 1.12: whether gain makes this person settle in one place is garbled in both editions. 2.2: the two commentaries read the half on love of family in opposite ways. 2.11: says the children are daughters; the sex of children is not told here.
 * 6.2: "what is fine about the family" gives no result. 8.1: how the power of others covers this person's affairs is unclear. 9.5: the Marathi edition adds a word on sons and daughters.
 * 6.1: "a sound Venus" is taken as neither fallen, in a foe's sign nor lost in the Sun's light. 9.2: Ketu's own sign is taken as Scorpio. 9.10: the Hindi takes the four signs as the birth sign, the Marathi as Ketu's; the second is followed, as in 9.2, 9.7 and 9.8.
 * The opening and closing verses are praise. The Marathi edition prints six verses on women's charts at the end; they are not part of this book and are not taken.
 */
