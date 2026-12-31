// The money model behind docs/FEASIBILITY.md. Every figure in the report's money tables comes from here.
//   node tools/money.mjs          rewrites the tables in the report
//   node tools/money.mjs --check  works everything out a second way and fails if the two differ or the report is stale
import { readFileSync, writeFileSync } from "node:fs";

// S = has a source in docs/research. G = my guess, to be replaced by real numbers in the first 90 days.
const D = 93; // S rupees per dollar: about 93.65 on 30 Dec 2026, rounded down
export const A = {
  reading: { world: 99 * D, india: 2999 }, // G, set between the seller prices found (S: Rs 4,999 aimed at Indians abroad, $216-345 aimed at Westerners; India Rs 2,000-7,500)
  report: { world: 15 * D, india: 499 }, // G; S: AstroSage $9 / Rs 599-996, Clickastro Rs 699-1,499
  reportsFrom: 4, // month in which written reports go on sale (PLAN.md)
  gst: { world: 0, india: 0.18 }, // S; charged from the first day, which is the careful assumption
  fee: { world: 0.03 * 1.18, india: 0.02 * 1.18 }, // S Razorpay's 3% and 2%, plus GST on the fee
  refund: { world: 0.04, india: 0.077 }, // S, but for phone apps; a stand-in
  jyotishiReading: 0.5, jyotishiReport: 0.1, // G share of what is left after GST, fee and refunds
  retainer: { perMonth: 25000, months: 6 }, // G
  setUp: 125000, running: 8000, marketing: 10000, // G agreements and registration; hosting, tools, accountant; boosting his films, small events
  pagesPerVisit: 2.5, // G
  adRpm: { world: [8 * D, 18 * D], india: [40, 3 * D] }, // S rupees per 1,000 page views; India sources disagree (Rs 40-165, or $1-3), so the widest span
  worldShare: 0.35, directWorld: 0.7, // G share of visits, and of word-of-mouth clients, from abroad
  capacity: 40, // G readings a month: two a day, 20 days, at 2 to 2.5 hours each with preparation and the written summary
};
// G: visits in month 12 (month 1 is when booking opens), readings per visit, reports per visit, and readings a month from people he or you already know
export const CASES = {
  "Nobody buys": { visits: 0, reading: { world: 0, india: 0 }, report: { world: 0, india: 0 }, direct: 0 },
  Careful: { visits: 6000, reading: { world: 0.0005, india: 0.0003 }, report: { world: 0.002, india: 0.001 }, direct: 2 },
  Middle: { visits: 25000, reading: { world: 0.001, india: 0.0006 }, report: { world: 0.005, india: 0.003 }, direct: 6 },
  Strong: { visits: 60000, reading: { world: 0.0015, india: 0.0007 }, report: { world: 0.01, india: 0.005 }, direct: 12 },
};
const SIDES = ["world", "india"], sum = (xs) => xs.reduce((a, b) => a + b, 0);
const left = (a, kind, side) => { const p = a[kind][side]; return (p / (1 + a.gst[side])) * (1 - a.refund[side]) - p * a.fee[side]; };
const keep = (a, kind, side) => left(a, kind, side) * (1 - (kind === "reading" ? a.jyotishiReading : a.jyotishiReport));
const fixed = (a, months) => a.setUp + months * (a.running + a.marketing) + Math.min(months, a.retainer.months) * a.retainer.perMonth;

// First way: count what is sold each month, then multiply by what each sale leaves.
export function year(c, a = A) {
  const share = { world: a.worldShare, india: 1 - a.worldShare }, d = { world: a.directWorld, india: 1 - a.directWorld };
  const months = Array.from({ length: 12 }, (_, i) => {
    const m = i + 1, visits = c.visits * (m / 12) ** 2, want = Object.fromEntries(SIDES.map((k) => [k, visits * share[k] * c.reading[k] + c.direct * d[k]])), asked = want.world + want.india, room = asked > a.capacity ? a.capacity / asked : 1;
    return { visits, asked, strangers: (asked - c.direct) * room, world: want.world * room, india: want.india * room, rep: Object.fromEntries(SIDES.map((k) => [k, m >= a.reportsFrom ? visits * share[k] * c.report[k] : 0])) };
  });
  const n = Object.fromEntries(SIDES.map((k) => [k, { reading: sum(months.map((m) => m[k])), report: sum(months.map((m) => m.rep[k])) }])), over = (f) => sum(SIDES.map(f));
  const hisSales = over((k) => n[k].reading * left(a, "reading", k) * a.jyotishiReading + n[k].report * left(a, "report", k) * a.jyotishiReport), last = months[11];
  return {
    visits: sum(months.map((m) => m.visits)), readings: n.world.reading + n.india.reading, last: last.world + last.india, turnedAway: sum(months.map((m) => Math.max(0, m.asked - a.capacity))), reports: n.world.report + n.india.report,
    sales: over((k) => n[k].reading * a.reading[k] + n[k].report * a.report[k]), his: hisSales + a.retainer.perMonth * a.retainer.months, hisLast: over((k) => last[k] * left(a, "reading", k) * a.jyotishiReading + last.rep[k] * left(a, "report", k) * a.jyotishiReport),
    kept: over((k) => n[k].reading * keep(a, "reading", k) + n[k].report * keep(a, "report", k)) - fixed(a, 12),
    ads: [0, 1].map((i) => over((k) => (sum(months.map((m) => m.visits)) * share[k] * a.pagesPerVisit * a.adRpm[k][i]) / 1000)),
    by: (upTo) => ({ all: sum(months.slice(0, upTo).map((m) => m.world + m.india)), strangers: sum(months.slice(0, upTo).map((m) => m.strangers)) }),
  };
}
// Second way: a cash book in whole paise, one line for every movement of money, written without using anything above but the inputs.
function ledger(c, a = A) {
  let cash = 0, his = 0, sales = 0, readings = 0; const paise = (x) => Math.round(x * 100);
  cash -= paise(a.setUp);
  for (let m = 1; m <= 12; m++) {
    cash -= paise(a.running); cash -= paise(a.marketing);
    if (m <= a.retainer.months) { cash -= paise(a.retainer.perMonth); his += paise(a.retainer.perMonth); }
    const seen = (c.visits * m * m) / 144, abroad = seen * a.worldShare, home = seen - abroad;
    let r1 = abroad * c.reading.world + c.direct * a.directWorld, r2 = home * c.reading.india + c.direct - c.direct * a.directWorld;
    if (r1 + r2 > a.capacity) { const t = r1 + r2; r1 = (r1 * a.capacity) / t; r2 = a.capacity - r1; }
    readings += r1 + r2;
    const lines = [[r1, "reading", "world", a.jyotishiReading], [r2, "reading", "india", a.jyotishiReading]];
    if (m >= a.reportsFrom) lines.push([abroad * c.report.world, "report", "world", a.jyotishiReport], [home * c.report.india, "report", "india", a.jyotishiReport]);
    for (const [sold, kind, side, part] of lines) {
      const billed = sold * a[kind][side], tax = billed - billed / (1 + a.gst[side]), back = (billed - tax) * a.refund[side], rest = billed - tax - back - billed * a.fee[side];
      sales += paise(billed); his += paise(rest * part); cash += paise(rest) - paise(rest * part);
    }
  }
  return { sales: sales / 100, his: his / 100, kept: cash / 100, readings };
}

const inr = (x) => (x < 0 ? "−" : "") + "₹" + Math.round(Math.abs(x)).toLocaleString("en-IN"), lakh = (x) => (x < 0 ? "−" : "") + "₹" + (Math.abs(x) / 1e5).toFixed(1) + " lakh", round = (x) => Math.round(x).toLocaleString("en-IN");
const ads = (k, i) => A.pagesPerVisit * A.adRpm[k][i], names = Object.keys(CASES), result = Object.fromEntries(names.map((k) => [k, year(CASES[k])])), selling = names.slice(1);
const perK = (c, side) => 1000 * (c.reading[side] * keep(A, "reading", side) + c.report[side] * keep(A, "report", side));
const spread = (x) => `${inr(x[0])} to ${inr(x[1])}`;
const What = (label, change, c = CASES.Middle) => [label, year({ ...c, ...(change.c ?? {}) }, { ...A, ...(change.a ?? {}) }).kept];
const what = [
  What("As it stands", {}), What("Indians abroad will pay only ₹4,999", { a: { reading: { ...A.reading, world: 4999 } } }), What("They will pay $149", { a: { reading: { ...A.reading, world: 149 * D } } }),
  What("No word of mouth at all", { c: { direct: 0 } }), What("Half as many visitors buy", { c: { reading: { world: 0.0005, india: 0.0003 }, report: { world: 0.0025, india: 0.0015 } } }),
  What("Marketing costs ₹50,000 a month", { a: { marketing: 50000 } }), What("He asks for 60% of each reading", { a: { jyotishiReading: 0.6 } }),
];
const tables = {
  risk: `**What you can lose:** about ${lakh(fixed(A, 3))} if you stop at day 90, and ${lakh(fixed(A, 12))} if you go the whole year and nobody buys. Your own time is on top.`,
  one: ["| | Client abroad | Client in India |", "|---|---:|---:|",
    `| Price of a reading, to test | $99 (${inr(A.reading.world)}) | ${inr(A.reading.india)}, GST included |`,
    `| Left after GST, gateway fee and refunds | ${inr(left(A, "reading", "world"))} | ${inr(left(A, "reading", "india"))} |`,
    `| His half | ${inr(left(A, "reading", "world") * A.jyotishiReading)} | ${inr(left(A, "reading", "india") * A.jyotishiReading)} |`,
    `| The business's half | ${inr(keep(A, "reading", "world"))} | ${inr(keep(A, "reading", "india"))} |`,
    `| The business's part of a written report ($15 / ${inr(A.report.india)}) | ${inr(keep(A, "report", "world"))} | ${inr(keep(A, "report", "india"))} |`].join("\n"),
  ads: ["| What 1,000 visits leave the business | Visitors abroad | Visitors in India |", "|---|---:|---:|",
    `| Advertisements | ${spread([ads("world", 0), ads("world", 1)])} | ${spread([ads("india", 0), ads("india", 1)])} |`,
    ...selling.map((k) => `| Readings and reports, ${k.toLowerCase()} case | ${inr(perK(CASES[k], "world"))} | ${inr(perK(CASES[k], "india"))} |`)].join("\n"),
  year: [`| First twelve months | ${names.join(" | ")} |`, "|---|" + "---:|".repeat(names.length),
    ...[["Visits in month twelve", (r, c) => round(c.visits)], ["Readings a month from people you or he know", (r, c) => c.direct], ["Readings in the year (in month twelve)", (r) => `${round(r.readings)} (${round(r.last)})`], ["Written reports sold", (r) => round(r.reports)], ["Clients pay", (r) => lakh(r.sales)], ["He earns in the year", (r) => lakh(r.his)], ["He earns in month twelve", (r) => inr(r.hisLast)], ["**The business keeps,** before your time and income tax", (r) => `**${lakh(r.kept)}**`], ["The same visits on advertisements alone, before any costs", (r) => (r.visits ? `${lakh(r.ads[0])} to ${lakh(r.ads[1])}` : "nothing")]]
      .map(([t, f]) => `| ${t} | ${names.map((k) => f(result[k], CASES[k])).join(" | ")} |`)].join("\n"),
  what: ["| The middle case, if… | The business keeps in year one |", "|---|---:|", ...what.map(([t, v]) => `| ${t} | ${lakh(v)} |`)].join("\n"),
  gates: ["| Paid readings since booking opened | " + selling.join(" | ") + " |", "|---|" + "---:|".repeat(selling.length),
    ...[["By day 90 (of these, found you through the site)", 3], ["By day 180", 6], ["By day 365", 12]].map(([t, m]) => `| ${t} | ${selling.map((k) => { const b = result[k].by(m); return m === 3 ? `${round(b.all)} (${round(b.strangers)})` : `${round(b.all)} (${round(b.strangers)})`; }).join(" | ")} |`)].join("\n"),
  lines: [`- The monthly bills (${inr(A.running + A.marketing)} with marketing) are covered by **${Math.ceil((A.running + A.marketing) / keep(A, "reading", "world"))} readings abroad** or ${Math.ceil((A.running + A.marketing) / keep(A, "reading", "india"))} in India.`,
    `- A client abroad leaves the business ${inr(keep(A, "reading", "world"))}. That is the most you can spend to win one, unless they come back.`,
    `- He would need ${Math.ceil(90000 / (left(A, "reading", "world") * A.jyotishiReading))} readings abroad a month to earn ₹90,000, the middle of what Astrotalk said in 2022 its top astrologers averaged. **Ask what he earns now before you offer him this.**`,
    `- At ${A.capacity} readings a month, seven in ten abroad, his diary is full. That is about ${lakh(A.capacity * (0.7 * left(A, "reading", "world") + 0.3 * left(A, "reading", "india")) * A.jyotishiReading)} a month for him and the same for the business. In the strong case ${round(result.Strong.turnedAway)} people are turned away in the first year.`].join("\n"),
};

const file = new URL("../docs/FEASIBILITY.md", import.meta.url), old = readFileSync(file, "utf8");
let next = old;
for (const [k, v] of Object.entries(tables)) { const re = new RegExp(`(<!-- money:${k} -->)[\\s\\S]*?(<!-- /money -->)`); if (!re.test(next)) throw new Error(`the report has no place for table ${k}`); next = next.replace(re, () => `<!-- money:${k} -->\n${v}\n<!-- /money -->`); }
if (process.argv.includes("--check")) {
  const bad = [];
  for (const k of names) { const a = year(CASES[k]), b = ledger(CASES[k]); for (const f of ["sales", "his", "kept", "readings"]) if (Math.abs(a[f] - b[f]) > 1) bad.push(`${k} ${f}: ${a[f]} one way, ${b[f]} by the cash book`); }
  if (Math.abs(result["Nobody buys"].kept + fixed(A, 12)) > 0.01) bad.push("with no sales the loss should equal the fixed costs");
  if (next !== old) bad.push("docs/FEASIBILITY.md is out of date: run node tools/money.mjs");
  if (bad.length) { console.log(bad.join("\n")); process.exit(1); }
  console.log("money ok");
} else { writeFileSync(file, next); console.log(Object.values(tables).join("\n\n")); }
