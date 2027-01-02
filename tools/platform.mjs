// The money of the free platform: advertisements plus a question at the price in apps/web/src/lib/terms.ts. Writes the tables in docs/PLATFORM.md.
//   node tools/platform.mjs          rewrites them
//   node tools/platform.mjs --check  works everything a second way and fails if the two differ or the document is stale
import { readFileSync, writeFileSync } from "node:fs";
const PRICE = +/PAISE = (\d+)/.exec(readFileSync(new URL("../apps/web/src/lib/terms.ts", import.meta.url), "utf8"))[1] / 100;
// S = has a source in docs/research or docs/PLATFORM.md. G = my guess.
export const A = {
  rupeesPerDollar: 93, // S
  pagesPerVisit: 2.5, // G
  adPages: 0.7, // G share of pages that may carry an advertisement: none beside birth details, none in the 12 languages Google does not serve
  abroad: 0.15, // G; S: Drik Panchang has 18% from the United States, Canada and the United Kingdom
  india: [40, 165], world: [8, 18], // S rupees, and dollars, per 1,000 page views
  asks: 1 / 2000, // G paid questions per visit
  mostAnswers: 600, // G 20 a day, 30 days: about two hours of his day
  gst: 0.18, fee: 0.02 * 1.18, minutes: 6, // S, S, G per answer with the case sheet ready
  running: [500, 2000, 6000, 20000], // G hosting and tools each month, one for each size below
  multiple: 2.2, // S years of profit paid for a content site: Empire Flippers' typical sale, November 2026
};
const SIZES = [1e5, 5e5, 2e6, 1e7];
const answer = (a) => PRICE / (1 + a.gst) - PRICE * a.fee; // what is left of one question after tax and the gateway
// First way: by page views.
export const month = (visits, i, a = A) => { const views = visits * a.pagesPerVisit * a.adPages, ads = [0, 1].map((k) => (views * (1 - a.abroad) * a.india[k] + views * a.abroad * a.world[k] * a.rupeesPerDollar) / 1000), n = Math.min(a.mostAnswers, visits * a.asks); return { ads, n, his: n * answer(a), profit: ads.map((x) => x - a.running[i]) }; };
// Second way: what one visit is worth, in paise, times the visits.
const again = (visits, i, a = A) => { const worth = (k) => 100 * a.pagesPerVisit * a.adPages * ((1 - a.abroad) * (a.india[k] / 1000) + a.abroad * ((a.world[k] * a.rupeesPerDollar) / 1000)); return [0, 1].map((k) => (visits * worth(k)) / 100 - a.running[i]); };
const rs = (x) => (x >= 1e7 ? `₹${(x / 1e7).toFixed(1)} crore` : x >= 1e5 ? `₹${(x / 1e5).toFixed(1)} lakh` : `₹${(Math.round(x / 500) * 500).toLocaleString("en-IN")}`), people = (x) => (x >= 1e7 ? `${x / 1e7} crore` : `${x / 1e5} lakh`);
const rows = SIZES.map((v, i) => { const m = month(v, i), b = again(v, i); if (m.profit.some((x, k) => Math.abs(x - b[k]) > 0.5)) { console.log(`the two ways differ at ${v}`); process.exit(1); } return `| ${people(v)} | ${rs(m.ads[0])} to ${rs(m.ads[1])} | ${Math.round(m.n)} | ${rs(m.his)} | ${rs(m.profit[0] * 12 * A.multiple)} to ${rs(m.profit[1] * 12 * A.multiple)} |`; });
const text = `| Visits a month | Advertisements, a month | Questions answered | To him, a month | What the site might sell for |\n|---|---:|---:|---:|---:|\n${rows.join("\n")}\n\nOne question at ₹${PRICE}: ₹${(PRICE - PRICE / (1 + A.gst)).toFixed(2)} is GST once registered, ₹${(PRICE * A.fee).toFixed(2)} is Razorpay's, and ₹${answer(A).toFixed(2)} is left. At ${A.minutes} minutes an answer that is about ₹${Math.round((answer(A) * 60) / A.minutes / 10) * 10} an hour for him.`;
// The astrologer's month, worked two ways: what is left of one month times the payers; and the whole sum less the tax and the fee.
const PASS = +/PASS = \{ paise: (\d+)/.exec(readFileSync(new URL("../apps/web/src/lib/terms.ts", import.meta.url), "utf8"))[1] / 100, keep = PASS / (1 + A.gst) - PASS * A.fee, PAYERS = [100, 1000, 5000, 20000];
const perLakh = month(1e5, 0).ads, lakhs = (x) => (x >= 10 ? Math.round(x) : x.toFixed(1)), payers = PAYERS.map((n) => { const one = n * keep, all = n * PASS - (n * PASS * A.gst) / (1 + A.gst) - n * PASS * A.fee; if (Math.abs(one - all) > 0.5) { console.log(`the two ways differ at ${n} astrologers`); process.exit(1); } return `| ${n.toLocaleString("en-IN")} | ${rs(one)} | ${lakhs(one / perLakh[1])} to ${lakhs(one / perLakh[0])} lakh |`; });
const pro = `| Astrologers paying | Left each month | Visits that would earn the same by advertisements |\n|---:|---:|---:|\n${payers.join("\n")}\n\nOne month at ₹${PASS}: ₹${(PASS - PASS / (1 + A.gst)).toFixed(2)} is GST once registered, ₹${(PASS * A.fee).toFixed(2)} is Razorpay's, and ₹${keep.toFixed(2)} is left. A report costs us nothing to make: the astrologer's own phone or computer does the work.`;
const file = new URL("../docs/PLATFORM.md", import.meta.url), old = readFileSync(file, "utf8"), now = old.replace(/(<!-- pro -->\n)[\s\S]*?(<!-- \/pro -->)/, (_, a, b) => `${a}${pro}\n${b}`).replace(/(<!-- money -->\n)[\s\S]*?(<!-- \/money -->)/, (_, a, b) => `${a}${text.trim()}\n${b}`);
if (!/<!-- money -->\n[\s\S]*?<!-- \/money -->/.test(old)) { console.log("docs/PLATFORM.md has no place for the tables"); process.exit(1); }
if (process.argv.includes("--check")) { if (now !== old) { console.log("docs/PLATFORM.md is stale: run node tools/platform.mjs"); process.exit(1); } console.log("the platform's money agrees, worked two ways"); } else { writeFileSync(file, now); console.log(text); }
