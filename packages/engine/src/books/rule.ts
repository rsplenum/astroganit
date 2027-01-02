/** The shape of a rule taken from a book. One file per book; every rule names its verse. */
import type { Kit, Reason } from "./kit.ts";
import type { Graha } from "../zodiac.ts";

export const BOOKS = {
  bphs: ["Brihat Parashara Hora Shastra", "Parashara"], bj: ["Brihat Jataka", "Varahamihira"], lj: ["Laghu Jataka", "Varahamihira"], saravali: ["Saravali", "Kalyana Varma"],
  phala: ["Phaladeepika", "Mantreswara"], jparijata: ["Jataka Parijata", "Vaidyanatha"], sarvartha: ["Sarvartha Chintamani", "Venkatesha"], horasara: ["Hora Sara", "Prithuyashas"],
  uttarak: ["Uttara Kalamrita", "Kalidasa"], jaimini: ["Jaimini Sutras", "Jaimini"], jtattva: ["Jataka Tattva", "Mahadeva"], bhavartha: ["Bhavartha Ratnakara", "Ramanuja"],
  laghup: ["Laghu Parashari", "after Parashara"], bhrigu: ["Bhrigu Sutras", "after Bhrigu"], chamatkar: ["Chamatkara Chintamani", "Narayana Bhatta"], mansagari: ["Manasagari", "Manasagara"],
  prasna: ["Prashna Marga", "of Kerala"], samhita: ["Brihat Samhita", "Varahamihira"], tajika: ["Tajika Neelakanthi", "Neelakantha"], muhurta: ["Muhurta Chintamani", "Rama Daivajna"],
  horaratna: ["Hora Ratna", "Balabhadra"], jbharana: ["Jatakabharana", "Dhundhiraja"], dvallabha: ["Daivajna Vallabha", "Varahamihira"], shat: ["Shatpanchashika", "Prithuyashas"], custom: ["Common practice", "no single old book"],
} as const;
export type BookId = keyof typeof BOOKS;

export const TOPICS = ["self", "character", "mind", "learning", "wealth", "family", "siblings", "home", "mother", "father", "children", "rivals", "health", "marriage", "fortune", "work", "fame", "gains", "travel", "release", "longevity"] as const;
export type Topic = (typeof TOPICS)[number];
/** yoga: a named or unnamed combination. house, sign, lord, star, division: where one thing stands. pair: planets together. look: who looks at whom. period: what a planet's period brings. day: the tithi, weekday, month or year of birth. */
export type Kind = "yoga" | "house" | "sign" | "lord" | "star" | "division" | "pair" | "look" | "period" | "pada" | "day";
/** Why a statement is kept out of the ordinary report. The library still shows the verse, and an astrologer can switch these on. */
export type Grave = "death" | "illness" | "loss" | "conduct" | "birth" | "women";

export interface BookRule {
  /** Unique: book, verse, and a letter where one verse holds several rules. "bj.13.3a" */
  id: string;
  /** Verse in our own library edition: "chapter.verse". */
  at: string;
  kind: Kind;
  /** The name the text gives the combination, in plain letters, when it gives one. */
  name?: string;
  topics: Topic[];
  tone: "good" | "hard" | "mixed";
  grave?: Grave;
  /** What the verse says follows, in our own plain words, faithful and short. */
  says: string;
  /** For kind "period": whose period it speaks of. [maha], [maha, antar] or [maha, antar, pratyantar]. `when` then tests only the chart. */
  lords?: Graha[];
  /** Does it hold here? Null when not. */
  when: (k: Kit) => Reason | null;
}
