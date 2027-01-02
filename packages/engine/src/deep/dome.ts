/**
 * The sky over a place at a moment, as someone standing there would have seen it: how high each planet and star stood, and in which direction.
 * Two halves, as the old books divide them: the seen half above the horizon, and the unseen half below it.
 * Altitude is in degrees above the level horizon, lifted by the air as the eye sees it; azimuth runs from north through east.
 */
import type { Ephemeris } from "../ephemeris.ts";
import { angles, type Angles } from "../sky.ts";
import { ttFromUt } from "../time.ts";
import { GRAHAS, type Graha } from "../zodiac.ts";
import { altAz, crossing, refracted, toEquator, topocentric } from "./sky-deep.ts";
import { STARS, starPlace, type Star } from "./stars.ts";

const BODY = { Su: "sun", Mo: "moon", Ma: "mars", Me: "mercury", Ju: "jupiter", Ve: "venus", Sa: "saturn" } as const;
export interface Aloft { alt: number; az: number }
export interface DomePlanet extends Aloft { graha: Graha; /** The last rising and the next setting, UT Julian days; null where there was none. Nodes have none. */ rose: number | null; sets: number | null }
export interface DomeStar extends Aloft { star: Star }
/** How dark it was, from the height of the Sun. */
export type Light = "day" | "dawn" | "dusk" | "night";
export interface Dome { planets: DomePlanet[]; stars: DomeStar[]; /** The Sun's road every 2 degrees, by sidereal longitude. */ road: (Aloft & { lon: number })[]; sun: number; light: Light; asc: Aloft }

export function dome(eph: Ephemeris, jdUT: number, lat: number, lon: number, ayan: number, nodes: { Ra: number; Ke: number }): Dome {
  const a: Angles = angles(jdUT, lat, lon), tt = ttFromUt(jdUT), spot = { lat, lon };
  const at = (tropical: number, latitude = 0): Aloft => { const e = toEquator(tropical, latitude, a.eps), h = altAz(a.ramc - e.ra, e.dec, lat); return { alt: refracted(h.alt), az: h.az }; };
  const planets = GRAHAS.map((graha): DomePlanet => {
    if (graha === "Ra" || graha === "Ke") return { graha, ...at(nodes[graha] + ayan), rose: null, sets: null };
    const b = BODY[graha], p = eph.at(b, tt), h = graha === "Mo" ? (({ seenAlt, az }) => ({ alt: seenAlt, az }))(topocentric(eph, "moon", jdUT, spot)) : at(p.lon + a.dpsi, p.lat);
    const edge = graha === "Su" ? -0.8333 : -0.5667; let rose: number | null = null; for (let t = jdUT - 1.1; ; ) { const r = crossing(eph, b, t, spot, "rise", edge); if (r === null || r > jdUT) break; rose = r; t = r + 0.3; }
    return { graha, ...h, rose, sets: crossing(eph, b, jdUT, spot, "set", edge) };
  });
  const sun = planets[0].alt, east = a.ramc - toEquator(eph.at("sun", tt).lon, 0, a.eps).ra, before = ((east % 360) + 360) % 360 > 180;
  return {
    planets, sun, light: sun > -0.3 ? "day" : sun > -18 ? (before ? "dawn" : "dusk") : "night", asc: at(a.asc),
    stars: STARS.map((star) => { const p = starPlace(star, tt), h = altAz(a.ramc - p.ra, p.dec, lat); return { star, alt: refracted(h.alt), az: h.az }; }),
    road: Array.from({ length: 180 }, (_, i) => ({ lon: i * 2, ...at(i * 2 + ayan) })),
  };
}
const WIND = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
export const wind = (az: number) => WIND[Math.round(az / 45) % 8];
