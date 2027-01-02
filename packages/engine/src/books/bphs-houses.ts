/**
 * Brihat Parashara Hora Shastra, chapters 12 to 24: what each house brings, and the lord of each house in each house.
 * Chapter 24 runs in order, so the verse gives the two houses: the lord of house 1 + (v - 1) / 12 in house 1 + (v - 1) mod 12. Its verse 37 is printed
 * "in the 2nd" in our library, twice over; the order of the chapter, and verse 38, make it the 1st.
 * "With a hard planet" counts the nodes, "seen by" does not. "Highest point" is read as within one degree of the deepest degree of exaltation.
 * A verse that says "wife" is given for husband or wife alike.
 */
import { pen, say, type Found, type Part } from "./facts.ts";
import { GRAHA_NAMES } from "../zodiac.ts";
import { EXALT, LORDS, ORDINAL, SEVEN, type Graha, type Kit } from "./kit.ts";
import type { BookRule } from "./rule.ts";

const { w, as, done } = pen("bphs");
const NAME = (g: Graha) => (g === "Su" || g === "Mo" ? "The " : "") + GRAHA_NAMES[g].en;

// ---------------------------------------------------------------- 12: the body
w("12.1", "self health", "- Bodily ease is lacking.", "L1 in bad; L1 with hard");
w("12.1", "self health", "+ Bodily comfort lasts through life.", "L1 in angle trine");
w("12.2", "health", "illness- Falls ill easily.", "L1 combust | L1 fallen | L1 foe");
w("12.2", "health", "+ Illness is thrown off and health returns.", (k) => { const g = k.softs.filter((x) => k.kendra(x) || k.trikona(x)); return say(g.length > 1, `${k.names(g)}, gentle planets, are in angles and trines`, ...g); });
w("12.3", "self health", "- The body has little ease.", "H1 touch hard; As unseen soft");
w("12.3", "self health", "- The body has little ease.", "Mo touch hard; Mo unseen soft");
w("12.4", "self", "+ Good looks.", "H1 with soft");
w("12.4", "self", "- Plain in looks.", "H1 with hard; H1 lone soft");
w("12.4", "self health", "+ Has bodily comfort.", "As touch soft");
w("12.5", "self wealth mind fame", "+ Wealthy, clever and liked by those who rule. || death+ Lives long.", "L1 in angle trine", (k) => say(["Me", "Ju", "Ve"].includes(k.lord(1)), `${k.name(k.lord(1))} rules the ascendant`, k.lord(1)));
w("12.6", "fame wealth self", "+ Well known, prosperous and comfortable, with much to enjoy.", "L1 movable; L1 seen soft");
w("12.7", "fame fortune", "+ Carries the marks of a ruler.", "Mo in angle; Mo with Me/Ju/Ve");
w("12.8", "self", "birth~ Born with the cord around the limb shown by the rising sign.", "As sign Ar Ta Le; Sa/Ma in 1");
w("12.9", "self", "birth~ One of twins.", "Su sign Ar Ta Le; Mo Ma Me Ju Ve Sa dual", (k) => say(SEVEN.every((g) => g === "Su" || !k.unable(g)), "none of the other six is without strength"));
w("12.11", "self health", "- Judged from the Moon too, bodily ease is lacking.", (k) => { const g = k.lord(1, "Mo"); return say(k.dusthana(g, "Mo") && k.with(g, k.hards).length, `${k.putLord(1, "Mo")}, is in house ${k.h(g, "Mo")} from the Moon with ${k.names(k.with(g, k.hards))}`, g); });
w("12.11", "self health", "+ Judged from the Moon too, bodily comfort lasts.", (k) => { const g = k.lord(1, "Mo"); return say(g !== "Mo" && (k.kendra(g, "Mo") || k.trikona(g, "Mo")), `${k.putLord(1, "Mo")}, is in house ${k.h(g, "Mo")} from the Moon`, g, "Mo"); });
// The rising third of a sign gives three maps of the body; houses 7 to 12 are the left side.
const BODY = [["head", "eye", "ear", "nose", "cheek", "jaw", "face"], ["neck", "shoulder", "arm", "side of the body", "side of the chest", "belly", "navel"], ["lower belly", "private parts", "private parts", "thigh", "knee", "calf", "foot"]];
const SEAT = (house: number) => (house <= 7 ? house - 1 : 13 - house);
for (const t of [0, 1, 2]) for (const p of BODY[t].keys()) {
  if (BODY[t][p] === BODY[t][p - 1]) continue;
  const spots = BODY[t].flatMap((x, i) => (x === BODY[t][p] ? [i] : [])), find = (k: Kit, among: Graha[]): Found => {
    const g = k.third("As") === t + 1 ? among.filter((x) => spots.includes(SEAT(k.h(x)))) : [];
    return say(g.length, [`the ${ORDINAL[t + 1]} third of ${k.signName(k.sign("As"))} rises`, ...g.map((x) => `${k.put(x)}${[1, 7].includes(k.h(x)) ? "" : k.h(x) > 7 ? ", the left side" : ", the right side"}${among === k.hards && x !== "Me" && k.joined(x, "Me") ? " with Mercury, which makes it certain" : ""}`)].join("; "), ...g);
  };
  w("12.15", "self", `illness~ A wound or scar on the ${BODY[t][p]}.`, (k) => find(k, k.hards));
  w("12.15", "self", `~ A natural mark on the ${BODY[t][p]}.`, (k) => find(k, k.softs));
}

// ---------------------------------------------------------------- 13: wealth
w("13.2", "wealth", "+ Wealth grows.", "L2 in 2 angle trine");
w("13.2", "wealth", "- Wealth runs down.", "L2 in bad");
w("13.2", "wealth", "+ The house of wealth gives.", "H2 with soft");
w("13.2", "wealth", "- The house of wealth is drained.", "H2 with hard");
w("13.3", "wealth", "+ Wealthy.", "L2 in 2 | L2 with Ma", (k) => say(k.lord(2) === "Ju", "Jupiter rules the second house", "Ju"));
w("13.4", "wealth gains", "+ Wealthy.", "L2 in 11 | L11 in 2 | L2 L11 in angle trine");
w("13.5", "wealth gains", "+ Gains of money are foretold.", "L2 in angle; L11 in trine from L2", (k) => { const g = k.lord(11), ok = (["Ju", "Ve"] as Graha[]).every((x) => x === g || k.touch(x, g)); return say(ok, `Jupiter and Venus are on the eleventh lord, ${k.name(g)}`, g, "Ju", "Ve"); });
w("13.6", "wealth", "- Money stays short.", "L2 L11 in 6; H2 touch hard; H11 touch hard");
w("13.7", "wealth", "- Money is short from birth on. || loss- Lives on charity.", "L2 L11 combust; L2 L11 with hard");
w("13.8", "wealth", "loss-[wealth] Money is lost through fines or a ruler's order.", "L2 L11 in bad; Ma in 11; Ra in 2");
w("13.9", "wealth character", "+ Money is spent on good and religious works.", "Ju in 11; Ve in 2; L2 with soft; H12 with soft");
w("13.10", "wealth character fame", "+ Provides for people, helps others and is well known.", "L2 high");
/** How many of the ten divisional charts show a planet at home or exalted; six is called Paravata. */
const ten = (k: Kit, g: Graha) => [1, 2, 3, 7, 9, 10, 12, 16, 30, 60].filter((n) => { const s = k.varga(n, g); return LORDS[s] === g || s === EXALT[g][0]; }).length;
w("13.11", "wealth home", "+ Every kind of plenty comes to the house without effort.", (k) => { const g = k.lord(2), n = ten(k, g); return say(n >= 6, `the second lord, ${k.name(g)}, is at home or exalted in ${n} of the ten charts`, g); }, "L2 with soft");
w("13.12", "self", "+ Has fine eyes.", "L2 able");
w("13.12", "health", "illness- Trouble with the eyes.", "L2 in bad");
w("13.13", "character", "conduct- Carries tales and does not keep to the truth. || illness- Troubled by wind ailments.", "L2 with hard; H2 with hard");

// ---------------------------------------------------------------- 14: brothers and sisters
w("14.1", "siblings character", "+ Has brothers or sisters, and courage.", "H3 touch soft");
w("14.2", "siblings", "+ The house of brothers and sisters is sound.", "L3 with Ma; L3 in 3 | H3 seen L3");
w("14.3", "siblings", "loss-[siblings] Brothers or sisters may be lost early.", "L3 Ma with hard | L3 Ma host Su/Ma/Sa");
w("14.4", "siblings", "~ A sister is shown.", "Mo/Ve in 3", (k) => say(["Mo", "Ve"].includes(k.lord(3)), `${k.name(k.lord(3))} rules the third house`, k.lord(3)));
w("14.4", "siblings", "~ A brother is shown.", "H3 odd; Su/Ma/Ju in 3");
w("14.5", "siblings", "loss-[siblings] Brothers or sisters may be lost.", "L3 Ma in 8");
w("14.8", "siblings", "loss~[siblings] One elder sister, then one brother; a third does not live.", "Me in 3; L3 with Mo; Ma with Sa");
w("14.9", "siblings", "~ Three born before, none after.", "Ma with Ra; L3 fallen");
w("14.11", "siblings", "loss~[siblings] Twelve children of one family, of whom six live long.", "L3 in angle; Ma in trine from L3; Ma with Ju; Ma exalted");
w("14.12", "siblings", "~ One of a large family, with as many as seven brothers and sisters.", "Ma with L12/Ju; Mo in 3");
w("14.13", "siblings", "~ The others born to the family are brothers.", "Mo in 3; H3 seen only Su/Ma/Ju; H3 lone Ve");
w("14.13", "siblings", "~ The others born to the family are sisters.", "Mo in 3; H3 touch Ve");
w("14.14", "siblings", "loss-[siblings] One born before may not live.", "Su in 3");
w("14.14", "siblings", "loss-[siblings] One born after may not live.", "Sa in 3");
w("14.14", "siblings", "loss-[siblings] One born before and one born after may not live.", "Ma in 3");

// ---------------------------------------------------------------- 15: home, mother, vehicles
w("15.2", "home", "+ Full happiness of house and home.", "L4 in 4 | L1 in 4; H4 seen soft");
w("15.3", "home", "+ Enjoys land, vehicles and a home, and music.", "L4 high | L4 navown");
w("15.4", "home", "+ Lives in a fine house, well built and walled.", "L4 with L10; L4 in angle trine");
w("15.5", "family fame", "+ Honoured by relatives.", "L4 soft; L4 touch soft; Me in 1");
w("15.6", "mother", "death+[mother] The mother lives long.", "H4 with soft; L4 exalted; Mo able");
w("15.7", "mother", "+ Full happiness through the mother.", "L4 in angle; Ve in angle; Me exalted");
w("15.8", "home gains", "+ Gains cattle and herds.", "Su in 4; Sa Mo in 9; Ma in 11");
w("15.9", "health", "illness- Trouble with speech.", "H4 movable; L4 in 6; Ma in 12");
w("15.12", "home", "+ A vehicle comes at about 32.", "Su in 4; L4 exalted; L4 with Ve");
w("15.13", "home", "+ A vehicle comes at about 42.", "L4 with L10; L4 navhigh");
w("15.14", "home", "+ A vehicle comes as early as 12.", "L11 in 4; L4 in 11");

// ---------------------------------------------------------------- 16: children
w("16.2", "children", "+ Full happiness of children.", "L1 L5 in angle trine");
w("16.2", "children", "loss-[children] Children may not come.", "L5 in bad");
w("16.3", "children", "loss-[children] A child may not come, or may not live.", "L5 combust | L5 weak; L5 combust | L5 touch hard");
w("16.4", "children", "loss-[children] The first child may not live, and only one is born.", "L5 in 6; L1 with Ma");
w("16.5", "children", "loss-[children] Only one child is born.", "L5 fallen; L5 in bad; Ke Me in 5");
w("16.6", "children", "loss-[children] Only one child is born.", "L5 fallen; H5 unseen L5; Sa Me in 5");
w("16.7", "children", "loss-[children] A child comes only with difficulty.", "L9 in 1; L5 fallen; Ke Me in 5");
w("16.8", "children", "loss-[children] A child comes only with difficulty.", "L5 in bad | L5 fallen | L5 foe; H5 touch hard");
w("16.9", "children", "birth~[children] A child may be adopted.", "H5 host Me/Sa", (k) => say(k.touch("Sa", k.at(5)) && k.more.gulika !== undefined && (k.at(5) - k.more.gulika + 12) % 6 === 0, "Saturn and Gulika are both on the fifth house", "Sa"));
w("16.10", "family", "birth~ Brought up by more than one mother or father.", "Mo in 1 from Su", (k) => say(k.nav("Su") === k.nav("Mo"), "Sun and Moon hold the same ninth part", "Su", "Mo"));
w("16.11", "children", "birth~[children] A child by adoption.", "L5 in 12; L1 Mo able", (k) => say(k.in(5).length >= 6, `${k.names(k.in(5))} are all in house 5`, ...k.in(5)));
w("16.12", "children", "+ Many children.", "H5 seen Me Ju Ve; Me Ju Ve able; L5 able");
w("16.16", "children", "+ Good fortune through children.", "L5 exalted; L5 in 2 5 9; L5 touch Ju");
w("16.17", "children", "conduct-[children] A child may fall into low ways.", "L5 fallen; H5 lone soft", (k) => { const g = k.in(5, "As", k.hards); return say(g.length >= 3, `${k.names(g)} are in house 5`, ...g); });
w("16.18", "children", "+ A child is born at 32 or 33.", "Ju in 5; L5 with Ve");
w("16.19", "children", "+ A child is born at 30 or 36.", "L5 in angle; L5 with Ju");
w("16.20", "children", "+ A child is born at 40.", "Ju in 9; Ve in 9 from Ju | L1 with Ve");
w("16.21", "children", "loss-[children] Grief for a child at 32.", "Ra in 5; L5 with hard; Ju fallen");
w("16.22", "children", "loss-[children] Grief for a child at 36 or 43.", "H5 with hard", (k) => { const g = k.in(5, "Ju", k.hards); return say(g.length, `${k.names(g)} in house 5 from Jupiter`, ...g, "Ju"); });
w("16.23", "children", "loss-[children] Grief for a child at 56.", "L1 fallen", (k) => say(k.more.gulika === k.c.ascSign, "Gulika is in the ascendant", k.lord(1)));
w("16.25", "children", "+ A very large family, with as many as ten children.", "H4 with hard; H6 with hard; L5 deep; L5 with L1; Ju with soft");
w("16.26", "children", "+ A very large family, with as many as nine children.", "Ju deep; L2 with Ra; L9 in 9");
w("16.27", "children", "+ A large family, with as many as eight children.", "Ju in 5 9; L5 able; L2 in 10");
w("16.28", "children", "+ A large family, with as many as seven children, twins among them.", "Sa in 9; L5 in 5");
w("16.29", "children", "loss~[children] Six children, of whom three may not live.", "L2 L5 in 5");
w("16.31", "children marriage", "loss~[children marriage] A child comes by a later marriage.", "H5 with hard; Sa in 5 from Ju");
w("16.32", "children", "loss-[children] Children may not live. || death+ Lives long.", "H5 with hard; Sa in 5 from Ju; L1 in 2; L5 with Ma");

// ---------------------------------------------------------------- 17: illness, wounds, dangers and their years
w("17.2", "health", "illness- Sores or wounds on the part of the body shown by the sign of the sixth house.", "L6 in 6 1 8");
const SORE: [string, Graha, string][] = [["17.4", "Su", "head"], ["17.4", "Mo", "face"], ["17.4", "Ma", "throat"], ["17.4", "Me", "navel"], ["17.5", "Ju", "nose"], ["17.5", "Ve", "eyes"], ["17.5", "Sa", "feet"], ["17.5", "Ra", "belly"], ["17.5", "Ke", "belly"]];
for (const [v, g, part] of SORE) w(v, "health", `illness- Sores or wounds about the ${part}.`, "L6 in 6 1 8", (k) => say(k.lord(6) === g || k.joined(g, k.lord(6)), k.lord(6) === g ? `${k.name(g)} rules the sixth house` : `${k.name(g)} is with the sixth lord`, g));
w("17.6", "health", "illness- Trouble of the mouth.", "L1 host Ma/Me; L1 seen Me");
w("17.7", "health", "illness- A lasting disease of the skin.", (k) => say(["Ma", "Me"].includes(k.lord(1)), `${k.name(k.lord(1))} rules the ascendant`, k.lord(1)), "L1 with Mo Ra Sa");
w("17.8", "health", "illness- White patches of the skin.", "Mo Ra in 1; not L1 in 1");
w("17.8", "health", "illness- Dark patches of the skin.", "Mo Sa in 1; not L1 in 1");
w("17.9", "health", "illness- Red patches of the skin.", "Mo Ma in 1; not L1 in 1");
const SIXTH = "L6 L8 in 1; ";
w("17.10", "health", "illness- Fevers and swellings.", `${SIXTH}Su in 1`);
w("17.10", "health", "illness- Knotted swellings, or a wound from a weapon.", `${SIXTH}Ma in 1`);
w("17.10", "health", "illness- Ailments of bile.", `${SIXTH}Me in 1`);
w("17.10", "health", "illness+ Stays free of illness.", `${SIXTH}Ju in 1`);
w("17.12", "health", "illness- Swellings from water and phlegm.", `${SIXTH}Mo in 1`);
w("17.14", "health", "illness- Often ill.", "H6 with hard; L6 with hard; Sa with Ra");
w("17.15", "health", "illness- Fever at about 6 and 12.", "Ma in 6; L6 in 8");
w("17.16", "health", "illness- Trouble of the skin at 19 or 22.", "Ju in 6; Mo host Ju");
w("17.17", "health", "illness- A wasting disease at about 26.", "Ra in 6; L1 in 8", (k) => say(k.more.gulika !== undefined && [0, 3, 6, 9].includes((k.more.gulika - k.c.ascSign + 12) % 12), "Gulika is in an angle", "Ra"));
w("17.18", "health", "illness- A swelling in the belly at about 29 or 30.", "L12 in 6; L6 in 12");
w("17.20", "health", "illness- Wind ailments at about 59.", "L1 in 1; Sa in 6");
w("17.21", "health", "illness- Danger from animals at about 8.", "L8 in 6; L12 in 1; Mo with L6");
w("17.22", "health", "illness- Danger from fire in the first two years.", "Ra in 6 8; Sa in 8 from Ra");
w("17.23", "health", "illness- Fear of water at about 5 or 9.", "Su in 6 8; Mo in 12 from Su");
w("17.24", "health", "illness- Eruptions of the skin at about 10 or 30.", "Sa in 8; Ma in 12 from Sa");
w("17.26", "rivals wealth", "- Money goes because of a rival at about 31.", "L11 in 6; L6 in 11");
w("17.27", "children", "loss-[children] A child turns against the parent.", "L5 in 6; L6 with Ju; L12 in 1");
w("17.28", "health", "illness- Danger from a dog at about 10 or 19.", "L1 L6 in 6");

// ---------------------------------------------------------------- 18: marriage
w("18.1", "marriage", "+ Full happiness in marriage.", "L7 high");
w("18.2", "marriage", "illness-[marriage] The husband or wife is often unwell.", "L7 in bad; not L7 high");
w("18.3", "marriage", "conduct~[marriage] Desire runs very strong.", "Ve in 7");
w("18.3", "marriage", "loss-[marriage] The husband or wife may not live long.", "Ve with hard");
w("18.4", "marriage wealth fame", "+ Wealthy, respected, happy and fortunate.", "L7 touch soft; L7 able");
w("18.5", "marriage", "illness-[marriage] The husband or wife is often unwell. || conduct~[marriage] Marries more than once.", "L7 fallen | L7 foe | L7 combust");
w("18.6", "marriage", "conduct~[marriage] Marries more than once.", "L7 host Sa/Ve; L7 seen soft");
w("18.11", "marriage family", "women- Is led by the husband or wife, and falls out with the wider family.", "H12 with hard; H7 with hard; Mo in 5", (k) => say(!k.waxing, "the Moon is waning", "Mo"));
w("18.15", "marriage children", "+ The husband or wife has fine qualities, and the family grows with children and grandchildren.", "L7 exalted; H7 with soft; L1 in 7; L1 able");
w("18.16", "marriage", "loss-[marriage] The husband or wife may be lost.", "H7 with hard | L7 with hard");
w("18.17", "marriage", "loss-[marriage] The husband or wife may be lost.", "L7 in bad; L7 weak");
w("18.18", "marriage", "loss-[marriage] Marriage brings little happiness.", "Mo in 7; L7 in 12; Ve weak");
w("18.19", "marriage", "loss~[marriage] Two marriages.", "L7 fallen; L7 host hard; L7 with hard; H7 host Me/Sa");
w("18.20", "marriage", "loss~[marriage] Three marriages.", "Ma Ve Sa in 7; L1 in 8");
w("18.21", "marriage", "conduct~[marriage] Marries more than once.", "Ve dual; L7 able", (k) => say(k.exalted(k.host("Ve")), `${k.name(k.host("Ve"))}, whose sign Venus is in, is exalted`, "Ve", k.host("Ve")));
w("18.27", "marriage", "~ Marriage at about 18.", "Ve in 7 from Mo; Sa in 7 from Ve");
w("18.30", "marriage", "~ Marriage at about 22 or 27.", "Ve in 2; L2 with Ma");
w("18.31", "marriage", "~ Marriage at about 23 or 26.", (k) => say(k.nav(k.lord(1)) === k.at(7), `the first lord, ${k.name(k.lord(1))}, holds the ninth part of ${k.signName(k.at(7))}, the seventh sign`, k.lord(1)), "L7 in 12");
w("18.32", "marriage", "~ Marriage at about 25 or 33.", "L8 in 7", (k) => say(k.nav("Ve") === k.nav("As"), "Venus holds the same ninth part as the ascendant", "Ve"));
w("18.34", "marriage", "~ Marriage at about 27 or 30.", "Ve in 3; L7 in 9");
w("18.35", "marriage", "loss-[marriage] The husband or wife may be lost at about 18 or 33.", "L7 fallen; Ve in 6 8");
w("18.36", "marriage", "loss-[marriage] The husband or wife may be lost at about 19.", "L7 in 8; L12 in 7");
w("18.42", "marriage", "loss-[marriage] The husband or wife may not live long.", "Ma in 6; Ra in 7; Sa in 8");

// ---------------------------------------------------------------- 19: length of life
w("19.1", "longevity", "death+ Long life.", "L8 in angle");
w("19.2", "longevity", "death- A short life.", "L8 L1 in 8; L8 with hard");
w("19.4", "longevity", "death+ Long life.", "L6 in 6 12; L12 in 6 12 1 8");
w("19.5", "longevity", "death+ Long life.", "L1 own | L1 navown | L1 friend; L8 own | L8 navown | L8 friend");
w("19.6", "longevity", "death+ Long life.", "L1 L8 L10 Sa in angle trine 11");
w("19.8", "longevity", "death- Lives 20 years, or 32 at the most.", "L8 in angle; L1 weak");
w("19.9", "longevity", "death- A short life.", "L8 fallen; H8 with hard; L1 weak");
w("19.10", "longevity", "death- Life ends at birth.", "L8 with hard; H8 with hard; H12 with hard");
w("19.12", "longevity", "death- A short life.", "H5 with hard; L8 with hard; H8 with hard");
w("19.13", "longevity", "death- Life ends within a month.", "L8 in 8; Mo with hard; Mo unseen soft");
w("19.14", "longevity", "death+ Long life.", "L1 exalted; Mo in 11; Ju in 8");
w("19.15", "longevity", "death+ Long life. || +[wealth character] Wealthy, with every good quality.", "L1 strong", (k) => { const g = k.seenBy(k.lord(1), k.softs).filter((x) => k.kendra(x)); return say(g.length, `${k.names(g)}, gentle and in an angle, looks at the first lord`, ...g); });

// ---------------------------------------------------------------- 20: fortune and father
w("20.1", "fortune", "+ Fortunate.", "L9 in 9; L9 able");
w("20.2", "fortune", "+ Very fortunate.", "Ju in 9; L9 in angle; L1 able");
w("20.3", "father fortune", "+ The father is fortunate.", "L9 able; Ve in 9; Ju in angle");
w("20.4", "father", "- The father has little money.", "Ma in 10 12; L9 fallen");
w("20.5", "father", "death+[father] The father lives long.", "L9 deep; Ve in angle", (k) => say(k.nav("Ju") === k.at(9), "Jupiter holds the ninth part of the ninth sign", "Ju"));
w("20.6", "father", "+ The father has vehicles and lives like a ruler.", "L9 in angle; L9 seen Ju");
w("20.7", "father", "+ The father is wealthy and well known.", "L9 in 10; L10 in 9; L9 seen soft | L10 seen soft");
w("20.8", "father character", "+ Righteous, dear to those who rule, and devoted to the father.", "Su deep; L9 in 11");
w("20.9", "father", "+ Devoted to the father.", "Su in trine; L9 in 7; L9 touch Ju");
w("20.10", "fortune fame home", "+ After 32 come fortune, vehicles and a good name.", "L9 in 2; L2 in 9");
w("20.11", "father", "- Father and child speak against each other. || conduct-[father] The father is ill spoken of.", "L1 in 9; L1 with L6");
w("20.12", "wealth fortune", "loss-[wealth] Lives on charity.", "L3 with L10; L3 weak; L9 fallen | L9 combust");
const DAD = "death-[father] The father may die ";
for (const [v, when, c] of [
  ["20.14", "before the birth", "Su in bad; L8 in 9; L12 in 1; L6 in 5"], ["20.15", "in the first year", "Su in 8; L8 in 9"], ["20.16", "at about 3 or 16", "L12 in 9; L9 navfallen"], ["20.17", "at about 2 or 12", "L1 in 8; L8 with Su"],
  ["20.18", "at about 16 or 18", "Ra in 4; Su in 5"], ["20.19", "at about 7 or 19", "Su with Ra; Sa in 9 from Mo"], ["20.20", "at about 44", "L9 in 12; L12 in 9"], ["20.21", "at about 35 or 41", "Mo navhost Su; L1 in 8"],
  ["20.23", "at about 6 or 25", "Su in 3; Ra in 9"], ["20.24", "at about 21, 26 or 30", "Sa in 2; Su in 8"],
]) w(v, "father", `${DAD}${when}.`, c);
w("20.22", "father", `${DAD}at about 50.`, (k) => say(k.lord(9) === "Su", "the Sun rules the ninth house", "Su"), "Su with Sa Ma");
w("20.25", "father", `${DAD}at about 26 or 33.`, "L9 fallen", (k) => { const g = k.host(k.lord(9)); return say(k.h(g) === 9, `${k.put(g)}, rules the sign the ninth lord is in`, g); });
w("20.26", "fortune", "+ Has many kinds of good fortune.", "Ve deep; Ve with L9; Sa in 3");
w("20.27", "fortune", "+ Great good fortune after 20.", "Ju in 9; L9 in angle");
w("20.28", "fortune", "+ Great good fortune after 36.", "Me deep; L9 in 9");
w("20.29", "fortune home", "+ Gains money and vehicles.", "L1 in 9; L9 in 1; Ju in 7");
w("20.30", "fortune", "- Good fortune is scarce.", "Ra in 5; L5 in 8; L9 fallen");
w("20.31", "wealth", "loss-[wealth] Lives on charity.", "Sa Mo in 9; L1 fallen");

// ---------------------------------------------------------------- 21: work
w("21.2", "work father fame", "+ Happy through the father, well known, and does good work.", "L10 able; L10 high | L10 navown");
w("21.3", "work", "- Work is held back.", "L10 weak");
w("21.4", "work gains", "+ Always gains, in trade and from those who rule.", "L10 with soft; L10 in good");
w("21.5", "work", "conduct- Does wrong and speaks ill of relatives.", "H10 with hard; H11 with hard");
w("21.6", "work", "conduct- Dislikes people, learns little and does wrong.", "L10 in 8; L10 with Ra");
w("21.7", "work", "conduct- Lives for food and pleasure.", "L10 in 7; L10 with Sa Ma; L7 with hard");
w("21.8", "work fame", "+ Has honour, power and brilliance.", "L10 exalted; L10 with Ju; L9 in 10");
w("21.9", "work gains", "+ Lives a happy life.", "L11 in 10 | L11 in angle; L10 in 1 | L10 in angle", (k) => say((k.h(k.lord(11)) === 10 && k.h(k.lord(10)) === 1) || (k.kendra(k.lord(10)) && k.kendra(k.lord(11))), `${k.putLord(10)}`, k.lord(10)));
w("21.10", "work wealth", "+ Has clothes, ornaments and comfort.", "L10 able; L10 sign Pi; L10 with Ju");
w("21.11", "work", "- Work is broken off.", "Su Ra Ma Sa in 11");
w("21.12", "work wealth learning", "+ Has true knowledge and wealth.", "Ju sign Pi; Ju with Ve; L1 able; Mo exalted");
w("21.13", "work wealth", "+ Owns jewels.", "L10 in 11; L11 in 1; Ve in 10");
w("21.14", "work", "+ Work goes well.", "L10 in angle trine; L10 exalted; L10 touch Ju");
w("21.15", "work character", "+ Devoted to good work.", "L10 L1 in 1; Mo in angle trine");
w("21.17", "work", "conduct- Given to wrongdoing.", "L10 in 8; L8 in 10; L8 with hard");
w("21.18", "work", "- Work is held back.", "L10 fallen; H10 with hard; H7 with hard");
w("21.19", "work fame", "+ Has a good name.", "Mo in 10; L10 in trine from Mo; L1 in angle");
w("21.20", "work fame", "+ Has a good name.", "L11 in 10; L10 able; L10 seen Ju");
w("21.21", "work fame", "+ The name is widely known.", "L10 in 9; L1 in 10; Mo in 5");

// ---------------------------------------------------------------- 22: gains
w("22.2", "gains wealth", "+ Gains are large.", "L11 in 11 angle trine");
w("22.2", "gains wealth", "+ Gains are large, even close to the Sun.", "L11 exalted");
w("22.3", "gains wealth", "+ Gains are heavy.", "L11 in 2; L2 in angle; L2 with Ju");
w("22.4", "gains wealth", "+ At about 36 comes a large sum, two thousand gold coins in the verse.", "L11 in 3; L11 with soft");
w("22.5", "gains wealth", "+ At about 40 comes a good sum, five hundred gold coins in the verse.", "L11 in angle trine; L11 with soft");
w("22.6", "gains wealth", "+ Owns much, six thousand gold coins in the verse.", "Ju in 11; Mo in 2; Ve in 9");
w("22.7", "gains wealth", "+ Has money, grain, jewels and a shining fortune.", "Ju Me Mo in 9");
w("22.8", "gains wealth", "+ At about 33 comes a good sum, a thousand gold coins in the verse.", "L11 in 1; L1 in 11");
w("22.9", "gains fortune marriage", "+ After marriage comes great good fortune.", "L2 in 11; L11 in 2");
w("22.10", "gains siblings", "+ Money comes through brothers or sisters, with fine ornaments.", "L3 in 11; L11 in 3");
w("22.11", "gains", "- Gains stay small, however great the effort.", "L11 fallen | L11 combust | L11 in bad; L11 with hard");

// ---------------------------------------------------------------- 23: spending and release
w("23.2", "release wealth", "+ Money is spent on good works.", "L12 high; L12 with soft; H12 with soft");
const MOON12 = (k: Kit): Found => say(k.lord(12) === "Mo", "the Moon rules the twelfth house", "Mo");
w("23.4", "release home marriage wealth", "+ A fine house and bed, scents, clothes, jewels and wealth, and a lovely partner to share them.", MOON12, "Mo in 9 11 5", (k) => say(k.navOwn("Mo") || [5, 9, 11].includes((k.nav("Mo") - k.c.ascSign + 12) % 12 + 1), `the Moon is in ${k.signName(k.nav("Mo"))} in the ninth-part chart`, "Mo"));
w("23.6", "marriage wealth", "loss-[marriage] Without the happiness of marriage, worn out by spending and far from comforts.", MOON12, "Mo in 6 8", (k) => say(k.navFallen("Mo") || k.nav("Mo") === k.at(8) || k.friend("Mo", LORDS[k.nav("Mo")]) < 0, `the Moon is in ${k.signName(k.nav("Mo"))} in the ninth-part chart`, "Mo"));
w("23.6", "marriage", "+ Graced by a good husband or wife.", MOON12, "Mo in angle trine");
w("23.10", "release", "+ Release comes in the end.", "L12 exalted; H12 with soft; L12 with soft; L12 seen soft");
w("23.11", "travel", "- Goes from country to country.", "L12 with hard; H12 with hard; L12 seen hard | H12 seen hard");
w("23.12", "travel", "+ Travels within the home country.", "L12 host soft; H12 with soft; L12 seen soft | H12 seen soft");
w("23.13", "wealth", "conduct- Money comes from a wrong source.", "Sa Ma in 12; H12 unseen soft");
w("23.14", "wealth character", "+ Money is spent for the sake of religion.", "L1 in 12; L12 in 1; L12 with Ve");

// ---------------------------------------------------------------- 24: the lord of each house in each house
/** A verse of chapter 24: the houses follow from its number. Anything more the verse asks comes after. */
const L = (v: number, topics: string, text: string, ...more: Part[]) => w(`24.${v}`, topics, text, `L${Math.floor((v - 1) / 12) + 1} in ${((v - 1) % 12) + 1}`, ...more);
const SOFT = (v: number) => `L${Math.floor((v - 1) / 12) + 1} with soft`, HARD = (v: number) => `L${Math.floor((v - 1) / 12) + 1} with hard`;
const TWICE = "conduct~[marriage] Marries more than once", NOKID = "loss-[children] Happiness through children is missing";
as("lord");
// The 1st lord.
L(1, "self character", `+ Has bodily comfort, strong arms and a high mind, though a restless one. || ${TWICE}, or looks outside the marriage.`);
L(2, "self gains character learning", `+ Gains well, is learned, happy and good-natured, knows what is right and is respected. || ${TWICE}.`);
L(3, "self character wealth", `+ Brave as a lion, with every kind of wealth, respected, clever and happy. || ${TWICE}.`);
L(4, "family siblings character", "+ Happy through both parents, with many brothers and sisters, good looks and good qualities, and fond of pleasure.");
L(5, "children character fame", "~ Middling happiness through children; proud, quick to anger and liked by those who rule. || loss-[children] The first child may not live.");
L(6, "self health", "- Bodily ease is lacking.");
L(6, "rivals", "- Rivals give trouble.", HARD(6), "L1 unseen soft");
L(7, "marriage", "loss-[marriage] The husband or wife may not live long.", "L1 hard");
L(7, "travel wealth release", "~ Becomes a wanderer, or poor, or free of worldly wishes, or else a ruler.", "L1 soft");
L(8, "learning character", "~ Skilled in deep learning, with a great temper. || illness- Often unwell. || conduct- Drawn to theft, gambling or another's partner.");
L(9, "fortune fame character family", "+ Fortunate, loved by people, devoted to God, skilled and well spoken, with a spouse, children and wealth.");
L(10, "father work fame wealth", "+ Happy through the father, honoured by those who rule, well known, and rich by own effort.");
L(11, "gains fame character", `+ Always gaining, good-natured and well known. || ${TWICE}.`);
L(12, "self wealth character", "- Bodily ease is lacking, money is spent to no purpose, and anger runs high.", "L1 untouch soft");
// The 2nd lord.
L(13, "children wealth family character", "~ Has children and wealth and works for others, but is hard of manner, eager for pleasure and a thorn to the family.");
L(14, "wealth character", `+ Wealthy, and proud of it. || ${TWICE}. || ${NOKID}.`);
L(15, "character", "~ Brave, clever and able, but eager for pleasure and money.", SOFT(15));
L(15, "character", "conduct- Speaks ill of the gods.", HARD(15));
L(16, "wealth home", "+ Has every kind of wealth.");
L(16, "wealth fame", "+ Lives like a king.", "L2 with Ju; L2 exalted");
L(17, "wealth children", "+ Wealthy, and the children too know how to earn.");
L(18, "wealth rivals", "+ Money comes from rivals.", SOFT(18));
L(18, "wealth rivals", "- Money is lost to rivals. || illness- Weakness of the lower legs.", HARD(18));
L(19, "work", "~ Works as a healer. || conduct-[marriage] Drawn to another's partner.");
L(19, "marriage", "conduct-[marriage] The husband or wife may not be faithful.", "L2 touch hard");
L(20, "wealth home marriage siblings", "~ Has much land and money, but little happiness from marriage and none from an elder brother.");
L(21, "wealth character fortune", "+ Wealthy, hard-working and skilled; happy later in life, and given to pilgrimage, duty and vows. || illness- Unwell in childhood.");
L(22, "work wealth learning", `~ Learned and proud, with much money, and eager for pleasure. || ${TWICE}. || ${NOKID}.`);
L(23, "gains wealth fame", "+ Gains of every kind; always at work, respected and well known.");
L(24, "wealth", "- Bold but short of money, living on the good fortune of others. || loss-[children] Little happiness from the eldest child.");
// The 3rd lord.
L(25, "self wealth character", "+ Earns by own hands, knows how to serve, is bold, and clever even without schooling.");
L(26, "self character", "- Heavy of body and short of courage, makes small beginnings and is seldom content. || conduct- Wants another's partner and money.");
L(27, "siblings wealth children", "+ Happy with brothers and sisters, wealthy, blessed with children, cheerful and full of joy.");
L(28, "home wealth mind", "+ Happy, wealthy and clever. || women-[marriage] The husband or wife is of bad temper.");
L(29, "children character", "+ Has children and good qualities.");
L(29, "marriage", "women-[marriage] The husband or wife is harsh.", "L3 touch hard");
L(30, "siblings rivals wealth", "~ Very rich, but at odds with brothers and sisters and with the mother's brothers. || conduct- Too close to an uncle's wife.");
L(31, "work", "~ Serves those who rule; unhappy in childhood, happy in the end.");
L(32, "work", "- Lives by serving others. || conduct- Drawn to theft. || death- Death comes at a ruler's door.");
L(33, "father fortune children marriage", "~ Little happiness from the father; fortune rises through women, and children bring joy.");
L(34, "work wealth", "+ Has every comfort, and wealth from own effort. || conduct-[marriage] Supports partners of poor character.");
L(35, "gains work mind", "+ Always gains in trade; clever without schooling, bold, and works for others.");
L(36, "wealth father fortune", "~ Spends on wrong things; the father is hard; fortune rises through women.");
// The 4th lord.
L(37, "learning home mother", "+ Learned and able, with land, vehicles and happiness through the mother.");
L(38, "wealth family character", "~ Enjoys every kind of wealth among family, respected and bold, but given to tricks.");
L(39, "character work wealth", "+ Brave, generous, healthy and able, with people to help, and rich by own effort.");
L(40, "home work wealth character", "+ An adviser to those who rule, with every kind of wealth; clever, good, respected, learned, happy and liked by women.");
L(41, "fame wealth character", "+ Happy and liked by all, devoted to God, able and respected, and rich by own effort.");
L(42, "mother character", "- Little happiness from the mother; quick to anger, self-willed and low in spirits. || conduct- Drawn to theft and to harmful rites.");
L(43, "learning father", "~ Learned in many things, but gives up the father's wealth and falls silent in company.");
L(44, "home mother father", "- Little comfort of house and home, and little happiness from the parents. || conduct- Wants in vigour in love.");
L(45, "fortune fame character", "+ Liked by all, devoted to the gods, able and respected, with every happiness.");
L(46, "work fame", "+ Honoured by those who rule, skilled in making medicines, cheerful, and master of the senses amid enjoyment.");
L(47, "gains character", "+ Generous and able, gives freely and loves to help others. || illness- Fear of a hidden illness.");
L(48, "home character", "- Little comfort of house and home; slow and idle. || conduct- Falls into bad habits.");
// The 5th lord.
L(49, "learning children", "~ Learned, happy through children, but tight with money and not straightforward. || conduct- Takes what belongs to others.");
L(50, "children wealth family fame", "+ Many children, wealth and a good name; supports the family, is respected and liked by women.");
L(51, "siblings character", "~ Liked by brothers and sisters, but tells tales, is tight with money and minds only own business.");
L(52, "home mother wealth work", "+ Happy through the mother, prosperous and wise; an adviser to those who rule, or a teacher.");
L(53, "children", "+ Has children.", SOFT(53));
L(53, "children", "loss-[children] Children may not come.", HARD(53));
L(53, "character", "+ Able, and loving to friends.");
L(54, "children", "- A child acts like a rival. || loss-[children] Children may not live, or a child is adopted.");
L(55, "character children", "+ Respected, true to every duty, happy through children and always helping others.");
L(56, "character", "- Quick to anger and seldom happy. || loss-[children] Little happiness through children. || illness- Coughs and short breath.");
L(57, "children learning fame", "+ A child becomes a ruler or the equal of one; or the person writes books, is famous and lights up the family.");
L(58, "work fame", "+ A yoga of high rank: many comforts and a famous name.");
L(59, "learning fame gains children", "+ Learned, loved by people, a writer of books, very skilled, with many children and wealth.");
L(60, "children", "loss-[children] Children may not come, or a child is adopted.");
// The 6th lord.
L(61, "fame wealth character", "+ Well known, rich, respected, bold and able, though often own worst enemy. || illness- Often unwell.");
L(62, "fame travel work", "+ Bold, famed in the family, lives in another land, happy, a good speaker and devoted to own work.");
L(63, "character siblings", "- Quick to anger and short of courage; a brother acts like a rival and helpers answer back.");
L(64, "mother wealth character", "~ Very rich and thoughtful, but of changing mind, given to dislikes and tales, with little happiness from the mother.");
L(65, "wealth children", "~ Money comes and goes and there are quarrels with children and friends; happy and kind, but looks after own ends.");
L(66, "rivals family", "~ Quarrels with own kin, friendship with others, and middling happiness from money.");
L(67, "fame wealth character", "+ Well known, able, respected, bold and wealthy. || loss-[marriage] Marriage brings little happiness.");
L(68, "rivals", "- At odds with the wise. || illness- Often unwell. || conduct- Wants the money and the partner of others, and is unclean.");
L(69, "work", "~ Trades in wood and stone; business sometimes loses and sometimes grows.");
L(70, "fame travel father", "~ Famed in the family, a good speaker and happy in another land, but not devoted to the father.");
L(71, "gains rivals character", `+ Gets money from rivals; able, bold and respected. || ${NOKID}.`);
L(72, "wealth character", "- Always spending on bad habits, and sour toward the learned. || conduct- Ready to harm living things.");
// The 7th lord.
L(73, "character", "~ Sharp-eyed but unsteady. || conduct- Runs after others' partners. || illness- Wind ailments.");
L(74, "marriage wealth", "~ Money comes through marriage; slow to finish things. || conduct~[marriage] Has many partners.");
L(75, "children", "loss-[children] Children may not live; with care one survives.");
L(76, "character mind", "+ Loves the truth, wise and righteous. || women-[marriage] The husband or wife goes their own way. || illness- Trouble with the teeth.");
L(77, "character wealth", "+ Respected, with every good quality, always cheerful, and master of every kind of wealth.");
L(78, "marriage", "- Quarrels in marriage; quick to anger and seldom happy. || illness-[marriage] The husband or wife is often unwell.");
L(79, "marriage character", "+ Happy in marriage, steady, sharp-eyed and wise. || illness- Troubled only by wind ailments.");
L(80, "marriage", "loss-[marriage] Marriage brings little happiness. || illness-[marriage] The husband or wife is often unwell. || women-[marriage] The husband or wife is ill-mannered and does not go along.");
L(81, "marriage", "~ The heart is held by the husband or wife; begins many undertakings. || conduct~[marriage] Has many partners.");
L(82, "character wealth children", "+ Devoted to duty, with wealth and children. || women-[marriage] The husband or wife goes their own way.");
L(83, "marriage gains children", "~ Money comes through the husband or wife; children bring only a little happiness.");
L(84, "wealth marriage work", "- Poor, or tight with money; the husband or wife spends freely; earns from cloth.");
// The 8th lord.
L(85, "self", "- Bodily ease is lacking. || illness- Has wounds or sores. || conduct- Speaks ill of the gods and of priests.");
L(86, "self wealth", "- Weak of arm and short of money; what is lost does not come back.");
L(87, "siblings self", "- Little happiness from brothers and sisters; idle, without helpers and without strength.");
L(88, "home", "- No comfort of house or land. || loss-[mother] The mother may be lost early. || conduct- Lets friends down.");
L(89, "mind wealth", "~ Slow of understanding, but wealthy. || death+ Lives long.");
L(90, "rivals", "+ Wins over rivals. || illness- Sickly of body, with danger from snakes and water in childhood.");
L(91, "marriage", `${TWICE}.`);
L(91, "work", "- Business brings losses.", HARD(91));
L(92, "longevity", "death+ Lives long.", "not L8 weak");
L(92, "longevity", "death~ Lives to a middling age. || conduct- Drawn to theft; blames others and is blamed.", "L8 weak");
L(93, "character", "conduct- Turns against religion, does not believe, and takes what belongs to others. || women-[marriage] The husband or wife is of bad temper.");
L(94, "father work", "- Little happiness from the father; carries tales and is without steady work.", "L8 unseen soft");
L(95, "gains wealth", "~ Short of money; unhappy in childhood, happy later.", HARD(95));
L(95, "longevity", "death+ Lives long.", SOFT(95));
L(96, "wealth", "- Always spending on wrong things. || death- Does not live long.");
L(96, "longevity", "death- A short life is shown above all.", HARD(96));
// The 9th lord.
L(97, "fortune fame learning", "+ Fortunate, honoured by those who rule and by people, good-natured, good-looking and learned.");
L(98, "learning wealth fame family", "+ Learned, loved by people, wealthy, fond of pleasure and happy through spouse and children.");
L(99, "siblings wealth character", "+ Happy through brothers and sisters, wealthy, able, good-looking and good-natured.");
L(100, "home wealth mother", "+ Enjoys a house and vehicles, has every kind of wealth, and is devoted to the mother.");
L(101, "children learning fortune", "+ Blessed with children and fortune, devoted to teachers, steady, righteous and learned.");
L(102, "fortune rivals", "- Good fortune is slight, the mother's brothers give no support, and rivals keep pressing.");
L(103, "marriage fame", "+ Happiness rises through marriage; able and well known.");
L(104, "fortune siblings", "- Good fortune is scarce, and an elder brother brings little happiness.");
L(105, "fortune siblings self", "+ Great good fortune, good qualities and beauty, and much happiness from brothers and sisters.");
L(106, "work fame", "+ A ruler or the equal of one, an adviser or a commander; able and honoured by people.");
L(107, "gains character", "+ Money comes in day by day; devoted to elders, able and of good deeds.");
L(108, "fortune wealth", "~ Good fortune leaks away; always spending on good works, and poor from welcoming guests.");
// The 10th lord.
L(109, "fame wealth learning", "+ Learned, well known, rich and a poet; happy after childhood, with wealth growing daily. || illness- Unwell in childhood.");
L(110, "wealth fame father", "+ Wealthy, able, generous, honoured by those who rule, and happy through the father.");
L(111, "siblings character", "+ Happy with brothers, sisters and helpers; brave, able, well spoken and truthful.");
L(112, "home mother wealth", "+ Happy, devoted to the mother's good, master of vehicles, land and house, able and wealthy.");
L(113, "learning children wealth", "+ Knows every branch of learning, is always cheerful, wealthy and blessed with children.");
L(114, "father wealth rivals", "- Little happiness from the father; clever, yet short of money and pressed by rivals.");
L(115, "marriage character", "+ Happy in marriage, thoughtful, able, well spoken, and always true to truth and duty.");
L(116, "work character", "- Without steady work, and given to finding fault with others. || death+ Lives long.");
L(117, "work fame wealth children", "+ A king if born in a king's house, and the equal of one if not; with wealth and children.");
L(118, "work character", "+ Skilled at every kind of work, happy, brave, truthful and devoted to teachers.");
L(119, "gains wealth children", "+ Has wealth and children, is cheerful, able, truthful and always happy.");
L(120, "wealth rivals mind", "- Spends in the houses of those who rule, always fears rivals, and is clever but worried.");
// The 11th lord.
L(121, "gains wealth character", "+ Pure of mind, wealthy and happy, fair to all, a poet, well spoken and always gaining.");
L(122, "wealth gains character", "+ Has every kind of wealth and every success; generous, righteous and always happy.");
L(123, "work wealth siblings", "+ Skilled at every kind of work, rich and happy through brothers and sisters. || illness- Now and then fears sharp pains.");
L(124, "mother home travel gains", "+ Gains from the mother's family, goes on pilgrimage, and enjoys house and land.");
L(125, "children character", "+ The children are happy, learned and good; the parent too is righteous and happy.");
L(126, "rivals travel", "- Lives away from home and is pressed by rivals. || illness- Often unwell. || conduct- Cruel of mind.");
L(127, "marriage gains", "+ Always gains from the spouse's family; generous, able, loving, and led by the husband or wife.");
L(128, "work", "- Undertakings lose. || death+ Lives long. || loss-[marriage] The husband or wife goes first.");
L(129, "fortune fame wealth", "+ Fortunate, clever, truthful, honoured by those who rule, and wealthy.");
L(130, "fame character work", "+ Honoured by those who rule, able, devoted to own duty, wise, truthful and master of the senses.");
L(131, "gains learning", "+ Gains in every kind of work; learning and happiness grow day by day.");
L(132, "wealth travel", `~ Always spending on good works, and keeps company with people of other lands. || ${TWICE}.`);
// The 12th lord.
L(133, "wealth self learning", "- Free with money, weak of body, and short of wealth and learning. || illness- Ailments of phlegm.");
L(134, "wealth character", "+ Always spending on good works; righteous, gentle in speech, able and happy.");
L(135, "siblings character", "- Little happiness from brothers and sisters; dislikes others and looks after self.");
L(136, "mother home", "- Little happiness from the mother; land, vehicles and house wear away day by day.");
L(137, "learning travel", `- Short of learning; spends for the sake of a child and goes on pilgrimage. || ${NOKID}.`);
L(138, "family", "- Quarrels with own people, is quick to anger and unhappy. || conduct- Does wrong and is drawn to another's partner.");
L(139, "marriage", "- Always spending because of marriage; short of strength and learning. || loss-[marriage] Marriage brings little happiness.");
L(140, "gains character", "+ Always gaining, gentle in speech and full of good qualities. || death~ Lives to a middling age.");
L(141, "character", "- Dislikes teachers, falls out even with friends, and looks after own ends.");
L(142, "work father", "- Money goes to those who rule, and the father gives little happiness.");
L(143, "gains", "~ Gains turn into losses; now and then gets wealth that others have kept.");
L(144, "wealth self", "- Spending is heavy and bodily ease is lacking; quick to anger and hostile to people.");

// 145 to 148: how to weigh them. A planet that rules two houses gives two results, and strength decides how much of each.
const HOUSES = done().filter((r) => r.at.startsWith("24.")), FIVE: Graha[] = ["Ma", "Me", "Ju", "Ve", "Sa"];
for (const g of FIVE) w("24.146", "fortune", `~ ${NAME(g)} rules two houses and its two results pull opposite ways; where they are equal, they cancel.`, (k) => {
  const [a, b] = k.rules(g).map((h) => HOUSES.filter((r) => r.at === `24.${(h - 1) * 12 + k.h(g)}` && r.when(k)));
  for (const x of a) for (const y of b) { const t = x.tone !== "mixed" && y.tone !== "mixed" && x.tone !== y.tone && x.topics.find((z) => y.topics.includes(z)); if (t) return say(true, `${k.put(g)}: as lord of house ${k.rules(g)[0]} and of house ${k.rules(g)[1]} it speaks both ways of ${t}`, g); }
  return null;
});
for (const g of SEVEN) w("24.147", "fortune", `+ ${NAME(g)} is at full strength, so what the houses it rules promise comes in full.`, `${g} strong; not ${g} weak`);
for (const g of SEVEN) w("24.148", "fortune", `- ${NAME(g)} is weak, so only a quarter of what the houses it rules promise comes.`, `${g} weak`);

export const RULES: BookRule[] = done();

/*
 * Left out, and why.
 * 12.5 is read narrowly (the 1st lord being Mercury, Jupiter or Venus): read as a list of four planets it holds for nearly every chart. 14.6 likewise holds for nearly everyone.
 * 12.10: the line on who feeds the child is damaged; 16.10 has the same yoga whole. 15.10 to 11a: the planet that stands for the vehicle is not named.
 * 16.13: the sex of an unborn child. 16.14, 16.15, 16.17's birth reading: doubt on fatherhood. 16.30: asks for Jupiter fifth from Saturn and Saturn fifth from Jupiter at once.
 * 17.3, 17.12b: a method for relatives, no single result. 17.10 on Venus and Saturn: the line is mixed up. 17.11 on the nodes: names a caste. 17.19: says "the Moon with the Moon". 17.25: "in its part, in the trine of the 8th" has no clear owner.
 * 18.7 to 18.14: whom a man lies with, by planet. 18.22 to 18.26, 18.28, 18.29, 18.38 to 18.41: marriages or a spouse's death in childhood years. 18.33: "those two" are not named. 18.37: a bride killed by a snake on the third day.
 * 19.11: asks for the 8th lord in its fall in the ascendant, which no rising sign allows.
 * 19.3, 19.7, 20.32, 21.22, 23.7, 23.8, 24.145: method only. 21.3b: the planet's name is damaged ("saihi"). 21.16: "the 10th's part" is unclear. 23.9: a fall into hell.
 */
