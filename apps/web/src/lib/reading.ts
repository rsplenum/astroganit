import {
  avasthas, charaKarakas, conditional, dayFacts, DAY_MS, dms, GRAHA_NAMES, grahaLon, GRAHAS, gulikaMandi, HOUSES, inHouse, jdFromMs, KARAKAS, kpLords, lordOf, makeChart, MORE_VARGAS, named, NAKSHATRAS, read, ripe, sahams, saturnPhases,
  sensitivity, SEVEN, shadbala, significators, signOfHouse, SIGNS, specialAscendants, subPeriods, sunPoints, TEXT_STATUS, transits, VARGAS, vargaSign, vimshottari, vimsopaka, wars, arudhas, yearChart, yogini,
  type Area, type Ayanamsa, type Chart, type DayFacts, type Graha, type Period, type Reading, type Settings,
} from "@astroganit/engine";
import { cast, clock, clockAt, eph, esc, forget, fromHash, placeName, recall, safePlace, save, toHash, when, wire, type Birth, type Cast } from "./birth.ts";
import { kundli, type Style } from "./draw.ts";

const n = (g: Graha) => GRAHA_NAMES[g].en, ord = (h: number) => h + (h === 1 ? "st" : h === 2 ? "nd" : h === 3 ? "rd" : "th");
/** Dates are read at the birthplace: a birth at one in the morning in India is still the evening before in London. */
let zone = "UTC";
const date = (ms: number, o: Intl.DateTimeFormatOptions) => new Date(ms).toLocaleDateString("en-GB", { ...o, year: "numeric", timeZone: zone });
const month = (ms: number) => date(ms, { month: "short" }), day = (ms: number) => date(ms, { day: "numeric", month: "short" }), span = (a: number, b: number) => (month(a) === month(b) ? month(a) : `${month(a)} to ${month(b)}`);
const $ = (id: string) => document.getElementById(id)!;
const VERDICT = { flows: "Flows", steady: "Steady", "asks for care": "Asks for care" };
const share = (x: number) => (x >= 0.1 ? `${Math.round(x * 100)} in 100 births have it` : x >= 0.0005 ? `About 1 in ${Math.round(1 / x)} births` : "Fewer than 1 in 2,000 births");
const AYAN = { lahiri: "Lahiri (Indian standard)", trueChitra: "True Chitra", truePushya: "True Pushya", raman: "Raman", kp: "Krishnamurti", yukteshwar: "Yukteshwar", faganBradley: "Fagan-Bradley" } as const;
const ALL_VARGAS = [...VARGAS, ...MORE_VARGAS];

const prefs = { style: "north" as Style, ayanamsa: "lahiri" as Ayanamsa, node: "mean" as Settings["node"], varga: 9 };
try { Object.assign(prefs, JSON.parse(localStorage.getItem("ag.prefs") ?? "{}")); } catch {}
if (!(prefs.ayanamsa in AYAN)) prefs.ayanamsa = "lahiri";
if (!ALL_VARGAS.some((v) => v.n === prefs.varga)) prefs.varga = 9;
const keep = () => { try { localStorage.setItem("ag.prefs", JSON.stringify(prefs)); } catch {} };

/** Where the reader was: how far down, and which rows were open. */
const place = () => ({ hash: location.hash, y: scrollY, open: [...document.querySelectorAll("#out details[open] > summary")].map((x) => x.textContent) });
const back = (p: { y: number; open: (string | null)[] }) => { document.querySelectorAll<HTMLDetailsElement>("#out details").forEach((d) => { if (p.open.includes(d.querySelector("summary")!.textContent)) d.open = true; }); scrollTo(0, p.y); };

/** Counts requests for a page. A slow answer that is no longer the latest is dropped, so the address and the reading always name the same birth. */
let turn = 0;
export function start() {
  const input = wire("me"), title = document.title, ask = document.querySelector("[data-birth=me]")!;
  let shown: Birth | null = null, first = true;
  const go = () => {
    const b = fromHash(location.hash), damaged = !b && /(^#|&)d=/.test(location.hash), spot = location.hash.slice(1);
    // "Skip to content" and the like point at a part of the page, not at a birth: stay on the reading and put its address back.
    if (!first && !b && spot && document.getElementById(spot)) { if (shown && !$("out").hidden) history.replaceState(null, "", "#" + toHash(shown)); return; }
    let left: ReturnType<typeof place> | null = null;
    // A reload, or Back from another page, returns to the same line of the same reading.
    if (first) try { const kind = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type, p = JSON.parse(sessionStorage.getItem("ag.at") ?? "null"); if (kind !== "navigate" && p?.hash === location.hash) left = p; } catch {}
    first = false;
    if (b) { shown = b; input.fill({ ...b, place: safePlace(b) }); void show(b, left).then((name) => { if (name) input.fill((shown = { ...b, place: name })); }); return; }
    turn++;
    document.title = title; $("out").hidden = true; $("out").innerHTML = ""; $("ask").hidden = false;
    const last = shown ?? recall("me");
    if (last && !damaged) input.fill(last);
    if (damaged) $("me-error").textContent = "This link is damaged, so its chart cannot be opened. Ask for it again, or enter the birth here.";
  };
  ask.addEventListener("submit", async (e) => { e.preventDefault(); const b = await input.read(); if (!b) return; save("me", b); const h = toHash(b); if (location.hash === "#" + h) go(); else location.hash = h; });
  window.addEventListener("hashchange", go);
  window.addEventListener("pagehide", () => { try { if (!$("out").hidden) sessionStorage.setItem("ag.at", JSON.stringify(place())); } catch {} });
  go();
}

async function show(b: Birth, left: { y: number; open: (string | null)[] } | null = null, said = ""): Promise<string | undefined> {
  const out = $("out"), mine = ++turn, wait = () => { if (mine !== turn) return; $("ask").hidden = true; out.innerHTML = `<p class="wrap pt-14 text-xl" role="status">Working out the chart…</p>`; out.hidden = false; };
  // Another birth replaces the reading on the screen; if that takes a moment, say so rather than leave the old one up.
  const slow = out.hidden ? (wait(), 0) : window.setTimeout(wait, 300);
  try {
    const at = Date.now(), [made, name] = await Promise.all([cast(b, { ayanamsa: prefs.ayanamsa, node: prefs.node }), placeName(b), eph.cover(jdFromMs(at)), eph.coverSlow()]), c = made.chart;
    const r = read(c, at), age = Math.floor((at - c.ms) / (365.256363 * DAY_MS)), year = !b.unknown && age >= 0 && age < 120 ? await yearChart(eph, c, age) : null;
    const d = b.unknown ? null : dayFacts(eph, c, made.time.offsetSeconds);
    if (mine !== turn) return;
    zone = b.zone;
    out.innerHTML = page({ ...b, place: name }, made, r, d, year, at);
    document.title = `Birth chart, ${when(b)} | AstroGanit`;
    bind(b, c, r);
    if (left) back(left); else { scrollTo(0, 0); document.querySelector<HTMLElement>("#out h1")!.focus({ preventScroll: true }); }
    if (said) $("said").textContent = said;
    return name;
  } catch (e) {
    if (mine !== turn) return;
    $("ask").hidden = false; out.hidden = true; out.innerHTML = "";
    $("me-error").textContent = e instanceof Error ? e.message : "The chart could not be made. Try again.";
  } finally { clearTimeout(slow); }
}

/** "4:38 ahead of". */
const gap = (s: number) => `${Math.floor(Math.abs(s) / 3600)}:${String(Math.floor((Math.abs(s) % 3600) / 60)).padStart(2, "0")} ${s < 0 ? "behind" : "ahead of"}`;
/** Clock times that need a second look, said beside the birth they belong to. */
function clockNote({ time }: Cast, b: Birth): string {
  if (b.unknown) return "";
  const near = (la: number, lo: number) => Math.abs(b.lat - la) < 0.35 && Math.abs(b.lon - lo) < 0.35;
  switch (time.note) {
    case "india-war-time": return "India's clocks ran an hour ahead during the Second World War, and we have allowed for it. If the time was written down in “old time”, cast the chart again one hour later.";
    case "india-before-1955-city-time": return near(19.02, 72.86) || near(22.56, 88.36) ? "This city kept its own time alongside Indian Standard Time into the 1950s. We used Standard Time. If the family used city time, the ascendant may move." : "";
    case "local-mean-time": { const rail = Math.round((19270 - time.offsetSeconds) / 60); return `In ${b.year} each town kept its own clock by the Sun. We used this town's, ${gap(time.offsetSeconds)} Greenwich, worked out from its longitude.${/Kolkata|Calcutta/.test(b.zone) && b.year >= 1870 && rail ? ` Railway clocks kept Madras time. If the time came from one of those, ${rail > 0 ? "take off" : "add"} ${Math.abs(rail)} minutes first.` : ""}`; }
    case "unusual-offset": return `Clocks here stood ${gap(time.offsetSeconds)} Greenwich then, an unusual setting, and we used it. Early records are patchy.`;
    case "repeated-hour": return `The clocks went back that night, so ${clock(b)} came twice. We used the ${b.later ? "second" : "first"}. <a class="font-semibold no-print" href="#${toHash({ ...b, later: !b.later })}">Use the ${b.later ? "first" : "second"}</a>`;
    case "skipped-hour": return `The clocks went forward that night and never showed ${clock(b)}. We used ${clockAt(time.ms, b)}. Check the time if you can.`;
    default: return "";
  }
}
/** Only the date is known: say what the Moon did that day, and let the reader pick the other part of it. */
function moonNote({ moon }: Cast, b: Birth): string {
  if (!moon) return "";
  const name = (i: number) => { const x = moon.stays[i], y = moon.stays[moon.at]; return x.nak === y.nak && i !== moon.at ? SIGNS[x.sign].en : NAKSHATRAS[x.nak].en + (x.sign !== y.sign && i !== moon.at ? ` in ${SIGNS[x.sign].en}` : ""); };
  const part = (i: number) => (i === 0 ? `before ${clockAt(moon.stays[0].end, b)}` : i === moon.stays.length - 1 ? `after ${clockAt(moon.stays[i].start, b)}` : `from ${clockAt(moon.stays[i].start, b)} to ${clockAt(moon.stays[i].end, b)}`);
  const others = moon.stays.map((_, i) => i).filter((i) => i !== moon.at);
  return `<div class="mt-4 border-2 border-current p-4"><p class="font-semibold">No birth time, so this is a shorter reading.</p>
    <p class="mt-1">${others.length ? `The Moon moved on that day. This reading is for a birth ${part(moon.at)}.` : "The Moon kept one star all that day, so its star and sign are certain."} Houses are counted from the Moon, as custom allows. The ascendant and the dates of your periods need a time, so they are left out.</p>
    ${others.length ? `<p class="mt-2 no-print flex flex-wrap gap-2">${others.map((i) => `<a class="btn-quiet" href="#${toHash({ ...b, part: i })}">Born ${part(i)}: ${name(i)}</a>`).join("")}</p>` : ""}</div>`;
}

type Strength = ReturnType<typeof shadbala> | null;
type Year = Awaited<ReturnType<typeof yearChart>> | null;
const drawing = (c: Chart) => { const of = <T,>(f: (g: Graha) => T) => Object.fromEntries(GRAHAS.map((g) => [g, f(g)])) as Record<Graha, T>; return { asc: c.ascSign, signs: c.signs, deg: { ...of((g) => c.p[g].deg), ...(c.settings.lagna === "moon" ? { Mo: undefined } : {}) }, retro: of((g) => c.p[g].retro && g !== "Ra" && g !== "Ke") }; };
function page(b: Birth, made: Cast, r: Reading, d: DayFacts | null, year: Year, at: number): string {
  const c = made.chart, [head, ...rest] = r.headline.split(". "), note = clockNote(made, b), timed = !b.unknown;
  const jumps: [string, string][] = [["now", "Now"], ["life", "Life"], ["you", "You"], ["yogas", "Yogas"], ["feared", "Doshas"], ...(timed ? [["time", "Timeline"] as [string, string]] : []), ["charts", "Charts"], ["working", "Working"], ["sure", "How sure"]];
  return `
  <section class="slab"><div class="wrap grid gap-x-14 gap-y-6 pt-8 pb-10 lg:grid-cols-2 lg:grid-rows-[auto_1fr]">
    <div class="lg:col-start-2">
      <h1 tabindex="-1" class="text-[clamp(1.9rem,5.5vw,3.1rem)]! outline-none!">${head}</h1>
      <p class="mt-3 text-lg">${rest.join(". ")}</p>
      <p class="mt-4">Born ${when(b)}, ${clock(b)}, ${esc(b.place)}. <a class="no-print font-semibold" href="#">Change</a></p>
      ${moonNote(made, b)}
      ${isChild(c, at) ? `<p class="mt-3">This is a child's chart. Read “you” as the child, and work, money and marriage as leanings for much later.</p>` : ""}
      ${note ? `<p class="mt-3">${note}</p>` : ""}
    </div>
    <div class="max-w-md w-full lg:col-start-1 lg:row-start-1 lg:row-span-2"><p class="mb-2 no-print">Tap any house to read it.</p><div id="main-chart">${kundli(drawing(c), prefs.style, "Birth chart", { press: true, draw: true })}</div>
      <div id="house" class="mt-4 lg:hidden scroll-mb-4" aria-live="polite"></div>
      <div class="mt-4 flex flex-wrap gap-2 no-print"><button class="btn-quiet" data-style="north" aria-pressed="${prefs.style === "north"}">North Indian</button><button class="btn-quiet" data-style="south" aria-pressed="${prefs.style === "south"}">South Indian</button><button class="btn-quiet" data-style="east" aria-pressed="${prefs.style === "east"}">East Indian</button></div>
      <details class="mt-3"><summary class="font-semibold underline w-fit py-1">What the letters mean</summary><p>${GRAHAS.map((g) => `${g} ${n(g)}`).join(", ")}. R means moving backward (retrograde).${prefs.style === "north" ? " The small number in each house is its sign, from 1 for Aries to 12 for Pisces. The top middle house is the first, and they run anticlockwise." : ""}</p></details>
    </div>
    <div id="house-wide" class="hidden lg:block lg:col-start-2" aria-live="polite"></div>
  </div></section>

  <nav class="wrap no-print mt-6" aria-label="In this reading"><ul class="flex flex-wrap gap-x-5 gap-y-1">${jumps.map(([h, t]) => `<li><a class="inline-block py-2 font-semibold" href="#${h}" data-jump="${h}">${t}</a></li>`).join("")}</ul></nav>

  ${block("now", "Where you are now", timed ? "In Jyotish the planets lead your life in turn, each for a number of years." : "", now(c, r, at, timed))}
  ${block("life", "Eight parts of life", "Each is judged from its house in the chart, the planet that rules that house (its lord), and the planets that touch it. The mark on each line shows where you stand among 20,000 other births. Under “Why”, a filled diamond speaks for it, a hollow one against.", `<div>${r.areas.map((a) => area(c, a, at)).join("")}</div>`)}
  ${block("you", "Who you are", "", `<div>${r.nature.map((s) => why(s.title, s.text, s.because)).join("")}</div>${fold("The nine planets, one by one", r.planets.map((s) => why(s.title + (timed ? "" : " from the Moon"), s.text, s.because)))}`)}
  ${block("yogas", "Yogas in this chart", "A yoga is a named combination of planets. Beside each is how many people share it.", yogaList(r))}
  ${block("feared", "The feared ones, checked", "A dosha is a combination people are often warned about. Most charts have one or two.", doshaList(r))}
  ${timed ? block("time", "Your timeline", "The Vimshottari dasha: nine planets, 120 years in all. Open a period to see the shorter ones inside it.", timeline(c, at)) : ""}
  ${block("practice", "What tradition suggests", "Customs, not cures. None of them costs anything.", `<ul class="grid gap-4">${r.practice.map((p) => `<li><strong>${n(p.graha)}.</strong> ${p.text} <span class="text-soft">${p.why}.</span></li>`).join("") || "<li>No planet here asks for special attention.</li>"}</ul>`)}
  ${block("charts", "Divisional charts", "Each one (a varga) divides the signs more finely, to look closer at one part of life.", `<div class="grid gap-8 md:grid-cols-2"><div><label class="label" for="varga">Choose a chart</label><select class="field" id="varga">${VARGAS.map(vOption).join("")}<optgroup label="Used by some schools">${MORE_VARGAS.map(vOption).join("")}</optgroup></select><p id="varga-note" class="mt-3 text-soft"></p></div><div id="varga-chart" class="max-w-sm"></div></div>`)}
  ${block("working", "The working", "", working(c, r, d ? shadbala(c, d) : null, d, year, b.unknown, at))}
  ${block("sure", "How sure is this?", "", sure(b, c, made.time))}
  ${b.unknown ? "" : `<div class="wrap mt-14 no-print"><div class="grid gap-6 md:grid-cols-2"><div><h2 class="text-2xl! mb-2">The same chart as a book</h2><p class="mb-4">About 55 pages: every chart, every way of counting periods, and where each yoga comes from.</p><a class="btn" href="/report#${esc(toHash(b))}">Make the PDF</a></div><div><h2 class="text-2xl! mb-2">Or open it on the workbench</h2><p class="mb-4">Move the clock and watch the chart change. Ask it questions, and check the birth time against events.</p><a class="btn-quiet" href="/workbench#${esc(toHash(b))}">Open the workbench</a></div></div></div>`}
  <div class="wrap mt-14 no-print grid gap-4 max-w-2xl! mx-auto lg:mx-[max(1.25rem,calc((100%-72rem)/2))]">
    <div class="flex flex-wrap items-end gap-3"><div class="grow basis-56 min-w-0"><label class="label" for="who">Name to print on it, if you like</label><input class="field" id="who" maxlength="60" autocomplete="off" /></div><button class="btn" id="print">Print this page</button></div>
    <div class="flex flex-wrap gap-3"><button class="btn-quiet" id="copy">Copy link (it holds the birth details)</button><button class="btn-quiet" id="forget">Forget these details</button></div>
  </div>
  ${TEXT_STATUS === "draft" ? `<div class="wrap"><p class="mt-6 text-soft">The wording of this reading is a first draft, waiting for our Jyotishi's review.</p></div>` : ""}`;
}
const vOption = (v: (typeof VARGAS)[number]) => `<option value="${v.n}"${v.n === prefs.varga ? " selected" : ""}>D${v.n} ${v.name}: ${v.about}</option>`;
const yogaList = (r: Reading) => {
  const row = (y: Reading["yogas"][number]) => why(y.name, `${y.meaning}${y.group === "pattern" || y.group === "mind" ? "" : y.group === "trial" ? (y.strength === "light" ? " Its planets are strong here, so it presses lightly." : "") : y.strength === "light" ? " Its planets are weak here, so read it lightly." : ""}`, [...y.because, `Source: ${y.source}`], share(y.share));
  const all = [...r.yogas].sort((a, b) => a.share - b.share), few = all.filter((y) => y.share < 0.2), many = all.filter((y) => y.share >= 0.2), money = all.filter((y) => y.id === "daridra" || y.group === "wealth");
  return `${few.length ? `<div>${few.map(row).join("")}</div>` : `<p>No uncommon yoga here, which is true of many good charts.</p>`}${many.length ? fold(`${many.length} more that many people share`, many.map(row)) : ""}
    ${money.length > 1 && money.some((y) => y.id === "daridra") ? `<p class="mt-5">One of these speaks of earning and another of money leaking away. Both can be true: they describe different houses.</p>` : ""}`;
};
const doshaList = (r: Reading) => {
  const here = r.doshas.filter((d) => d.strength !== "none"), absent = r.doshas.filter((d) => d.strength === "none" && !d.open), open = r.doshas.filter((d) => d.strength === "none" && d.open), LABEL = { none: "", cancelled: "Cancelled", mild: "Mild", full: "Present" };
  return `${here.length ? `<div>${here.map((d) => why(`${d.name} ${label(LABEL[d.strength], d.strength === "cancelled" ? "text-good" : "text-soft")}`, d.note + (d.open ? ` ${d.open}` : ""), [...d.because, ...d.relief.map((x) => `Eased: ${x}`)])).join("")}</div>` : ""}${open.length ? `<div class="border-t-[1.5px] border-line py-4"><h3>Not settled without a birth time</h3><ul class="mt-1 grid gap-1">${open.map((d) => `<li><strong>${d.name}.</strong> ${d.open}</li>`).join("")}</ul></div>` : ""}${absent.length ? `<p class="border-t-[1.5px] border-line pt-4"><strong>${here.length || open.length ? "Not in this chart:" : "None of them is in this chart:"}</strong> ${absent.map((d) => d.name).join(", ")}.</p>` : ""}`;
};
const label = (t: string, tone: string) => `<span class="${tone} font-body text-base font-semibold ml-2">${t}</span>`;
const fold = (title: string, rows: string[]) => `<details class="mt-5 more"><summary class="btn-quiet">${title}</summary><div class="mt-4">${rows.join("")}</div></details>`;
const block = (id: string, title: string, lead: string, body: string) => `<section id="${id}" tabindex="-1" class="wrap mt-14 grid gap-x-12 gap-y-5 outline-none! lg:grid-cols-[15rem_1fr]"><h2 class="self-start lg:sticky lg:top-4">${title}</h2><div class="min-w-0">${lead ? `<p class="mb-4 text-soft">${lead}</p>` : ""}${body}</div></section>`;
const why = (title: string, text: string, because: string[], side = "") => `<details class="row"><summary><h3>${title}</h3><p class="col-span-2">${text}${side ? ` <span class="text-soft">${side}.</span>` : ""}</p></summary><ul class="why grid gap-1">${because.map((x) => `<li>${x}</li>`).join("")}</ul></details>`;

const hundred = (rank: number) => { const x = Math.round(rank * 100); return x < 1 ? "fewer than 1" : x > 99 ? "more than 99" : String(x); };
/** Where this score falls among other births: the line is everyone, the ends are the lowest and highest, the mark is this chart. */
const bar = (rank: number) => `<svg class="rank col-span-2" viewBox="0 0 300 14" role="img" aria-label="Stronger than in ${hundred(rank)} of 100 births"><path d="M1 7H299M45 3V11M234 3V11"/><path class="at" d="M${(6 + rank * 288).toFixed(0)} 1l6 6-6 6-6-6z"/></svg>`;
function area(c: Chart, a: Area, at: number): string {
  const tone = a.verdict === "flows" ? "text-good" : a.verdict === "asks for care" ? "text-ink" : "text-soft", sign = signOfHouse(c, a.houses[0]), child = isChild(c, at) && ["work", "money", "marriage", "children"].includes(a.id);
  const both = a.windows.length ? ripe(eph, sign, at, a.windows[a.windows.length - 1].end, c.settings) : [];
  const peak = (w: Area["windows"][number]) => both.map((x) => ({ start: Math.max(x.start, w.start), end: Math.min(x.end, w.end) })).filter((x) => x.end - x.start > 14 * DAY_MS);
  return `<details class="row" data-area="${a.id}"><summary><h3>${a.title} ${label(VERDICT[a.verdict], tone)}</h3><p class="col-span-2">${a.lead}</p>${bar(a.rank)}</summary>
    <div class="why grid gap-4"><ul class="grid gap-1">${a.evidence.map((e) => `<li class="${e.weight > 0 ? "up" : e.weight < 0 ? "down" : ""}">${e.text}</li>`).join("")}</ul>
    <p>Weighed together, this is stronger than in ${hundred(a.rank)} of 100 births.</p>
    ${child ? "" : a.windows.length ? `<div><h4 class="font-semibold">Stretches that touch this part of life</h4><ul class="grid gap-2">${a.windows.map((w) => { const p = peak(w); return `<li>${span(w.start, w.end)}. <span class="text-soft">${w.why}.</span>${p.length ? ` Strongest in ${p.map((x) => span(x.start, x.end)).join(" and ")}, when Jupiter and Saturn in the sky both touch this house.` : ""}</li>`; }).join("")}</ul></div>` : c.settings.lagna === "moon" ? "" : quiet(a)}</div></details>`;
}

/** No stretch has both period lords pointing here. That is common, and must not read as a "no". */
function quiet(a: Area): string {
  const parts = [a.throughout ? `Your present ${n(a.throughout.lord)} period touches this throughout, until ${month(a.throughout.end)}: ${n(a.throughout.lord)} ${a.throughout.why}.` : "", a.lighter.length ? `Lighter stretches: ${a.lighter.map((x) => `${span(x.start, x.end)} (${n(x.lord)} ${x.why})`).join("; ")}.` : ""].filter(Boolean);
  return `<p>${parts.length ? parts.join(" ") : "The periods of the next twelve years stress other parts of life."} <span class="text-soft">No stretch in the next twelve years has both period lords pointing here. That speaks of emphasis, not of whether something will happen.</span></p>`;
}
const isChild = (c: Chart, at: number) => at - c.ms < 16 * 365.25 * DAY_MS;

function now(c: Chart, r: Reading, at: number, timed: boolean): string {
  const t = transits(eph, c, at), sat = saturnPhases(eph, c.signs.Mo, at - 1000, at + 1000)[0], slow = t.filter((x) => ["Ju", "Sa", "Ra"].includes(x.graha));
  const NAMES: Record<string, string> = { rising: "the first third", peak: "the middle third", setting: "the last third" };
  const periods = !timed ? `<p>Your present period cannot be named without a birth time. In one day the Moon moves far enough to shift these dates by years. If you learn even the hour, add it.</p>`
    : !r.now.chain.length ? `<p>${at < c.ms ? "This birth lies ahead." : "The periods run for 120 years from birth, and this birth is older than that. Its timeline is below."}</p>`
    : `<div class="grid gap-3 text-lg">${r.now.text.map((x) => `<p>${x}</p>`).join("")}</div>${r.now.next ? `<p>The next great period, ${named(r.now.next.lord)}'s, begins ${day(r.now.next.start)}.</p>` : ""}`;
  return `<div class="grid gap-5">${periods}
    <div><h3>In the sky now</h3><p class="mt-1">These are judged by where a planet stands from your birth Moon.</p><ul class="mt-2 grid gap-2">
      <li>${sat ? (sat.kind === "sade-sati" ? `<strong>You are in sade sati</strong>, ${NAMES[sat.part]} of the seven and a half years Saturn spends near your Moon. It asks for patience and simple living, and is known for building people.` : `<strong>You are in dhaiya</strong>: Saturn's two and a half years in the ${sat.part} from your Moon, which touch ${sat.part === "fourth" ? "home" : "change"}. Go steady.`) : "Saturn is not near your Moon, so you are <strong>not in sade sati</strong>, the seven and a half years many people fear."}</li>
      ${slow.map((x) => `<li>${n(x.graha)} moves through ${SIGNS[x.sign].en}, ${ord(x.fromMoon)} from your Moon: ${x.good ? "held to be helpful" : x.blockedBy ? `helpful, but held back by ${n(x.blockedBy)}` : "held to be testing"}.</li>`).join("")}
    </ul></div></div>`;
}

function timeline(c: Chart, at: number): string {
  const all = vimshottari(c).filter((p, i) => i < 9 || p.start <= at), end = c.ms + 100 * 365.25 * DAY_MS, sat = saturnPhases(eph, c.signs.Mo, c.ms, Math.min(end, Date.UTC(2148, 0, 1))).filter((p) => p.kind === "sade-sati"), age = (ms: number) => Math.floor((ms - c.ms) / (365.25 * DAY_MS)), ages = (a: number, b: number) => (age(a) === age(b) ? `age ${age(a)}` : `age ${age(a)} to ${age(b)}`);
  const runs: { start: number; end: number }[] = [];
  for (const p of sat) { const l = runs[runs.length - 1]; if (l && p.start - l.end < 400 * DAY_MS) l.end = p.end; else runs.push({ start: p.start, end: p.end }); }
  const row = (p: Period) => { const here = at >= p.start && at < p.end, s = Math.max(p.start, c.ms); return `<details class="row plain" ${here ? "open data-now" : ""}><summary><h3>${n(p.lord)} ${GRAHA_NAMES[p.lord].sa === n(p.lord) ? "" : `<span class="font-body text-base font-normal text-soft">${GRAHA_NAMES[p.lord].sa}</span>`}${here ? ` <span class="font-body text-base bg-haldi text-neel px-2 ml-1">now</span>` : ""}</h3><p class="col-span-2 tabular-nums">${day(s)} to ${day(p.end)}, ${ages(s, p.end)}</p></summary><table class="why w-full max-w-md mb-4"><caption class="sr-only">Sub-periods of ${n(p.lord)}</caption><tbody>${subPeriods(p).filter((x) => x.end > c.ms).map((x) => `<tr class="${at >= x.start && at < x.end ? "bg-haldi text-neel font-semibold" : ""}"><th scope="row" class="text-left font-normal py-1 px-2">${n(p.lord)}, ${n(x.lord)}</th><td class="text-right px-2">from ${day(Math.max(x.start, c.ms))}</td></tr>`).join("")}</tbody></table></details>`; };
  return `<div>${all.filter((p) => p.end > c.ms && p.start < end).map(row).join("")}</div>
    <h3 class="mt-8">Sade sati: Saturn's seven and a half years</h3><p class="mt-1">Saturn passes near your birth Moon about every 29 years.</p><ul class="mt-2 grid gap-1 tabular-nums">${runs.map((x) => `<li>${span(x.start, x.end)}, ${ages(x.start, x.end)}${at >= x.start && at < x.end ? " (now)" : ""}</li>`).join("")}</ul>`;
}

/** Numbers line up on the right; words start on the left. */
const table = (cap: string, head: string[], rows: (string | number)[][]) => {
  const num = head.map((_, i) => i > 0 && rows.every((r) => r[i] === undefined || r[i] === "" || /^(<strong>)?[-−]?[\d.°'"′″]+(st|nd|rd|th)?( of \d+)?(<\/strong>)?$/.test(String(r[i])))), side = (i: number) => (num[i] ? "text-right" : "text-left");
  return `<div class="overflow-x-auto" tabindex="0" role="region" aria-label="${cap}"><table class="w-full"><caption class="text-left font-display text-xl font-semibold pb-2">${cap}</caption><thead class="border-b-2 border-ink"><tr>${head.map((h, i) => (h ? `<th scope="col" class="px-2 py-1 font-semibold whitespace-nowrap ${side(i)}">${h}</th>` : `<td></td>`)).join("")}</tr></thead><tbody>${rows.map((r) => `<tr class="border-b border-line align-top">${r.map((v, i) => (i ? `<td class="px-2 py-1 ${side(i)} ${String(v).length > 28 ? "min-w-64" : "whitespace-nowrap"}">${v}</td>` : `<th scope="row" class="px-2 py-1 text-left font-normal whitespace-nowrap">${v}</th>`)).join("")}</tr>`).join("")}</tbody></table></div>`;
};

function working(c: Chart, r: Reading, s: Strength, d: DayFacts | null, year: Year, unknown: boolean, at: number): string {
  const fights = wars(c), war = (g: Graha) => fights.flatMap((w) => (w.winner === g ? [`at war with ${n(w.loser)}, winning`] : w.loser === g ? [`at war with ${n(w.winner)}, losing`] : []));
  const av = r.ashtakavarga, house = Array.from({ length: 12 }, (_, i) => i + 1), sig = significators(c), kar = charaKarakas(c), ar = arudhas(c);
  const parts = [table("Places of the planets", ["", "Sign", "Degree", "House", "Star", "Quarter", "Star lord", "State"], [
    ...(unknown ? [] : [["Ascendant", SIGNS[c.ascSign].en, dms(c.asc % 30), 1, NAKSHATRAS[Math.floor((c.asc / 360) * 27)].en, Math.floor(((c.asc / 360) * 108) % 4) + 1, n(kpLords(c.asc).star), ""]]),
    ...GRAHAS.map((g) => { const p = c.p[g]; return [n(g), SIGNS[p.sign].en, !unknown ? dms(p.deg) : g === "Mo" ? "" : `${Math.floor(p.deg)}°`, p.house, NAKSHATRAS[p.nak].en, unknown ? "" : p.pada, n(p.nakLord), [p.dignity.replace("-", " "), p.retro && g !== "Ra" && g !== "Ke" ? "retrograde" : "", p.combust ? "combust" : "", ...war(g)].filter(Boolean).join(", ")]; }),
    ...c.outer.map((o) => [o.name, SIGNS[Math.floor(o.lon / 30)].en, dms(o.lon % 30), "", NAKSHATRAS[Math.floor((o.lon / 360) * 27)].en, "", "", "not used in the reading"]),
  ])];
  // Everything below turns on the ascendant or the exact Moon.
  if (!unknown) parts.push(table("Ashtakavarga points by house", ["House", ...house.map(String)], [...SEVEN.map((g) => [n(g), ...house.map((h) => av.bav[g][signOfHouse(c, h)])]), ["<strong>All</strong>", ...house.map((h) => `<strong>${av.sav[signOfHouse(c, h)]}</strong>`)]]));
  if (s) parts.push(table("Six-fold strength, in rupas", ["", "Place", "Direction", "Time", "Motion", "Nature", "Aspect", "Total", "Needed"], SEVEN.map((g) => { const x = s[g], f = (v: number) => (v / 60).toFixed(2); return [n(g), f(x.sthana), f(x.dig), f(x.kala), f(x.cheshta), f(x.naisargika), f(x.drik), `<strong>${x.rupas.toFixed(2)}</strong>`, x.required.toFixed(1)]; })));
  if (!unknown) parts.push(table("Jaimini significators", ["", "Planet", "Stands for"], KARAKAS.map(([name], i) => [name, n(kar[i].graha), kar[i].about])));
  if (!unknown) parts.push(table("Arudha of each house", ["House", ...house.map(String)], [["Falls in", ...ar.map((x) => SIGNS[x].en.slice(0, 3))]]));
  const vs = vimsopaka(c), av2 = avasthas(c), where = (x: { name: string; lon: number; about: string }) => [x.name, x.about, SIGNS[Math.floor(x.lon / 30)].en, dms(x.lon % 30), ord(((Math.floor(x.lon / 30) - c.ascSign + 12) % 12) + 1)];
  if (!unknown) parts.push(table("Standing across sixteen charts, and states", ["", "Of 20", "Own or exalted in", "Age", "Waking", "Mood"], GRAHAS.map((g) => [n(g), vs[g].points.toFixed(1), `${vs[g].good} of 16`, av2[g]?.age ?? "", av2[g]?.awake ?? "", av2[g]?.mood ?? ""])));
  if (d) {
    const byDay = c.jdUT < d.sunset, sunAtRise = grahaLon(eph, "Su", d.sunrise, c.settings);
    parts.push(table("Special ascendants", ["", "For", "Sign", "Degree", "House"], specialAscendants(eph, c, d, sunAtRise).map(where)));
    parts.push(table("Shadow points", ["", "What it is", "Sign", "Degree", "House"], [...gulikaMandi(c, d), ...sunPoints(c)].map(where)));
    parts.push(table("Sahams", ["", "For", "Sign", "Degree", "House"], sahams(c, byDay).map(where)));
    parts.push(table("Conditional period systems", ["", "Meant for this birth?", "Its condition", "Now running", "Until"], conditional(c, byDay).map((x) => { const len = x.periods[x.periods.length - 1].end - x.periods[0].start, t = x.periods[0].start + ((((at - x.periods[0].start) % len) + len) % len), p = x.periods.find((q) => t < q.end)!; return [x.name, x.applies ? "<strong>Yes</strong>" : "No", x.when, n(p.lord), month(p.end + at - t)]; })));
  }
  if (year) {
    const yo = yogini(c).find((p) => at >= p.start && at < p.end), run = year.mudda.find((p) => at >= p.start && at < p.end);
    parts.push(table("This year", ["", ""], [["Year chart (Varshaphal)", `${day(year.start)} to ${day(year.end)}, ${SIGNS[year.chart.ascSign].en} rising`], ["Muntha", `${SIGNS[year.munthaSign].en}, ${ord(year.munthaHouse)} house of the year chart (${HOUSES[year.munthaHouse - 1].area})`], ...(run ? [["Mudda period", `${n(run.lord)}, until ${day(run.end)}`]] : []), ...(yo ? [["Yogini period", `${yo.lord}, until ${day(yo.end)}`]] : [])]));
  }
  if (!unknown && sig && c.placidus) parts.push(table("KP: cusps and significators", ["House", "Cusp", "Sign lord", "Star lord", "Sub lord", "Strongest planets for it"], sig.map(({ house: h, grades }) => { const x = c.placidus![h - 1], k = kpLords(x); return [h, `${SIGNS[Math.floor(x / 30)].en.slice(0, 3)} ${dms(x % 30)}`, k.sign, k.star, k.sub, [...new Set(grades.flat())].join(" ")]; })));
  return `<details class="row plain"><summary><h3>The full tables</h3><p class="col-span-2">For astrologers and for checking against another program.</p></summary><div class="why grid gap-10 pt-2">${parts.join("")}</div></details>`;
}

function sure(b: Birth, c: Chart, time: Cast["time"]): string {
  const s = b.unknown ? null : sensitivity((ms) => makeChart(eph, ms, c.lat, c.lon, c.settings), c.ms, 4);
  const say = (ok: boolean, what: string) => `<li class="${ok ? "up" : "down"}">${what} ${ok ? "holds" : "would change"}</li>`;
  return `<div class="grid gap-5"><p>The planets are placed to within a fraction of an arcsecond. The birth time is the weak link: it is seldom known to the minute.</p>
    ${s ? `<div class="why"><p class="mb-2">If the clock was ${s.minutes} minutes out either way:</p><ul class="grid gap-1">${say(s.ascendant, "The rising sign")}${say(s.moonNakshatra, "The Moon's star")}${say(s.navamsaAscendant, "The navamsa (D9) ascendant")}${say(s.dasamsaAscendant, "The dasamsa (D10) ascendant")}${say(s.shashtiamsaAscendant, "The D60 ascendant")}<li>Period dates would move by about ${Math.max(1, Math.round(s.dashaShiftDays))} days</li></ul></div>` : ""}
    <p>Clock used: ${gap(time.offsetSeconds)} Greenwich (${time.note === "local-mean-time" ? "the town's own time" : esc(b.zone)}).</p>
    <div class="grid gap-4 sm:grid-cols-2 no-print max-w-xl">
      <div><label class="label" for="ayan">Ayanamsa, where the zodiac starts</label><select class="field" id="ayan">${Object.entries(AYAN).map(([v, t]) => `<option value="${v}"${v === c.settings.ayanamsa ? " selected" : ""}>${t}</option>`).join("")}</select></div>
      <div><label class="label" for="node">Rahu and Ketu</label><select class="field" id="node"><option value="mean"${c.settings.node === "mean" ? " selected" : ""}>Mean node</option><option value="true"${c.settings.node === "true" ? " selected" : ""}>True node</option></select></div>
    </div><p class="font-semibold empty:hidden" id="said" role="status"></p><p class="text-soft">Ayanamsa in use: ${dms(c.ayan)}.</p></div>`;
}

function bind(b: Birth, c: Chart, r: Reading) {
  const timed = !b.unknown, drawMain = () => { $("main-chart").innerHTML = kundli(drawing(c), prefs.style, "Birth chart", { press: true }); };
  const tell = (h: number, tapped = false) => {
    document.querySelectorAll("#main-chart .cell").forEach((x) => x.setAttribute("aria-pressed", String((x as HTMLElement).dataset.house === String(h))));
    const here = inHouse(c, h), l = lordOf(c, h), s = signOfHouse(c, h);
    const text = `<h2 class="text-2xl!">House ${h}: ${HOUSES[h - 1].area}</h2><p class="mt-2">${SIGNS[s].en} (${SIGNS[s].sa}), ruled by ${named(l)}, which sits in your ${ord(c.p[l].house)} house. ${here.length ? "" : "No planet is here, which is common; read it through its ruler."}</p>${here.map((g) => `<p class="mt-2"><strong>${n(g)}.</strong> ${r.planets.find((x) => x.graha === g)!.text}</p>`).join("")}`;
    // One copy under the chart on a phone, one beside it on a wide screen; only one is ever shown.
    $("house").innerHTML = text; $("house-wide").innerHTML = text;
    if (tapped && matchMedia("(max-width: 63.99rem)").matches) $("house").scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const press = (e: Event) => { const t = (e.target as Element).closest<HTMLElement>("[data-house]"); if (t) { if (e.type === "keydown" && !["Enter", " "].includes((e as KeyboardEvent).key)) return; e.preventDefault(); tell(+t.dataset.house!, true); } };
  $("main-chart").addEventListener("click", press); $("main-chart").addEventListener("keydown", press);
  tell(1);
  document.querySelectorAll<HTMLElement>("[data-style]").forEach((x) => x.addEventListener("click", () => { prefs.style = x.dataset.style as Style; keep(); document.querySelectorAll<HTMLElement>("[data-style]").forEach((y) => y.setAttribute("aria-pressed", String(y === x))); drawMain(); drawVarga(); tell(1); }));
  // Section links must not replace the birth details held in the address.
  document.querySelectorAll<HTMLElement>("[data-jump]").forEach((x) => x.addEventListener("click", (e) => { e.preventDefault(); const to = $(x.dataset.jump!); to.scrollIntoView(); to.focus({ preventScroll: true }); }));
  const edge = timed ? [-4, 4].map((m) => makeChart(eph, c.ms + m * 60_000, c.lat, c.lon, c.settings).asc) : [];
  const pickV = $("varga") as HTMLSelectElement, drawVarga = () => {
    const v = ALL_VARGAS.find((x) => x.n === +pickV.value)!, asc = vargaSign(v.n, c.asc), firm = edge.every((x) => vargaSign(v.n, x) === asc);
    $("varga-chart").innerHTML = kundli({ asc, signs: Object.fromEntries(GRAHAS.map((g) => [g, vargaSign(v.n, c.p[g].lon)])) as Record<Graha, number> }, prefs.style, `D${v.n} ${v.name}`);
    $("varga-note").textContent = `${v.name} is read for ${v.about}. ${!timed ? "Houses here are counted from the Moon, whose exact place needs a birth time, so lean on the other planets." : firm ? "For this birth its ascendant holds even if the clock was 4 minutes out." : "For this birth its ascendant changes if the clock was 4 minutes out, so be sure of the time before leaning on its houses."}`;
  };
  pickV.addEventListener("change", () => { prefs.varga = +pickV.value; keep(); drawVarga(); });
  drawVarga();
  const again = (id: "ayan" | "node") => { prefs.ayanamsa = ($("ayan") as HTMLSelectElement).value as Ayanamsa; prefs.node = ($("node") as HTMLSelectElement).value as Settings["node"]; keep(); void show(b, place(), id === "ayan" ? `Done. The whole reading now uses ${AYAN[prefs.ayanamsa].split(" (")[0]}.` : `Done. The whole reading now uses the ${prefs.node} node.`).then(() => $(id).focus({ preventScroll: true })); };
  $("ayan").addEventListener("change", () => again("ayan")); $("node").addEventListener("change", () => again("node"));
  $("print").addEventListener("click", () => {
    // Paper gets the reading with its reasons for the eight parts of life, and leaves the reference tables out.
    const all = [...document.querySelectorAll<HTMLDetailsElement>("#out details")], was = all.map((d) => d.open), h1 = document.querySelector("#out h1")!, who = ($("who") as HTMLInputElement).value.trim(), line = document.createElement("p");
    all.forEach((d) => { d.open = !!d.closest("#life, #feared") || d.matches("#yogas .more"); });
    line.className = "text-xl font-semibold"; line.textContent = who;
    if (who) h1.before(line);
    addEventListener("afterprint", () => { all.forEach((d, i) => (d.open = was[i])); line.remove(); }, { once: true });
    print();
  });
  $("copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText(location.href); $("copy").textContent = "Copied. Whoever has the link sees the birth details."; } catch { $("copy").textContent = "Copy it from the address bar."; } });
  $("forget").addEventListener("click", () => { $("out").hidden = true; forget(); // hidden first: leaving the page would otherwise note the place again
    location.replace("/kundli"); });
}
