// The money model behind docs/FEASIBILITY.md. Every figure in the report's money tables comes from here.
//   node tools/money.mjs          rewrites the tables in the report
//   node tools/money.mjs --check  works everything out a second way and fails if the two differ or the report is stale
import { readFileSync, writeFileSync } from "node:fs";

// S = has a source in docs/research. G = my guess, to be replaced by real numbers in the first 90 days.
export const A = {
  rate: 93, // S rupees per dollar; RBI reference about 93.65 on 30 Dec 2026, rounded down
  reading: { world: 149 * 93, india: 2999 }, // S band: abroad $216-345, India Rs 2,000-7,500, Topmate median Rs 1,890
  report: { world: 19 * 93, india: 499 }, // S band: Rs 599-1,499 for printed-style reports
  gst: { world: 0, india: 0.18 }, // S exports zero-rated under an LUT; India prices include GST
  fee: { world: 0.03 * 1.18, india: 0.02 * 1.18 }, // S Razorpay 3% and 2%, plus GST on the fee
  refund: { world: 0.04, india: 0.077 }, // S app-store medians, used as a stand-in
  jyotishiReading: 0.5, jyotishiReport: 0.1, // G share of what is left after GST, fee and refunds
  retainer: { perMonth: 25000, months: 6 }, // G for checking the rules and the wording
  setUp: 125000, running: 8000, // G agreements, registration, policies; then domain, hosting, email, booking, accountant per month
  pagesPerVisit: 2.5, // G
  adRpm: { world: [8 * 93, 18 * 93], india: [40, 165] }, // S rupees per 1,000 page views
  worldShare: 0.35, // G share of visits from outside India
  capacity: 80, // G readings a month: 4 a day, 20 days
};
// G: visits in month 12, readings per visit, reports per visit, and readings a month that come by word of mouth
export const CASES = {
  Careful: { visits: 6000, reading: { world: 0.0005, india: 0.0003 }, report: { world: 0.002, india: 0.001 }, direct: 2 },
  Middle: { visits: 25000, reading: { world: 0.001, india: 0.0006 }, report: { world: 0.005, india: 0.003 }, direct: 6 },
  Strong: { visits: 60000, reading: { world: 0.0015, india: 0.0007 }, report: { world: 0.01, india: 0.005 }, direct: 12 },
};
const DIRECT_WORLD = 0.7, SIDES = ["world", "india"];
const left = (kind, side) => { const p = A[kind][side]; return (p / (1 + A.gst[side])) * (1 - A.refund[side]) - p * A.fee[side]; };
const keep = (kind, side) => left(kind, side) * (1 - (kind === "reading" ? A.jyotishiReading : A.jyotishiReport));

// First way: totals by formula. Visits grow with the square of the month, so a year is 650/144 of month twelve.
function year(c) {
  const growth = Array.from({ length: 12 }, (_, i) => ((i + 1) / 12) ** 2), visits = c.visits * growth.reduce((a, b) => a + b, 0), share = { world: A.worldShare, india: 1 - A.worldShare }, d = { world: DIRECT_WORLD, india: 1 - DIRECT_WORLD };
  const peak = SIDES.reduce((s, k) => s + c.visits * share[k] * c.reading[k] + c.direct * d[k], 0);
  if (peak > A.capacity) throw new Error("readings pass his capacity; the formula does not hold");
  const n = Object.fromEntries(SIDES.map((k) => [k, { reading: visits * share[k] * c.reading[k] + 12 * c.direct * d[k], report: visits * share[k] * c.report[k] }]));
  const sum = (f) => SIDES.reduce((s, k) => s + f(k), 0);
  const sales = sum((k) => n[k].reading * A.reading[k] + n[k].report * A.report[k]);
  const his = sum((k) => n[k].reading * left("reading", k) * A.jyotishiReading + n[k].report * left("report", k) * A.jyotishiReport) + A.retainer.perMonth * A.retainer.months;
  const kept = sum((k) => n[k].reading * left("reading", k) + n[k].report * left("report", k)) - his - A.setUp - 12 * A.running;
  const ads = [0, 1].map((i) => sum((k) => (visits * share[k] * A.pagesPerVisit * A.adRpm[k][i]) / 1000));
  return { visits, readings: n.world.reading + n.india.reading, peak, reports: n.world.report + n.india.report, sales, his, kept, ads };
}
// Second way: a month-by-month ledger in whole paise, one line per kind of sale.
function ledger(c) {
  let cash = 0, his = 0, sales = 0, readings = 0; const paise = (x) => Math.round(x * 100);
  cash -= paise(A.setUp);
  for (let m = 1; m <= 12; m++) {
    const visits = (c.visits * m * m) / 144; cash -= paise(A.running);
    if (m <= A.retainer.months) { cash -= paise(A.retainer.perMonth); his += paise(A.retainer.perMonth); }
    for (const side of SIDES) {
      const from = side === "world" ? visits * A.worldShare : visits - visits * A.worldShare, talk = side === "world" ? c.direct * DIRECT_WORLD : c.direct - c.direct * DIRECT_WORLD;
      for (const [kind, sold, part] of [["reading", from * c.reading[side] + talk, A.jyotishiReading], ["report", from * c.report[side], A.jyotishiReport]]) {
        const billed = sold * A[kind][side], tax = billed - billed / (1 + A.gst[side]), back = (billed - tax) * A.refund[side], fee = billed * A.fee[side], rest = billed - tax - back - fee, paid = rest * part;
        sales += paise(billed); his += paise(paid); cash += paise(rest) - paise(paid); if (kind === "reading") readings += sold;
      }
    }
  }
  return { sales: sales / 100, his: his / 100, kept: cash / 100, readings };
}

const inr = (x) => (x < 0 ? "−" : "") + "₹" + Math.round(Math.abs(x)).toLocaleString("en-IN"), lakh = (x) => (x < 0 ? "−" : "") + "₹" + (Math.abs(x) / 1e5).toFixed(1) + " lakh", round = (x) => Math.round(x).toLocaleString("en-IN");
const perK = (k, i) => A.pagesPerVisit * A.adRpm[k][i], result = Object.fromEntries(Object.entries(CASES).map(([k, c]) => [k, year(c)]));
const tables = {
  one: ["| | Visitor abroad | Visitor in India |", "|---|---:|---:|",
    `| What the customer pays for a reading | $149 (${inr(A.reading.world)}) | ${inr(A.reading.india)}, GST included |`,
    `| Left after GST, gateway fee and refunds | ${inr(left("reading", "world"))} | ${inr(left("reading", "india"))} |`,
    `| His half | ${inr(left("reading", "world") * A.jyotishiReading)} | ${inr(left("reading", "india") * A.jyotishiReading)} |`,
    `| The business's half | ${inr(keep("reading", "world"))} | ${inr(keep("reading", "india"))} |`,
    `| The business's part of a written report ($19 / ${inr(A.report.india)}) | ${inr(keep("report", "world"))} | ${inr(keep("report", "india"))} |`].join("\n"),
  ads: ["| From 1,000 visits | Visitors abroad | Visitors in India |", "|---|---:|---:|",
    `| Advertisements | ${inr(perK("world", 0))} to ${inr(perK("world", 1))} | ${inr(perK("india", 0))} to ${inr(perK("india", 1))} |`,
    `| One booked reading | ${inr(keep("reading", "world"))} | ${inr(keep("reading", "india"))} |`,
    `| Five written reports | ${inr(5 * keep("report", "world"))} | ${inr(5 * keep("report", "india"))} |`,
    `| Readings win once one visitor books in every | ${round((1000 * keep("reading", "world")) / perK("world", 1))} | ${round((1000 * keep("reading", "india")) / perK("india", 1))} |`].join("\n"),
  year: ["| First twelve months | " + Object.keys(result).join(" | ") + " |", "|---|" + "---:|".repeat(3),
    ...[["Visits in month twelve", (r, c) => round(c.visits)], ["Readings in the year (most in one month)", (r) => `${round(r.readings)} (${round(r.peak)})`], ["Written reports sold", (r) => round(r.reports)], ["Customers pay", (r) => lakh(r.sales)], ["He earns", (r) => lakh(r.his)], ["The business keeps, before your time and income tax", (r) => lakh(r.kept)], ["The same visits on advertisements alone", (r) => `${lakh(r.ads[0])} to ${lakh(r.ads[1])}`]]
      .map(([t, f]) => `| ${t} | ${Object.keys(result).map((k) => f(result[k], CASES[k])).join(" | ")} |`)].join("\n"),
  lines: [`- Running costs of ${inr(A.running)} a month are covered by **${Math.ceil(A.running / keep("reading", "world"))} readings abroad** or ${Math.ceil(A.running / keep("reading", "india"))} in India.`,
    `- ${Math.ceil(90000 / (left("reading", "world") * A.jyotishiReading))} readings abroad a month pay him ₹90,000, the middle of what Astrotalk said its top astrologers averaged (₹80,000 to ₹1,00,000, in 2022).`,
    `- His ceiling at ${A.capacity} readings a month, seven in ten abroad, is ${lakh(A.capacity * (0.7 * left("reading", "world") + 0.3 * left("reading", "india")) * A.jyotishiReading)} a month for him and the same for the business. Growth past that needs reports, members or a second astrologer.`].join("\n"),
};

const file = new URL("../docs/FEASIBILITY.md", import.meta.url), old = readFileSync(file, "utf8");
let next = old;
for (const [k, v] of Object.entries(tables)) { const re = new RegExp(`(<!-- money:${k} -->)[\\s\\S]*?(<!-- /money -->)`); if (!re.test(next)) throw new Error(`the report has no place for table ${k}`); next = next.replace(re, () => `<!-- money:${k} -->\n${v}\n<!-- /money -->`); }
if (process.argv.includes("--check")) {
  const bad = [];
  for (const [k, c] of Object.entries(CASES)) { const a = result[k], b = ledger(c); for (const f of ["sales", "his", "kept", "readings"]) if (Math.abs(a[f] - b[f]) > 1) bad.push(`${k} ${f}: ${a[f]} by formula, ${b[f]} by ledger`); }
  if (next !== old) bad.push("docs/FEASIBILITY.md is out of date: run node tools/money.mjs");
  if (bad.length) { console.log(bad.join("\n")); process.exit(1); }
  console.log("money ok");
} else { writeFileSync(file, next); console.log(Object.values(tables).join("\n\n")); }
