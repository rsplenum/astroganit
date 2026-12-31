import {
  avasthas, charaKarakas, conditional, DAY_MS, dayFacts, dms, grahaLon, gulikaMandi, MORE_VARGAS, sahams, specialAscendants, sunPoints, vimsopaka, GRAHA_NAMES, GRAHAS, HOUSES, inHouse, jdFromMs, KARAKAS, kpLords, lordOf, makeChart, NAKSHATRAS, read, saturnPhases, sensitivity, SEVEN, shadbala, significators,
  signOfHouse, SIGNS, subPeriods, TEXT_STATUS, transits, VARGAS, vargaSign, vimshottari, arudhas, yearChart, yogini, minutesPerPart,
  type Area, type Ayanamsa, type Chart, type DayFacts, type Graha, type Period, type Reading, type Settings,
} from "@astroganit/engine";
import { cast, clock, eph, esc, fromHash, recall, save, toHash, when, wire, type Birth } from "./birth.ts";
import { kundli, type Style } from "./draw.ts";

const n = (g: Graha) => GRAHA_NAMES[g].en, ord = (h: number) => h + (h === 1 ? "st" : h === 2 ? "nd" : h === 3 ? "rd" : "th");
const month = (ms: number) => new Date(ms).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
const day = (ms: number) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const span = (a: number, b: number) => `${month(a)} to ${month(b)}`;
const $ = (id: string) => document.getElementById(id)!;
const VERDICT = { flows: "Flows", steady: "Steady", "asks for care": "Asks for care" };
const share = (x: number) => (x >= 0.1 ? `${Math.round(x * 100)} in 100 births have it` : x >= 0.0005 ? `About 1 in ${Math.round(1 / x)} births` : "Fewer than 1 in 2,000 births");

const prefs = { style: "north" as Style, ayanamsa: "lahiri" as Ayanamsa, node: "mean" as Settings["node"], varga: 9 };
try { Object.assign(prefs, JSON.parse(localStorage.getItem("ag.prefs") ?? "{}")); } catch {}
const keep = () => { try { localStorage.setItem("ag.prefs", JSON.stringify(prefs)); } catch {} };

export function start() {
  const input = wire("me");
  const go = () => {
    const b = fromHash(location.hash);
    if (b) { input.fill(b); void show(b); return; }
    $("out").hidden = true; $("ask").hidden = false;
    const last = recall("me");
    if (last) input.fill(last);
  };
  document.querySelector("[data-birth=me]")!.addEventListener("submit", (e) => { e.preventDefault(); const b = input.read(); if (b) { save("me", b); location.hash = toHash(b); } });
  window.addEventListener("hashchange", go);
  go();
}

async function show(b: Birth) {
  const out = $("out");
  try {
    const { chart: c, time } = await cast(b, { ayanamsa: prefs.ayanamsa, node: prefs.node }), at = Date.now();
    await Promise.all([eph.cover(jdFromMs(at)), eph.coverSlow()]);
    const r = read(c, at), age = Math.floor((at - c.ms) / (365.256363 * DAY_MS)), year = age >= 0 && age < 120 ? await yearChart(eph, c, age) : null;
    const day = b.unknown ? null : dayFacts(eph, c, time.offsetSeconds), strength = day ? shadbala(c, day) : null;
    out.innerHTML = page(b, c, r, time.note, time.offsetSeconds, strength, day, year, at);
    $("ask").hidden = true; out.hidden = false;
    document.title = `Birth chart, ${when(b)} | AstroGanit`;
    bind(b, c, r);
    scrollTo(0, 0);
  } catch (e) {
    $("ask").hidden = false; out.hidden = true;
    $("me-error").textContent = e instanceof Error ? e.message : "The chart could not be made. Try again.";
  }
}

const NOTES: Record<string, string> = {
  "india-war-time": "India's clocks ran an hour ahead during the Second World War, and we have allowed for it. If the time was written down in “old time”, cast the chart again one hour later.",
  "india-before-1955-city-time": "Bombay and Calcutta kept their own city time alongside Indian Standard Time into the 1950s. We used Standard Time. If the family used city time, the ascendant may move.",
  "local-mean-time": "This place kept its own local time then. We used the historical offset recorded for it; early records are patchy.",
  "repeated-hour": "The clocks went back that night, so this time happened twice. We used the first.",
  "skipped-hour": "The clocks went forward and skipped this time. We used the time just after.",
};

type Strength = ReturnType<typeof shadbala> | null;
function page(b: Birth, c: Chart, r: Reading, note: string, offset: number, strength: Strength, day: DayFacts | null, year: Awaited<ReturnType<typeof yearChart>> | null, at: number): string {
  const of = <T,>(f: (g: Graha) => T) => Object.fromEntries(GRAHAS.map((g) => [g, f(g)])) as Record<Graha, T>;
  const main = kundli({ asc: c.ascSign, signs: c.signs, deg: of((g) => c.p[g].deg), retro: of((g) => c.p[g].retro && g !== "Ra" && g !== "Ke") }, prefs.style, "Birth chart", { press: true, draw: true });
  return `
  <section class="slab"><div class="wrap grid gap-x-14 gap-y-6 pt-8 pb-10 lg:grid-cols-2 lg:grid-rows-[auto_1fr]">
    <div class="lg:col-start-2">
      <h1 class="text-[clamp(1.9rem,5.5vw,3.1rem)]!">${r.headline.split(". ")[0]}</h1>
      <p class="mt-3 text-lg">${r.headline.split(". ").slice(1).join(". ")}</p>
      <p class="mt-4">Born ${when(b)}, ${clock(b)}, ${esc(b.place)}. <a class="no-print font-semibold" href="/kundli#">Change</a></p>
      ${b.unknown ? `<p class="mt-3 font-semibold">Without a birth time the houses are counted from the Moon, as custom allows. The Moon's star and the planets' signs hold; the ascendant is left out.</p>` : ""}
      ${NOTES[note] ? `<p class="mt-3">${NOTES[note]}</p>` : ""}
    </div>
    <div class="max-w-md w-full lg:col-start-1 lg:row-start-1 lg:row-span-2"><div id="main-chart">${main}</div>
      <div class="mt-3 flex flex-wrap gap-2 no-print"><button class="btn-quiet" data-style="north" aria-pressed="${prefs.style === "north"}">North Indian</button><button class="btn-quiet" data-style="south" aria-pressed="${prefs.style === "south"}">South Indian</button></div>
    </div>
    <div class="lg:col-start-2"><div id="house" aria-live="polite"></div><p class="mt-3 no-print">Tap any house in the chart to read it.</p></div>
  </div></section>

  <nav class="wrap no-print mt-6" aria-label="In this reading"><ul class="flex flex-wrap gap-x-5 gap-y-1">${[["now", "Now"], ["life", "Life"], ["you", "You"], ["yogas", "Yogas"], ["feared", "Doshas"], ["time", "Timeline"], ["charts", "Charts"], ["working", "Working"], ["sure", "How sure"]].map(([h, t]) => `<li><a class="inline-block py-2 font-semibold" href="#${h}" data-jump="${h}">${t}</a></li>`).join("")}</ul></nav>

  ${block("now", "Where you are now", now(c, r, year, at))}
  ${block("life", "Eight parts of life", `<div>${r.areas.map(area).join("")}</div>`)}
  ${block("you", "Who you are", `<div>${r.nature.map((s) => why(s.title, s.text, s.because)).join("")}</div>${fold("The nine planets, one by one", r.planets.map((s) => why(s.title, s.text, s.because)))}`)}
  ${block("yogas", "Yogas in this chart", yogaList(r))}
  ${block("feared", "The feared ones, checked", `<div>${r.doshas.map((d) => why(d.name, d.strength === "none" ? "Not in this chart." : d.note, d.because.length ? [...d.because, ...d.relief.map((x) => `Eased: ${x}`)] : ["None of its conditions is met."], { none: "Absent", cancelled: "Cancelled", mild: "Mild", full: "Present" }[d.strength])).join("")}</div>`)}
  ${block("time", "Your timeline", timeline(c, at))}
  ${block("practice", "What tradition suggests", `<ul class="grid gap-4">${r.practice.map((p) => `<li><strong>${n(p.graha)}.</strong> ${p.text} <span class="text-soft">${p.why}.</span></li>`).join("")}</ul>`)}
  ${block("charts", "Divisional charts", `<div class="grid gap-8 md:grid-cols-2"><div><label class="label" for="varga">Choose a chart</label><select class="field" id="varga">${VARGAS.map((v) => `<option value="${v.n}"${v.n === prefs.varga ? " selected" : ""}>D${v.n} ${v.name}: ${v.about}</option>`).join("")}<optgroup label="Used by some schools">${MORE_VARGAS.map((v) => `<option value="${v.n}"${v.n === prefs.varga ? " selected" : ""}>D${v.n} ${v.name}: ${v.about}</option>`).join("")}</optgroup></select><p id="varga-note" class="mt-3 text-soft"></p></div><div id="varga-chart" class="max-w-sm"></div></div>`)}
  ${block("working", "The working", working(c, r, strength, day, b.unknown, at))}
  ${block("sure", "How sure is this?", sure(b, c, offset))}
  <div class="wrap mt-12 no-print flex flex-wrap gap-3"><button class="btn" id="print">Save as PDF or print</button><button class="btn-quiet" id="copy">Copy a private link</button></div>
  ${TEXT_STATUS === "draft" ? `<div class="wrap"><p class="mt-6 text-soft">The wording of this reading is a first draft, waiting for our Jyotishi's review.</p></div>` : ""}`;
}
const yogaList = (r: Reading) => {
  const row = (y: Reading["yogas"][number]) => why(y.name, `${y.meaning}${y.strength === "light" ? " Its planets are weak here, so read it lightly." : ""}`, [...y.because, `Source: ${y.source}`], share(y.share));
  const all = [...r.yogas].sort((a, b) => a.share - b.share), few = all.filter((y) => y.share < 0.2), many = all.filter((y) => y.share >= 0.2);
  return `${few.length ? `<div>${few.map(row).join("")}</div>` : `<p>No uncommon yoga here, which is true of many good charts.</p>`}${many.length ? fold(`${many.length} more that many people share`, many.map(row)) : ""}`;
};
const fold = (title: string, rows: string[]) => `<details class="mt-5 more"><summary class="btn-quiet">${title}</summary><div class="mt-4">${rows.join("")}</div></details>`;
const block = (id: string, title: string, body: string) => `<section id="${id}" class="wrap mt-14 grid gap-x-12 gap-y-5 lg:grid-cols-[15rem_1fr]"><h2 class="self-start lg:sticky lg:top-4">${title}</h2><div class="min-w-0">${body}</div></section>`;
const why = (title: string, text: string, because: string[], side = "") => `<details class="row"><summary><h3>${title}</h3><p class="col-span-2">${text}${side ? ` <span class="text-soft">${side}.</span>` : ""}</p></summary><ul class="why grid gap-1">${because.map((x) => `<li>${x}</li>`).join("")}</ul></details>`;

function area(a: Area): string {
  const tone = a.verdict === "flows" ? "text-good" : a.verdict === "asks for care" ? "text-care" : "text-soft";
  return `<details class="row" data-area="${a.id}"><summary><h3>${a.title} <span class="${tone} font-body text-base font-semibold ml-2">${VERDICT[a.verdict]}</span></h3><p class="col-span-2">${a.lead}</p></summary>
    <div class="why grid gap-4"><ul class="grid gap-1">${a.evidence.map((e) => `<li class="${e.weight > 0 ? "up" : "down"}">${e.text}</li>`).join("")}</ul>
    ${a.windows.length ? `<div><h4 class="font-semibold">Stretches that touch this part of life</h4><ul class="grid gap-1">${a.windows.map((w) => `<li>${span(w.start, w.end)}. <span class="text-soft">${w.why}</span></li>`).join("")}</ul></div>` : `<p class="text-soft">No period in the next twelve years is given over to this; it moves quietly.</p>`}</div></details>`;
}

function now(c: Chart, r: Reading, year: Awaited<ReturnType<typeof yearChart>> | null, at: number): string {
  if (!r.now.chain.length) return `<p>This birth lies outside the 120-year cycle at today's date.</p>`;
  const t = transits(eph, c, at), sat = saturnPhases(eph, c.signs.Mo, at - 1000, at + 1000)[0], slow = t.filter((x) => ["Ju", "Sa", "Ra"].includes(x.graha));
  const NAMES: Record<string, string> = { rising: "the first third", peak: "the middle third", setting: "the last third" };
  return `<div class="grid gap-5"><div class="grid gap-3 text-lg">${r.now.text.map((x) => `<p>${x}</p>`).join("")}</div>
    ${r.now.next ? `<p>The next great period, ${n(r.now.next.lord)}, begins ${day(r.now.next.start)}.</p>` : ""}
    <ul class="grid gap-2">
      <li>${sat ? (sat.kind === "sade-sati" ? `<strong>You are in sade sati</strong>, ${NAMES[sat.part]} of Saturn's seven and a half years near your Moon. It asks for patience and simple living, and is known for building people.` : `<strong>You are in dhaiya</strong>: Saturn's two and a half years in the ${sat.part} from your Moon, which touch ${sat.part === "fourth" ? "home" : "change"}. Go steady. You are not in sade sati.`) : "You are not in sade sati."}</li>
      ${slow.map((x) => `<li>${n(x.graha)} now moves through ${SIGNS[x.sign].en}, ${ord(x.fromMoon)} from your Moon${x.points !== null ? `, where it holds ${x.points} of 8 points` : ""}: ${x.good ? "held to be helpful" : x.blockedBy ? `helpful, but held back by ${n(x.blockedBy)}` : "held to be testing"}.</li>`).join("")}
      ${year ? `<li>Your year from ${day(year.start)} to ${day(year.end)}: ${SIGNS[year.chart.ascSign].en} rises in the year chart and Muntha falls in its ${ord(year.munthaHouse)} house, turning attention to ${HOUSES[year.munthaHouse - 1].area}.</li>` : ""}
    </ul></div>`;
}

function timeline(c: Chart, at: number): string {
  const all = vimshottari(c), end = c.ms + 100 * 365.25 * DAY_MS, sat = saturnPhases(eph, c.signs.Mo, c.ms, Math.min(end, Date.UTC(2148, 0, 1))).filter((p) => p.kind === "sade-sati");
  const runs: { start: number; end: number }[] = [];
  for (const p of sat) { const l = runs[runs.length - 1]; if (l && p.start - l.end < 400 * DAY_MS) l.end = p.end; else runs.push({ start: p.start, end: p.end }); }
  const row = (p: Period) => { const here = at >= p.start && at < p.end, s = Math.max(p.start, c.ms); return `<details class="row" ${here ? "open data-now" : ""}><summary><h3>${n(p.lord)}${here ? ` <span class="font-body text-base bg-haldi text-neel px-2 ml-1">now</span>` : ""}</h3><p class="col-span-2 tabular-nums">${day(s)} to ${day(p.end)}, age ${Math.floor((s - c.ms) / (365.25 * DAY_MS))} to ${Math.floor((p.end - c.ms) / (365.25 * DAY_MS))}</p></summary><table class="why w-full max-w-md mb-4"><caption class="sr-only">Sub-periods of ${n(p.lord)}</caption><tbody>${subPeriods(p).filter((x) => x.end > c.ms).map((x) => `<tr class="${at >= x.start && at < x.end ? "bg-haldi text-neel font-semibold" : ""}"><th scope="row" class="text-left font-normal py-1 px-2">${n(p.lord)}, ${n(x.lord)}</th><td class="text-right px-2">from ${day(Math.max(x.start, c.ms))}</td></tr>`).join("")}</tbody></table></details>`; };
  const yo = yogini(c).find((p) => at >= p.start && at < p.end);
  return `<div class="[&_.row>summary::after]:content-['Open']! [&_.row[open]>summary::after]:content-['Close']!">${all.filter((p) => p.end > c.ms && p.start < end).map(row).join("")}</div>
    <h3 class="mt-8">Saturn's seven and a half years</h3><ul class="mt-2 grid gap-1 tabular-nums">${runs.map((x) => `<li>${span(x.start, x.end)}${at >= x.start && at < x.end ? " (now)" : ""}</li>`).join("")}</ul>
    ${yo ? `<p class="mt-6">By the 36-year Yogini cycle you are in ${yo.lord}, until ${day(yo.end)}.</p>` : ""}`;
}

const cells = (x: (string | number)[], head = false) => x.map((v, i) => (head ? `<th scope="col" class="px-2 py-1 font-semibold ${i ? "text-right" : "text-left"}">${v}</th>` : i ? `<td class="px-2 py-1 text-right">${v}</td>` : `<th scope="row" class="px-2 py-1 text-left font-normal">${v}</th>`)).join("");
const table = (cap: string, head: string[], rows: (string | number)[][]) => `<div class="overflow-x-auto" tabindex="0" role="region" aria-label="${cap}"><table class="w-full whitespace-nowrap"><caption class="text-left font-display text-xl font-semibold pb-2">${cap}</caption><thead class="border-b-2 border-ink"><tr>${cells(head, true)}</tr></thead><tbody>${rows.map((r) => `<tr class="border-b border-line">${cells(r)}</tr>`).join("")}</tbody></table></div>`;

function working(c: Chart, r: Reading, s: Strength, d: DayFacts | null, unknown: boolean, at: number): string {
  const av = r.ashtakavarga, house = Array.from({ length: 12 }, (_, i) => i + 1), sig = significators(c), kar = charaKarakas(c), ar = arudhas(c);
  const parts = [table("Places of the planets", ["", "Sign", "Degree", "House", "Star", "Quarter", "Star lord", "State"], [
    ...(unknown ? [] : [["Ascendant", SIGNS[c.ascSign].en, dms(c.asc % 30), 1, NAKSHATRAS[Math.floor((c.asc / 360) * 27)].en, Math.floor(((c.asc / 360) * 108) % 4) + 1, n(kpLords(c.asc).star), ""]]),
    ...GRAHAS.map((g) => { const p = c.p[g]; return [n(g), SIGNS[p.sign].en, dms(p.deg), p.house, NAKSHATRAS[p.nak].en, p.pada, n(p.nakLord), [p.dignity.replace("-", " "), p.retro && g !== "Ra" && g !== "Ke" ? "retrograde" : "", p.combust ? "combust" : ""].filter(Boolean).join(", ")]; }),
    ...c.outer.map((o) => [o.name, SIGNS[Math.floor(o.lon / 30)].en, dms(o.lon % 30), "", NAKSHATRAS[Math.floor((o.lon / 360) * 27)].en, "", "", "not used in the reading"]),
  ])];
  parts.push(table("Ashtakavarga points by house", ["House", ...house.map(String)], [...SEVEN.map((g) => [n(g), ...house.map((h) => av.bav[g][signOfHouse(c, h)])]), ["<strong>All</strong>", ...house.map((h) => `<strong>${av.sav[signOfHouse(c, h)]}</strong>`)]]));
  if (s) parts.push(table("Six-fold strength, in rupas", ["", "Place", "Direction", "Time", "Motion", "Nature", "Aspect", "Total", "Needed"], SEVEN.map((g) => { const x = s[g], f = (v: number) => (v / 60).toFixed(2); return [n(g), f(x.sthana), f(x.dig), f(x.kala), f(x.cheshta), f(x.naisargika), f(x.drik), `<strong>${x.rupas.toFixed(2)}</strong>`, x.required.toFixed(1)]; })));
  parts.push(table("Jaimini significators", ["", "Planet", "Stands for"], KARAKAS.map(([name], i) => [name, n(kar[i].graha), kar[i].about])));
  if (!unknown) parts.push(table("Arudha of each house", ["House", ...house.map(String)], [["Falls in", ...ar.map((x) => SIGNS[x].en.slice(0, 3))]]));
  const vs = vimsopaka(c), av2 = avasthas(c), where = (x: { name: string; lon: number; about: string }) => [x.name, x.about, SIGNS[Math.floor(x.lon / 30)].en, dms(x.lon % 30), ord(((Math.floor(x.lon / 30) - c.ascSign + 12) % 12) + 1)];
  parts.push(table("Standing across sixteen charts, and states", ["", "Of 20", "Own or exalted in", "Age", "Waking", "Mood"], GRAHAS.map((g) => [n(g), vs[g].points.toFixed(1), `${vs[g].good} of 16`, av2[g]?.age ?? "", av2[g]?.awake ?? "", av2[g]?.mood ?? ""])));
  if (d) {
    const byDay = c.jdUT < d.sunset, sunAtRise = grahaLon(eph, "Su", d.sunrise, c.settings);
    parts.push(table("Special ascendants", ["", "For", "Sign", "Degree", "House"], specialAscendants(eph, c, d, sunAtRise).map(where)));
    parts.push(table("Shadow points", ["", "", "Sign", "Degree", "House"], [...gulikaMandi(c, d), ...sunPoints(c)].map(where)));
    parts.push(table("Sahams", ["", "For", "Sign", "Degree", "House"], sahams(c, byDay).map(where)));
    parts.push(table("Conditional period systems", ["", "Meant for this birth?", "Its condition", "Now running", "Until"], conditional(c, byDay).map((x) => { const len = x.periods[x.periods.length - 1].end - x.periods[0].start, t = x.periods[0].start + ((((at - x.periods[0].start) % len) + len) % len), p = x.periods.find((q) => t < q.end)!; return [x.name, x.applies ? "<strong>Yes</strong>" : "No", x.when, n(p.lord), month(p.end + at - t)]; })));
  }
  if (sig && c.placidus) parts.push(table("KP: cusps and significators", ["House", "Cusp", "Sign lord", "Star lord", "Sub lord", "Strongest planets for it"], sig.map(({ house: h, grades }) => { const x = c.placidus![h - 1], k = kpLords(x); return [h, `${SIGNS[Math.floor(x / 30)].en.slice(0, 3)} ${dms(x % 30)}`, k.sign, k.star, k.sub, [...new Set(grades.flat())].join(" ")]; })));
  return `<details class="row"><summary><h3>Show the tables</h3><p class="col-span-2">For astrologers and for checking against another program.</p></summary><div class="why grid gap-10 pt-2">${parts.join("")}</div></details>`;
}

function sure(b: Birth, c: Chart, offset: number): string {
  const h = Math.floor(Math.abs(offset) / 3600), m = Math.floor((Math.abs(offset) % 3600) / 60), sg = offset < 0 ? "-" : "+";
  const s = b.unknown ? null : sensitivity((ms) => makeChart(eph, ms, c.lat, c.lon, c.settings), c.ms, 4);
  const say = (ok: boolean, what: string) => `<li class="${ok ? "up" : "down"}">${what} ${ok ? "holds" : "would change"}</li>`;
  return `<div class="grid gap-5"><p>The planets are placed to within a fraction of an arcsecond. The birth time is the weak link: it is seldom known to the minute.</p>
    ${s ? `<div class="why"><p class="mb-2">If the clock was ${s.minutes} minutes out either way:</p><ul class="grid gap-1">${say(s.ascendant, "The rising sign")}${say(s.moonNakshatra, "The Moon's star")}${say(s.navamsaAscendant, "The navamsa (D9) ascendant")}${say(s.dasamsaAscendant, "The dasamsa (D10) ascendant")}${say(s.shashtiamsaAscendant, "The D60 ascendant")}<li>Period dates would move by about ${Math.max(1, Math.round(s.dashaShiftDays))} days</li></ul></div>` : ""}
    <p>Clock used: ${sg}${h}:${String(m).padStart(2, "0")} from Greenwich (${esc(b.zone)}).</p>
    <div class="grid gap-4 sm:grid-cols-2 no-print max-w-xl">
      <div><label class="label" for="ayan">Ayanamsa</label><select class="field" id="ayan">${([["lahiri", "Lahiri (Indian standard)"], ["trueChitra", "True Chitra"], ["truePushya", "True Pushya"], ["raman", "Raman"], ["kp", "Krishnamurti"], ["yukteshwar", "Yukteshwar"], ["faganBradley", "Fagan-Bradley"]] as const).map(([v, t]) => `<option value="${v}"${v === c.settings.ayanamsa ? " selected" : ""}>${t}</option>`).join("")}</select></div>
      <div><label class="label" for="node">Rahu and Ketu</label><select class="field" id="node"><option value="mean"${c.settings.node === "mean" ? " selected" : ""}>Mean node</option><option value="true"${c.settings.node === "true" ? " selected" : ""}>True node</option></select></div>
    </div><p class="text-soft">Ayanamsa in use: ${dms(c.ayan)}.</p></div>`;
}

function bind(b: Birth, c: Chart, r: Reading) {
  const house = $("house"), drawMain = () => {
    const of = <T,>(f: (g: Graha) => T) => Object.fromEntries(GRAHAS.map((g) => [g, f(g)])) as Record<Graha, T>;
    $("main-chart").innerHTML = kundli({ asc: c.ascSign, signs: c.signs, deg: of((g) => c.p[g].deg), retro: of((g) => c.p[g].retro && g !== "Ra" && g !== "Ke") }, prefs.style, "Birth chart", { press: true });
  };
  const tell = (h: number) => {
    document.querySelectorAll("#main-chart .cell").forEach((x) => x.setAttribute("aria-pressed", String((x as HTMLElement).dataset.house === String(h))));
    const here = inHouse(c, h), l = lordOf(c, h), s = signOfHouse(c, h);
    house.innerHTML = `<h2 class="text-2xl!">House ${h}: ${HOUSES[h - 1].area}</h2><p class="mt-2">${SIGNS[s].en}, ruled by ${n(l)}, which sits in your ${ord(c.p[l].house)} house. ${here.length ? "" : "No planet is here, which is common; read it through its lord."} It holds ${r.ashtakavarga.sav[s]} points, against an average of 28.</p>${here.map((g) => `<p class="mt-2"><strong>${n(g)}.</strong> ${r.planets.find((x) => x.graha === g)!.text}</p>`).join("")}`;
  };
  const press = (e: Event) => { const t = (e.target as Element).closest<HTMLElement>("[data-house]"); if (t) { if (e.type === "keydown" && !["Enter", " "].includes((e as KeyboardEvent).key)) return; e.preventDefault(); tell(+t.dataset.house!); } };
  $("main-chart").addEventListener("click", press); $("main-chart").addEventListener("keydown", press);
  tell(1);
  document.querySelectorAll<HTMLElement>("[data-style]").forEach((x) => x.addEventListener("click", () => { prefs.style = x.dataset.style as Style; keep(); document.querySelectorAll<HTMLElement>("[data-style]").forEach((y) => y.setAttribute("aria-pressed", String(y === x))); drawMain(); drawVarga(); tell(1); }));
  // Section links must not replace the birth details held in the address.
  document.querySelectorAll<HTMLElement>("[data-jump]").forEach((x) => x.addEventListener("click", (e) => { e.preventDefault(); $(x.dataset.jump!).scrollIntoView(); }));
  const pickV = $("varga") as HTMLSelectElement, drawVarga = () => {
    const v = VARGAS.find((x) => x.n === +pickV.value)!, min = minutesPerPart(v.n);
    $("varga-chart").innerHTML = kundli({ asc: vargaSign(v.n, c.asc), signs: Object.fromEntries(GRAHAS.map((g) => [g, vargaSign(v.n, c.p[g].lon)])) as Record<Graha, number> }, prefs.style, `D${v.n} ${v.name}`);
    $("varga-note").textContent = `${v.name} is read for ${v.about}. Its ascendant changes about every ${min >= 10 ? Math.round(min) : min.toFixed(0)} minutes, so ${v.n <= 9 ? "a birth time good to a few minutes is enough" : v.n <= 30 ? "it needs a birth time known to a minute or two" : "it is only as good as a birth time known to the minute"}.`;
  };
  pickV.addEventListener("change", () => { prefs.varga = +pickV.value; keep(); drawVarga(); });
  drawVarga();
  const again = () => { prefs.ayanamsa = ($("ayan") as HTMLSelectElement).value as Ayanamsa; prefs.node = ($("node") as HTMLSelectElement).value as Settings["node"]; keep(); void show(b); };
  $("ayan").addEventListener("change", again); $("node").addEventListener("change", again);
  $("print").addEventListener("click", () => { document.querySelectorAll("details").forEach((d) => (d.open = true)); print(); });
  $("copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText(location.href); $("copy").textContent = "Copied. Whoever has the link sees the birth details."; } catch { $("copy").textContent = "Copy it from the address bar."; } });
}
