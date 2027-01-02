/** The terms of a paid question, shared by the page and the server so the two can never differ. */
export const PAISE = 4900, HOURS = 48, PER_MONTH = 3, MAX_WORDS = 400, KEEP_DAYS = 180, QUEUE = 40;
export const TOPICS = { work: "Work", money: "Money", marriage: "Marriage and partnership", children: "Children", home: "Home and property", learning: "Study", fortune: "Something else" } as const;
export type Topic = keyof typeof TOPICS;
export const REFUSALS = { health: "Illness or how long someone will live: please ask a doctor.", child: "Pregnancy or the sex of a child: this is not foretold here, and in India telling the sex of an unborn child is against the law.", chance: "Lottery, betting or the price of a share: a chart cannot tell you this.", law: "The result of a court case: please ask a lawyer.", unclear: "The question was not clear enough to answer well.", other: "This is not a question a chart can answer honestly." } as const;
export const rupees = (paise: number) => "₹" + paise / 100;
/** The astrologer's month: reports on his own letterhead. */
export const PASS = { paise: 9900, reports: 30, days: 30 } as const;
