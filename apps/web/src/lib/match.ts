/** Matching two births, or two birth stars. By the eight tests and 36 points in most of India; by the ten poruthams where Tamil and Malayalam are read. English shows both. */
import { GRAHA_NAMES, match, matchStars, NAKSHATRAS, poruthams, SIGNS, starPlace, type Agreement, type Chart, type Dosha, type Koota, type StarPlace } from "@astroganit/engine";
import { clock, num } from "../i18n/format.ts";
import type { Words } from "../i18n/words.ts";
import { cast, clockAt, recall, save, toHash, wire, type Birth, type Cast } from "./birth.ts";
import { esc } from "./today.ts";

const KEY = "ag.matched", MARK = { yes: "good", some: "half", no: "poor" } as const;
const full = (s: string) => s.replace(/\b(Su|Mo|Ma|Me|Ju|Ve|Sa)\b/g, (g) => GRAHA_NAMES[g as "Su"].en);
/** The count on its line, with the usual pass at 18. What is not yet settled is drawn paler. */
const scale = (low: number, high: number, w: Words) => `<svg class="scale" viewBox="0 0 360 34" role="img" aria-label="${low === high ? low : `${low}–${high}`} / 36"><rect class="maybe" y="0" width="${high * 10}" height="14"/><rect class="got" y="0" width="${low * 10}" height="14"/><rect class="all" x="1" y="1" width="358" height="12"/><path class="line" d="M180 -4V18"/><text x="180" y="33">${num(18, w)}</text></svg>`;
/** "25 / 36" reads from the left in every script, Urdu too. */
const ratio = (a: string, b: string) => `<bdi dir="ltr" class="nb">${a} / ${b}</bdi>`;
const bar = (got: number, max: number) => `<svg class="bar" viewBox="0 0 80 10" aria-hidden="true"><rect class="rest" width="80" height="10"/><rect class="got" width="${(got / max) * 80}" height="10"/></svg>`;

export function start() {
  const w = JSON.parse(document.getElementById("words")!.textContent!) as Words, t = w.match!, en = w.lang === "en", ten = !!t.ten && !en, out = document.getElementById("result")!;
  const a = wire("a"), b = wire("b"), la = recall("a"), lb = recall("b");
  if (la) a.fill(la);
  if (lb) b.fill(lb);
  let turn = 0; // only the latest pair asked for may be shown

  const star = (m: StarPlace, quarter = true) => (en ? `Moon in ${SIGNS[m.sign].en}, ${NAKSHATRAS[m.nak].en}${quarter ? ` quarter ${m.pada}` : ""}` : `${esc(w.rashis[m.sign])}, ${esc(w.nakshatras[m.nak])}${quarter ? ` ${num(m.pada, w)}` : ""}`);
  const couple = (x: string, y: string) => `<p class="couple"><span><b>${esc(t.pair[0])}</b> ${x}</span><span><b>${esc(t.pair[1])}</b> ${y}</span></p>`;
  /** The two groups a test compares, in the reader's words. Varna is left unnamed outside English, where there is room to say it is a temperament and not a caste. */
  const groups = (k: Koota) => { const [x, y] = k.of as [number, number], pick = (l: string[]) => `${l[x]} – ${l[y]}`; return esc(k.id === "gana" ? pick(t.ganas) : k.id === "nadi" ? pick(t.nadis) : k.id === "yoni" ? pick(t.yonis) : k.id === "maitri" ? `${w.grahas[k.of[0] as "Su"]} – ${w.grahas[k.of[1] as "Su"]}` : k.id === "bhakoot" ? `${num(x, w)} – ${num(y, w)}` : ""); };
  const eight = (l: Koota[]) => `<div class="tests">${l.map((k, i) => `<div><h3>${en ? k.name : esc(t.kootas[i])}</h3><p class="pts">${en ? `${k.got} of ${k.max}` : ratio(num(k.got, w), num(k.max, w))}${bar(k.got, k.max)}</p><p class="of">${en ? `For ${k.about}: ${full(k.why)}.${k.relief ? ` <strong class="text-good">${k.relief}</strong>` : ""}` : groups(k)}</p></div>`).join("")}</div>`;
  const pair = (x: Agreement, l: string[]) => (x.of ? `${l[x.of[0]]} – ${l[x.of[1]]}` : "");
  const WHY: Record<Agreement["id"], (x: Agreement) => string> = {
    dina: (x) => `For health: his star is number ${x.count} from hers.`, gana: (x) => `For temperament: ${pair(x, t.ganas)}.`, mahendra: (x) => `For children: number ${x.count}; it agrees at 4, 7, 10 and so on.`, dirgha: (x) => `For her lasting good: number ${x.count}; past 13 agrees, past 7 is allowed.`, yoni: (x) => `For physical ease: ${pair(x, t.yonis)}.`,
    rasi: (x) => `For the family: his sign is number ${x.count} from hers.`, lords: () => "For children: whether the lords of the two signs are friends.", vasya: () => "For attraction: whether one sign draws the other.", rajju: (x) => `For the length of the marriage: ${pair(x, t.rajjus!)}. ${x.answer === "no" ? "Both on one cord, which families take most seriously." : x.answer === "some" ? "One cord, but one star climbs and the other comes down, which many allow." : "Different cords."}`, vedha: (x) => (x.answer === "no" ? "For freedom from harm: these two stars pierce each other." : "For freedom from harm: the two stars do not pierce each other."),
  };
  const poru = (x: Agreement) => `<li><h3>${esc(t.ten![IDS.indexOf(x.id)])}</h3><p class="pts"><span class="mark ${MARK[x.answer]}"></span>${esc(t.answers![{ yes: 0, some: 1, no: 2 }[x.answer]])}</p><p class="of">${en ? WHY[x.id](x) : esc(x.id === "gana" ? pair(x, t.ganas) : x.id === "yoni" ? pair(x, t.yonis) : x.id === "rajju" ? pair(x, t.rajjus!) : "")}</p></li>`;
  const IDS: Agreement["id"][] = ["dina", "gana", "mahendra", "dirgha", "yoni", "rasi", "lords", "vasya", "rajju", "vedha"];
  const tally = (l: Agreement[]) => `<p class="tally" data-testid="ten">${(["yes", "some", "no"] as const).map((k, i) => `<span><span class="mark ${MARK[k]}"></span><b>${num(l.filter((x) => x.answer === k).length, w)}</b> ${esc(en ? ["agree", "allowed", "do not"][i] : t.answers![i])}</span>`).join("")}</p>`;
  const tenList = (l: Agreement[]) => `<ol class="tests">${l.map(poru).join("")}</ol>`;
  const southern = (x: StarPlace, y: StarPlace) => { const l = poruthams(x, y); return `<section class="part"><h2>The ten poruthams</h2><p class="lead">How Tamil and Malayalam families match: ten answers, not a sum. Rajju and Vedha weigh most.</p><div class="mt-4">${tally(l)}</div>${tenList(l)}</section>`; };

  const MARS = { none: 0, cancelled: 1, mild: 2, full: 2 } as const;
  const mars = (d: Dosha) => (d.open && d.strength === "none" ? `<span class="mark"></span>?` : `<span class="mark ${["poor", "half", "full"][MARS[d.strength]]}"></span>${esc(w.has![MARS[d.strength]])}`);
  const MARS_EN = { none: "Absent", cancelled: "Cancelled", mild: "Mild", full: "Present" }, marsEn = (d: Dosha) => (d.open ? (d.strength === "none" ? "Not known" : `${MARS_EN[d.strength]} from the Moon or Venus`) : MARS_EN[d.strength]);
  const BAND = { "below the usual line": "Below the usual line of 18.", passes: "It passes: 18 is the usual line.", good: "A good match by the count.", "very good": "A very good match by the count." };

  /** With no birth time the Moon may have changed star that day, so every star it held is tried. */
  const every = async (x: Birth, one: Cast): Promise<Chart[]> => (one.moon ? Promise.all(one.moon.stays.map(async (_, i) => (await cast({ ...x, part: i })).chart)) : [one.chart]);
  async function births(x: Birth, y: Birth, move: boolean) {
    const mine = ++turn;
    out.innerHTML = `<p class="text-xl" role="status">${en ? "Working out the match…" : "…"}</p>`;
    try {
      const [p, q] = await Promise.all([cast(x), cast(y)]), [ps, qs] = await Promise.all([every(x, p), every(y, q)]); if (mine !== turn) return;
      const m = match(p.chart, q.chart), all = ps.flatMap((u) => qs.map((v) => match(u, v).total)), low = Math.min(...all), high = Math.max(...all), split = low < 18 && high >= 18, eased = m.kootas.filter((k) => k.relief);
      if (en) {
        /** One line for each star the Moon held that day, when just one time is missing. */
        const list = (t: Birth, moon: NonNullable<Cast["moon"]>, score: (i: number) => number) => `<ul class="mt-3 grid gap-1">${moon.stays.map((s, i) => `<li>Born ${i === 0 ? `before ${clockAt(s.end, t)}` : `after ${clockAt(s.start, t)}`}${i > 0 && i < moon.stays.length - 1 ? ` and before ${clockAt(s.end, t)}` : ""}: <strong>${score(i)}</strong></li>`).join("")}</ul>`;
        const each = !split ? "" : x.unknown && !y.unknown && p.moon ? list(x, p.moon, (i) => match(ps[i], q.chart).total) : y.unknown && !x.unknown && q.moon ? list(y, q.moon, (i) => match(p.chart, qs[i]).total) : "";
        const unsure = split ? "" : x.unknown || y.unknown ? (low === high ? "A birth time is missing, but the count is the same at any hour of that day." : `A birth time is missing. Depending on the hour, the count runs from ${low} to ${high}. The one shown takes the star the Moon held longest that day.`) : "";
        out.innerHTML = `
          <div class="slab p-6 sm:p-8"><h2 class="score${split ? " range" : ""}" data-testid="total">${split ? `${low} to ${high}` : m.total}<small> of 36</small></h2>${scale(split ? low : m.total, split ? high : m.total, w)}
            ${split ? `<p class="mt-4 text-xl">It depends on the missing birth hour. 18 is the usual line, so find the hour before you weigh this.</p>${each}` : `<p class="mt-4 text-xl">${BAND[m.band]} ${m.flags.length ? m.flags.join(" ") : m.mangal.settled ? "No serious objection stands." : ""}</p>`}
            ${couple(star(p.chart.p.Mo, !x.unknown), star(q.chart.p.Mo, !y.unknown))}${unsure ? `<p class="mt-3 font-semibold">${unsure}</p>` : ""}</div>
          ${split ? `<p class="mt-8 font-semibold">The eight tests, for the star the Moon held longest that day: ${m.total} of 36</p>` : ""}${eight(m.kootas)}
          <h2 class="mt-10">Mars in both charts</h2><p class="mt-1 text-soft">Mangal dosha: Mars in houses held to strain a marriage. Like is matched with like.</p>
          <p class="mt-2">Groom: <strong>${marsEn(m.mangal.a)}</strong>. Bride: <strong>${marsEn(m.mangal.b)}</strong>. ${!m.mangal.settled ? "Mars counts most from the ascendant, and that needs a birth time. Do not settle this question without one." : m.mangal.balanced ? "It weighs the same in both, which tradition accepts." : m.flags.some((f) => /Mars/.test(f)) ? "An astrologer would look at how strong it is before objecting." : "The difference is small and is not usually held against a match."}</p>
          ${southern(p.chart.p.Mo, q.chart.p.Mo)}
          <p class="mt-6 text-soft">The count looks only at the two Moons${eased.length ? ` and does not add points back for the ${eased.length === 1 ? "exception" : "exceptions"} above` : ""}. Elders and astrologers also weigh the seventh houses, the periods ahead, and the two people.</p>${x.unknown || y.unknown ? "" : `<p class="mt-5 flex flex-wrap gap-3"><a class="btn-quiet" href="/report#two">Both charts read together, as a PDF</a> <a class="btn-quiet" href="/sheet#two">Both on one page</a></p>`}`;
      } else {
        // Where an hour is missing, each star the Moon held that day is shown with its own answer.
        const say = (u: Chart, v: Chart) => { const l = poruthams(u.p.Mo, v.p.Mo); return ten ? ratio(num(l.filter((x) => x.answer === "yes").length, w), num(10, w)) : ratio(num(match(u, v).total, w), num(36, w)); };
        const stays = (b: Birth, moon: NonNullable<Cast["moon"]>, charts: Chart[], score: (c: Chart) => string) => { const h = { zone: b.zone, lon: b.lon }; return moon.stays.length < 2 ? "" : `<ul class="mt-3 grid gap-1">${moon.stays.map((s, i) => `<li>${esc(w.nakshatras[charts[i].p.Mo.nak])}, ${clock(s.start, h, w)} – ${clock(s.end, h, w)}: <strong>${score(charts[i])}</strong></li>`).join("")}</ul>`; };
        const many = `${x.unknown && p.moon ? stays(x, p.moon, ps, (c) => say(c, q.chart)) : ""}${y.unknown && q.moon ? stays(y, q.moon, qs, (c) => say(p.chart, c)) : ""}`;
        out.innerHTML = top(p.chart.p.Mo, q.chart.p.Mo, low, high, m.total, !x.unknown, !y.unknown, many) + (ten ? tenList(poruthams(p.chart.p.Mo, q.chart.p.Mo)) : eight(m.kootas))
          + (w.has ? `<section class="part"><h2>${esc(w.w.mangalDosha ?? w.grahas.Ma)}</h2><ul class="tests">${[m.mangal.a, m.mangal.b].map((d, i) => `<li><h3>${esc(t.pair[i])}</h3><p class="pts">${mars(d)}</p></li>`).join("")}</ul></section>` : "");
      }
      try { sessionStorage.setItem(KEY, toHash(x) + "|" + toHash(y)); } catch {}
      if (move) to();
    } catch (e) { if (mine !== turn) return; out.innerHTML = `<p class="error" role="alert" lang="en">${e instanceof Error ? esc(e.message) : "The match could not be worked out. Try again."}</p>`; }
  }
  /** The answer in a language other than English: figures, marks and names. */
  function top(x: StarPlace, y: StarPlace, low: number, high: number, total: number, qx: boolean, qy: boolean, many = "") {
    return `<div class="slab p-6 sm:p-8">${ten ? tally(poruthams(x, y)) : `<h2 class="score${low === high ? "" : " range"}" data-testid="total"><bdi dir="ltr" class="nb">${low === high ? num(total, w) : `${num(low, w)} – ${num(high, w)}`}<small> / ${num(36, w)}</small></bdi></h2>${scale(low, high, w)}`}${couple(star(x, qx), star(y, qy))}${many}</div>`;
  }
  const to = () => { out.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); out.focus({ preventScroll: true }); };
  document.getElementById("pair")!.addEventListener("submit", async (e) => {
    e.preventDefault();
    const x = await a.read(); if (!x) return;
    const y = await b.read(); if (!y) return;
    save("a", x); save("b", y);
    await births(x, y, true);
  });

  // By the two stars alone, for those who know the star and not the birth. It answers as soon as both are chosen.
  const sel = (id: string) => document.getElementById(id) as HTMLSelectElement, four = ["sa", "qa", "sb", "qb"].map(sel);
  function stars() {
    const [sa, qa, sb, qb] = four.map((s) => s.value);
    turn++;
    if (sa === "" || sb === "") { out.innerHTML = ""; return; }
    const x = starPlace(+sa, +qa), y = starPlace(+sb, +qb), m = matchStars(x, y);
    out.innerHTML = en ? `<div class="slab p-6 sm:p-8"><h2 class="score" data-testid="total">${m.total}<small> of 36</small></h2>${scale(m.total, m.total, w)}<p class="mt-4 text-xl">${BAND[m.band]} ${m.flags.join(" ")}</p>${couple(star(x), star(y))}</div>${eight(m.kootas)}${southern(x, y)}<p class="mt-6 text-soft">By the stars alone. Mars, and the seventh house, need both births.</p>`
      : top(x, y, m.total, m.total, m.total, true, true) + (ten ? tenList(poruthams(x, y)) : eight(m.kootas));
  }
  for (const s of four) s.addEventListener("change", stars);
  const modes = [...document.querySelectorAll<HTMLButtonElement>("[data-mode]")];
  for (const m of modes) m.addEventListener("click", () => {
    for (const x of modes) x.setAttribute("aria-pressed", String(x === m));
    const by = m.dataset.mode === "star";
    document.getElementById("pair")!.hidden = by; document.getElementById("stars")!.hidden = !by; out.innerHTML = "";
    if (by) stars();
  });
  // Coming back to this page in the same visit shows the match that was here.
  try { if (la && lb && sessionStorage.getItem(KEY) === toHash(la) + "|" + toHash(lb)) void births(la, lb, false); } catch {}
}
