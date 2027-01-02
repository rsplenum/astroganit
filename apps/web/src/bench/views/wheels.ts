import { GRAHAS, jdFromMs, msFromJd, type Graha } from "@astroganit/engine";
import { star28 } from "@astroganit/engine/deep/transit.ts";
import * as W from "@astroganit/engine/deep/wheels.ts";
import { carry } from "../../../../../packages/words/sanskrit.ts";
import { FIGURES, figures, fullMoonNear } from "@astroganit/engine/deep/starman.ts";
import { drawMan } from "../../../../../packages/report/src/man-draw.ts";
import { esc, table, th, type Ctx, type View } from "../view.ts";
import * as D from "../../../../../packages/report/src/wheel-draw.ts";

const KIND: Record<W.CellKind, string> = { star: "birth star", sign: "birth sign", letter: "first letter", vowel: "first vowel", tithi: "birth tithi" };
const hard = (p: W.Part) => (p.grave ? "the book's hardest place" : p.text);
export const VIEW: View = {
  id: "wheels", name: "The old wheels", about: "", group: "Other schools", size: "l", moves: true,
  options: [{ id: "as", name: "Wheel", of: [["sbc", "Sarvatobhadra"], ["fort", "The fort"], ["sun", "Surya Kalanala"], ["moon", "Chandra Kalanala"], ["seven", "Seven lines"], ["five", "Five lines, for weddings"], ["clash", "The clash, nine triangles"], ["rain", "Seven channels"], ["saturn", "Saturn's figure"], ["men", "Nine men of stars"], ["land", "The tortoise"]] },
    { id: "sky", name: "Planets", of: [["now", "At the needle"], ["birth", "At birth"]] }],
  async draw(x, o) {
    await x.sky(x.now); const at = o.sky === "birth" ? x.c : x.cast(x.now), sky = Object.fromEntries(GRAHAS.map((g) => [g, { lon: at.p[g].lon, speed: at.p[g].speed }])) as W.Movers;
    const birth = star28(x.c.p.Mo.lon), nak = (i: number) => (i === 27 ? (x.L.lang === "en" ? "Abhijit" : (carry("अभिजित्", x.L.lang) ?? "Abhijit")) : x.L.nak[i]), s: D.Said = { nak, rashi: x.L.rashi, short: x.L.short, birth }, name = (g: Graha) => esc(x.L.graha[g]), harsh = W.harshNow(sky);
    const when = `<p class="soft cap">${o.sky === "birth" ? "The sky at birth." : `The sky on ${x.date(x.now)}, ${x.time(x.now)}.`} Birth star: ${esc(nak(birth))}. From Narapati Jayacharya, 1175.</p>`, w = o.as ?? "sbc", two = (draw: string, say: string) => `<div class="wheelrow"><div>${draw}</div><div>${say}${when}</div></div>`;
    if (w === "sbc") {
      const tithi = Math.floor((((x.c.p.Mo.lon - x.c.p.Su.lon) % 360) + 360) % 360 / 12), r = W.sarvatobhadra({ star: birth, sign: x.c.p.Mo.sign, tithi }, sky, {});
      return two(D.drawSbc(sky, r.strikes, (c) => (c.kind === "star" && c.i === birth) || (c.kind === "sign" && c.i === x.c.p.Mo.sign) || (c.kind === "tithi" && c.i === (tithi % 15) % 5), s), `<p>${esc(r.text)}</p>`
        + (r.strikes.length ? table(["Planet", "Moves", "Strikes", "The book says"], r.strikes.map((k) => ({ cells: [`${name(k.graha)} <small>${k.harsh ? "harsh" : "kind"}</small>`, k.speed, KIND[k.kind], k.harsh ? `${W.STRIKER[k.graha]}; ${W.STRUCK[k.kind]}` : `${W.STRIKER[k.graha]}; ${W.STRUCK_KIND[k.kind]}`] }))) : ""));
    }
    if (w === "fort") { const f = W.fort(x.c, sky); return two(D.drawFort(f, sky, s), `<p><b>${{ safe: "Safe", holds: "Holds", mixed: "Undecided", pressed: "Pressed", breached: "Open" }[f.verdict]}.</b> ${f.text}</p>` + table(["Planet", "Stands", "Going"], f.planets.map((p) => ({ cells: [`${name(p.graha)} <small>${p.harsh ? "harsh" : "kind"}</small>`, { outside: "outside", wall: "on the wall", inside: "inside", pillar: "at a pillar" }[p.zone], { in: "in", out: "out", still: "" }[p.going]] })))); }
    if (w === "sun" || w === "moon") { const f = W.fires(x.c, sky), p = w === "sun" ? f.sun : f.moon; return two(w === "sun" ? D.drawSunFire(sky, s) : D.drawMoonFire(sky, s), `<p>The birth star is the ${th(p.n)} from the ${w === "sun" ? "Sun" : "Moon"}'s: <b>${p.part.name}</b>, ${hard(p.part)}.${w === "moon" ? ` By the fierce wheel, which gives three stars to each planet, it falls to ${name(f.fierce.graha)}: ${hard(f.fierce.part)}.` : ""}</p>`); }
    if (w === "seven" || w === "five") { const n = w === "seven" ? 7 : 5, h = W.lineHits(birth, sky, n), far = W.across(birth, n); return two(D.drawLines(n, sky, s), `<p>${esc(nak(birth))} and ${esc(nak(far))} share a line. ${h.struckBy.length ? h.struckBy.map((k) => `${name(k.graha)} strikes ${k.whole ? "the whole star" : `its ${th(k.pada)} quarter`}`).join("; ") + "." : "Nothing strikes it."}${h.shadow.length ? ` ${h.shadow.map((k) => `${name(k.graha)} ${{ held: "stands in it", next: "comes to it next", left: "has just left it" }[k.why]}`).join("; ")}.` : ""}</p>`); }
    if (w === "clash") {
      const q = W.clash(x.c.p.Mo.nak, sky), list = (l: typeof q.struckBy) => l.map((k) => `${name(k.graha)} from ${esc(nak(k.star))}`).join(", "), bad = q.struckBy.filter((k) => k.harsh), kind = q.struckBy.filter((k) => !k.harsh);
      return two(D.drawClash(sky, s, x.c.p.Mo.nak), `<p>${esc(nak(x.c.p.Mo.nak))} is joined to <b>${q.joined.map((k) => esc(nak(k))).join("</b> and <b>")}</b>.</p><div class="verdict ${q.verdict === "peace" ? "yes" : ""}"><p><b>${q.verdict === "peace" ? "No quarrel" : "A quarrel"}</b></p><p>${bad.length ? `Struck by ${list(bad)}. ` : "No harsh planet strikes the birth star. "}${kind.length ? `${list(kind)} ${kind.length > 1 ? "are" : "is"} kind, and turns the mind from fighting.` : ""}</p></div>${q.day.map((t) => `<p>${t}</p>`).join("")}<p class="soft">Kings read it for war: when two rulers' stars are joined and a harsh planet strikes both, they fight.</p>`);
    }
    if (w === "men") {
      const full = msFromJd(fullMoonNear(x.eph, jdFromMs(x.c.ms))), f = figures(x.c, x.cast(full).p.Mo.nak), star = (i: number) => esc(x.L.nak[i % 27]);
      return `<p>For each planet a man is drawn and the 27 stars are laid on him in order, from the star that planet holds. The limb that catches the birth star, ${star(x.c.p.Mo.nak)}, is lit, and the star is gold.</p><div class="menbox"><div class="men">${f.map((q) => `<figure>${drawMan(q, `${name(q.graha)}: the ${q.laid.limb}`)}<figcaption><b>${name(q.graha)}</b><span class="${q.laid.tone}">${q.laid.limb}</span>${q.laid.grave ? "the book's hardest place" : q.laid.says}</figcaption></figure>`).join("")}</div></div>`
        + `<details><summary>Every star on every figure</summary>${f.map((q) => { let n = q.from; return `<h3>${name(q.graha)}</h3>` + table(["Limb", "Stars", "The book says"], FIGURES[q.graha].map((l, i) => { const mine = Array.from({ length: l.stars }, () => n++ % 27); return { mark: i === q.at, cells: [l.limb, mine.map((k) => (k === x.c.p.Mo.nak ? `<b>${star(k)}</b>` : star(k))).join(", "), l.grave ? "a hard place" : l.says] }; })); }).join("")}</details>`
        + `<p class="soft cap">Manasagari, chapter 4. The Moon's man begins from the star of the full moon nearest the birth, ${x.date(full)}. He faces you, so his right hand is on your left. Jatakabharana draws the Sun's man too, star for star, and calls it the Dimbha wheel. The birth's own sky is used, wherever the needle stands.</p>`;
    }
    if (w === "rain") { const r = W.rain(sky); return two(D.drawChannels(sky, s), `<p>The book's weather: <b>${{ heavy: "heavy rain", rain: "rain", clouds: "clouds", dry: "dry" }[r.rain]}</b>, by the Moon's channel${r.moonWith.length ? ` and ${r.moonWith.map(name).join(", ")} with it` : ""}.</p><p class="soft cap">An old farmer's rule, shown as the book has it. It is not a forecast.</p>`); }
    if (w === "land") { const t = W.landsTroubled(sky); return two(D.drawTortoise(sky, s, new Map(t.map((k) => [k.part, k.by]))), `<p>${t.map((k) => `${k.part}: ${k.by.map(name).join(", ")}`).join("; ")}.</p><p class="soft cap">Three stars to each part of the land, from Krittika. Brihat Samhita 14.</p>`); }
    const p = W.saturnFigure(x.c, sky.Sa.lon);
    return table(["Limb", "Stars", "The book says"], LIMB(x, sky.Sa.lon).map((l) => ({ mark: l.here, cells: [l.name, l.stars.map((i) => (i === x.c.p.Mo.nak ? `<b>${esc(x.L.nak[i])}</b>` : esc(x.L.nak[i]))).join(", "), l.text] }))) + `<p>The birth star is the ${th(p.n)} from Saturn's and falls on the <b>${p.part.name}</b>: ${hard(p.part)}.${p.turns === "quiets" ? " This quiets Saturn's hard house." : p.turns === "spoils" ? " This spoils Saturn's good house." : ""}</p>` + when;
  },
};
const LIMB = (x: Ctx, sat: number) => { const from = Math.floor(sat / (360 / 27)), out: { name: string; text: string; stars: number[]; here: boolean }[] = []; for (let n = 0; n < 27; n++) { const star = (from + n) % 27, p = W.saturnFigure({ ...x.c, p: { ...x.c.p, Mo: { ...x.c.p.Mo, nak: star } } }, sat), last = out.at(-1); if (last?.name === p.part.name) last.stars.push(star); else out.push({ name: p.part.name, text: hard(p.part), stars: [star], here: false }); if (star === x.c.p.Mo.nak) out.at(-1)!.here = true; } return out; };
