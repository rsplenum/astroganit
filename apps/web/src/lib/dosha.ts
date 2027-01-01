/** The dosha check: what is in this chart, what cancels it, and how many people share it. */
import { doshas, saturnPhases, type Dosha } from "@astroganit/engine";
import rarity from "../../../../packages/engine/src/rarity.json";
import { day, local as civil, num } from "../i18n/format.ts";
import type { Words } from "../i18n/words.ts";
import { cast, clock, eph, recall, save, when, wire, type Birth } from "./birth.ts";
import { esc } from "./today.ts";

const NAME: Record<string, string> = { mangal: "mangalDosha", kaalsarp: "kaalSarp" }, CLOSED = { none: "poor", cancelled: "half", mild: "good", full: "good" } as const;
const SAYS = { none: "Not in your chart", cancelled: "There, but cancelled", mild: "There, mildly", full: "There" };
export function start() {
  const w = JSON.parse(document.getElementById("words")!.textContent!) as Words, en = w.lang === "en", input = wire("me"), out = document.getElementById("found")!, last = recall("me");
  const people = (x: number) => `<svg class="share" viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true"><rect width="${Math.round(x * 100)}" height="4"/></svg><span class="tabular-nums" dir="ltr">${en ? `${Math.round(x * 100)} in 100 people` : `${num(Math.round(x * 100), w)} / ${num(100, w)}`}</span>`;
  const one = (d: Dosha) => {
    const key = NAME[d.id], name = en ? d.name : key ? w.w[key] : null;
    if (!name) return "";
    const list = (l: string[], cls: string) => l.map((x) => `<li class="${cls}">${esc(x)}.</li>`).join("");
    return `<li class="dosha"><h3><span class="mark ${CLOSED[d.strength]}"></span>${esc(name)}</h3>${en ? `<p class="font-semibold">${d.open && d.strength === "none" ? "Not settled without a birth time" : SAYS[d.strength]}</p>` : w.has ? `<p class="font-semibold">${d.open && d.strength === "none" ? "?" : esc(w.has[{ none: 0, cancelled: 1, mild: 2, full: 2 }[d.strength]])}</p>` : ""}<p class="rate">${people(rarity.dosha[d.id as "mangal"].raised)}</p>${en ? `<ul class="why pb-0!">${list(d.because, "down")}${list(d.relief, "up")}</ul><p class="text-soft">${esc(d.open ? d.open + " " : "")}${esc(d.note)}</p>` : ""}</li>`;
  };
  async function show(b: Birth) {
    const { chart: c, moon } = await cast(b); await eph.coverSlow();
    const now = Date.now(), born = c.ms, here = { zone: b.zone, lon: b.lon };
    const phases = saturnPhases(eph, c.signs.Mo, born, born + 90 * 365.25 * 864e5).filter((x) => x.kind === "sade-sati");
    // The three parts run on from each other, with short returns between: join what is less than two years apart into one passage.
    const runs = phases.reduce<{ start: number; end: number }[]>((l, x) => { const p = l[l.length - 1]; if (p && x.start - p.end < 2 * 365 * 864e5) p.end = x.end; else l.push({ start: x.start, end: x.end }); return l; }, []);
    const at = (ms: number) => { const x = civil(ms, here.zone, here.lon); return `${esc(w.monthsShort[x.month - 1])} ${num(x.year, w)}`; }, on = runs.find((r) => now >= r.start && now < r.end), name = en ? "Sade sati" : w.w.sadeSati;
    const sade = name ? `<li class="dosha"><h3><span class="mark ${on ? "good" : "poor"}"></span>${esc(name)}</h3>${en ? `<p class="font-semibold">${on ? `You are in it until ${at(on.end)}` : "Not now"}</p>` : w.has ? `<p class="font-semibold">${esc(on ? `${w.has[2]}, ${at(on.start)} – ${at(on.end)}` : w.has[0])}</p>` : ""}<p class="rate">${people(0.25)}</p><ul class="passes">${runs.map((r) => `<li${r === on ? ' class="on"' : ""}>${at(r.start)} – ${at(r.end)}</li>`).join("")}</ul>${en ? `<p class="text-soft">Saturn's seven and a half years around your Moon sign. Everyone passes through it two or three times in a life, and a quarter of all people are in it today. It is read as a time of work and patience.${moon && moon.stays.some((x) => x.sign !== moon.stays[0].sign) ? " The Moon changed sign on your day of birth, so the dates need a birth time." : ""}</p>` : ""}</li>` : "";
    out.innerHTML = `<h2>${en ? `Born ${esc(when(b))}, ${esc(clock(b))}` : esc(day(b, w))}</h2><ul class="doshas">${doshas(c).slice(0, 1).map(one).join("")}${sade}${doshas(c).slice(1).map(one).join("")}</ul>${en ? `<p class="mt-8"><a class="btn" href="/kundli">See my whole chart</a></p>` : ""}`;
    out.hidden = false; out.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  if (last) input.fill(last);
  document.querySelector("[data-birth=me]")!.addEventListener("submit", async (e) => {
    e.preventDefault(); const b = await input.read(); if (!b) return;
    save("me", b); try { await show(b); } catch (x) { document.getElementById("me-error")!.textContent = (x as Error).message; }
  });
}
