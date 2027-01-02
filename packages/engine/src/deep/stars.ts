/**
 * Stars: the junction star (yogatara) of each of the 27 nakshatras and Abhijit, and seventy others the books or the eye single out.
 *
 * Places, proper motions and brightness (Hp) are the Hipparcos satellite's: F. van Leeuwen, "Hipparcos, the New Reduction" (2007),
 * catalogue I/311, moved from its epoch of 1991.25 to 2000.0. Radial speeds where the star is near enough for them to matter.
 * Which star is meant: the Calendar Reform Committee's list (1955), which follows Burgess and Colebrooke but for the stars noted.
 * `book` is the Surya Siddhanta's own place (8.2-9 and 8.10-21), by the star's hour circle: longitude (dhruvaka) and latitude (vikshepa).
 * `sight`: degrees of time from the Sun at which the star is lost or found again (Surya Siddhanta 9.12-15).
 */
import { RAD, cosd, diff, norm360, sep, sind, tand } from "../angle.ts";
import type { Body, Ephemeris } from "../ephemeris.ts";
import { meanObliquity, nutation, precession, sidereal } from "../sky.ts";
import { ttFromUt } from "../time.ts";
import { frameOf, longPrecession, onDate, starVector } from "./long-ephemeris.ts";
import { crossing, deepAyanamsa, toEquator, type CustomAyanamsa, type Spot } from "./sky-deep.ts";

export interface Star {
  id: string; name: string; western: string; hip: number; mag: number;
  /** RA, Dec (degrees, J2000), proper motion (mas a year, RA with cos dec), parallax (mas), radial speed (km/s) */ j2000: number[];
  /** The nakshatra whose junction star this is, 0 Ashwini to 26 Revati, 27 Abhijit. */ nak: number | null;
  book: number[] | null; sight: number; note: string | null;
}
export const STARS: Star[] = [
  { id: "ashvini", name: "Ashvini", western: "Beta Arietis (Sheratan)", hip: 8903, mag: 2.7, j2000: [28.660046, 20.808031, 98.74, -110.41, 55.6], nak: 0, book: [8, 10], sight: 14, note: null },
  { id: "bharani", name: "Bharani", western: "41 Arietis", hip: 13209, mag: 3.58, j2000: [42.495972, 27.260507, 66.81, -116.52, 19.69], nak: 1, book: [20, 12], sight: 21, note: null },
  { id: "krittika", name: "Krittika", western: "Eta Tauri (Alcyone)", hip: 17702, mag: 2.85, j2000: [56.871152, 24.105136, 19.34, -43.67, 8.09], nak: 2, book: [37.5, 5], sight: 15, note: null },
  { id: "rohini", name: "Rohini", western: "Alpha Tauri (Aldebaran)", hip: 21421, mag: 1.0, j2000: [68.980163, 16.509302, 63.45, -188.94, 48.94, 54.3], nak: 3, book: [49.5, -5], sight: 14, note: null },
  { id: "mrigashira", name: "Mrigashira", western: "Lambda Orionis (Meissa)", hip: 26207, mag: 3.33, j2000: [83.78449, 9.934156, -0.34, -2.94, 2.97], nak: 4, book: [63, -10], sight: 21, note: null },
  { id: "ardra", name: "Ardra", western: "Alpha Orionis (Betelgeuse)", hip: 27989, mag: 0.5, j2000: [88.792939, 7.407064, 27.54, 11.3, 6.55, 21.9], nak: 5, book: [67.33333, -9], sight: 15, note: null },
  { id: "punarvasu", name: "Punarvasu", western: "Beta Geminorum (Pollux)", hip: 37826, mag: 1.29, j2000: [116.328958, 28.026199, -626.55, -45.8, 96.54, 3.3], nak: 6, book: [93, 6], sight: 13, note: null },
  { id: "pushya", name: "Pushya", western: "Delta Cancri", hip: 42911, mag: 4.1, j2000: [131.171247, 18.154306, -17.67, -229.26, 24.98, 17.1], nak: 7, book: [106, 0], sight: 21, note: null },
  { id: "ashlesha", name: "Ashlesha", western: "Epsilon Hydrae", hip: 43109, mag: 3.5, j2000: [131.693801, 6.418802, -228.11, -43.82, 25.23], nak: 8, book: [109, -7], sight: 15, note: null },
  { id: "magha", name: "Magha", western: "Alpha Leonis (Regulus)", hip: 49669, mag: 1.32, j2000: [152.092962, 11.967209, -248.73, 5.59, 41.13, 5.9], nak: 9, book: [129, 0], sight: 14, note: null },
  { id: "purvaPhalguni", name: "Purva Phalguni", western: "Delta Leonis (Zosma)", hip: 54872, mag: 2.59, j2000: [168.527089, 20.523718, 143.42, -129.88, 55.82], nak: 10, book: [144, 12], sight: 14, note: null },
  { id: "uttaraPhalguni", name: "Uttara Phalguni", western: "Beta Leonis (Denebola)", hip: 57632, mag: 2.16, j2000: [177.26491, 14.572058, -497.68, -114.67, 90.91], nak: 11, book: [155, 13], sight: 14, note: null },
  { id: "hasta", name: "Hasta", western: "Delta Corvi (Algorab)", hip: 60965, mag: 2.94, j2000: [187.466063, -16.515431, -210.49, -138.74, 37.55], nak: 12, book: [170, -11], sight: 14, note: null },
  { id: "chitra", name: "Chitra", western: "Alpha Virginis (Spica)", hip: 65474, mag: 0.89, j2000: [201.298247, -11.161319, -42.35, -30.67, 13.06, 1.0], nak: 13, book: [180, -2], sight: 13, note: null },
  { id: "svati", name: "Svati", western: "Alpha Bootis (Arcturus)", hip: 69673, mag: 0.11, j2000: [213.9153, 19.182409, -1093.39, -2000.06, 88.83, -5.2], nak: 14, book: [199, 37], sight: 13, note: null },
  { id: "vishakha", name: "Vishakha", western: "Alpha-2 Librae (Zubenelgenubi)", hip: 72622, mag: 2.79, j2000: [222.719638, -16.041777, -105.68, -68.4, 43.03], nak: 15, book: [213, -1.5], sight: 14, note: null },
  { id: "anuradha", name: "Anuradha", western: "Delta Scorpii (Dschubba)", hip: 78401, mag: 2.26, j2000: [240.083355, -22.621706, -10.21, -35.41, 6.64], nak: 16, book: [224, -3], sight: 15, note: null },
  { id: "jyeshtha", name: "Jyeshtha", western: "Alpha Scorpii (Antares)", hip: 80763, mag: 0.98, j2000: [247.351915, -26.432003, -12.11, -23.3, 5.89, -3.4], nak: 17, book: [229, -4], sight: 13, note: null },
  { id: "mula", name: "Mula", western: "Lambda Scorpii (Shaula)", hip: 85927, mag: 1.52, j2000: [263.402167, -37.103824, -8.53, -30.8, 5.71, -3], nak: 18, book: [241, -9], sight: 15, note: null },
  { id: "purvaAshadha", name: "Purva Ashadha", western: "Delta Sagittarii (Kaus Media)", hip: 89931, mag: 2.87, j2000: [275.248515, -29.828102, 32.54, -25.57, 9.38], nak: 19, book: [254, -5.5], sight: 15, note: null },
  { id: "uttaraAshadha", name: "Uttara Ashadha", western: "Sigma Sagittarii (Nunki)", hip: 92855, mag: 2.01, j2000: [283.81636, -26.296724, 15.14, -53.43, 14.32], nak: 20, book: [260, -5], sight: 15, note: null },
  { id: "abhijit", name: "Abhijit", western: "Alpha Lyrae (Vega)", hip: 91262, mag: 0.09, j2000: [279.234735, 38.783689, 200.94, 286.23, 130.23, -13.9], nak: 27, book: [266.66667, 60], sight: 13, note: null },
  { id: "shravana", name: "Shravana", western: "Alpha Aquilae (Altair)", hip: 97649, mag: 0.83, j2000: [297.695827, 8.868321, 536.23, 385.29, 194.95, -26.1], nak: 21, book: [280, 30], sight: 14, note: null },
  { id: "dhanishta", name: "Dhanishta", western: "Beta Delphini (Rotanev)", hip: 101769, mag: 3.72, j2000: [309.387255, 14.595089, 118.09, -48.06, 32.33], nak: 22, book: [290, 36], sight: 14, note: null },
  { id: "shatabhisha", name: "Shatabhisha", western: "Lambda Aquarii (Hydor)", hip: 112961, mag: 3.81, j2000: [343.153643, -7.579598, 17.02, 33.03, 8.47], nak: 23, book: [320, -0.5], sight: 17, note: null },
  { id: "purvaBhadrapada", name: "Purva Bhadrapada", western: "Alpha Pegasi (Markab)", hip: 113963, mag: 2.48, j2000: [346.190223, 15.205267, 60.4, -41.3, 24.46], nak: 24, book: [326, 24], sight: 17, note: null },
  { id: "uttaraBhadrapada", name: "Uttara Bhadrapada", western: "Gamma Pegasi (Algenib)", hip: 1067, mag: 2.75, j2000: [3.308963, 15.183594, 1.98, -9.28, 8.33], nak: 25, book: [337, 26], sight: 17, note: null },
  { id: "revati", name: "Revati", western: "Zeta Piscium", hip: 5737, mag: 5.28, j2000: [18.432864, 7.575354, 145.0, -55.69, 18.76, 15], nak: 26, book: [359.83333, 0], sight: 17, note: null },
  { id: "agastya", name: "Agastya", western: "Alpha Carinae (Canopus)", hip: 30438, mag: -0.55, j2000: [95.987958, -52.695661, 19.93, 23.24, 10.55, 20.5], nak: null, book: [90, -80], sight: 13, note: null },
  { id: "lubdhaka", name: "Lubdhaka (Mrigavyadha)", western: "Alpha Canis Majoris (Sirius)", hip: 32349, mag: -1.09, j2000: [101.287155, -16.716116, -546.01, -1223.07, 379.21, -5.5], nak: null, book: [80, -40], sight: 13, note: null },
  { id: "agni", name: "Agni (Hutabhuk)", western: "Beta Tauri (Elnath)", hip: 25428, mag: 1.62, j2000: [81.572971, 28.607452, 22.76, -173.58, 24.36], nak: null, book: [52, 8], sight: 17, note: null },
  { id: "brahmahridaya", name: "Brahmahridaya", western: "Alpha Aurigae (Capella)", hip: 24608, mag: 0.24, j2000: [79.172328, 45.997991, 75.25, -426.89, 76.2, 30.2], nak: null, book: [52, 30], sight: 13, note: null },
  { id: "prajapati", name: "Prajapati", western: "Delta Aurigae", hip: 28358, mag: 3.89, j2000: [89.8818, 54.284658, 81.81, -132.98, 25.88], nak: null, book: [57, 38], sight: 17, note: null },
  { id: "apamvatsa", name: "Apamvatsa", western: "Theta Virginis", hip: 64238, mag: 4.37, j2000: [197.487461, -5.539005, -36.28, -31.22, 10.33], nak: null, book: [180, 3], sight: 17, note: null },
  { id: "apas", name: "Apas", western: "Delta Virginis (Auva)", hip: 63090, mag: 3.44, j2000: [193.900869, 3.39747, -469.99, -52.83, 16.44], nak: null, book: [180, 9], sight: 17, note: null },
  { id: "dhruva", name: "Dhruva", western: "Alpha Ursae Minoris (Polaris)", hip: 11767, mag: 2.11, j2000: [37.954561, 89.264109, 44.48, -11.85, 7.54, -16.4], nak: null, book: null, sight: 17, note: "the pole star of our age" },
  { id: "thuban", name: "Thuban", western: "Alpha Draconis (Thuban)", hip: 68756, mag: 3.65, j2000: [211.097291, 64.375851, -56.34, 17.21, 10.76], nak: null, book: null, sight: 17, note: "stood nearest the pole about 2800 BC" },
  { id: "kochab", name: "Kochab", western: "Beta Ursae Minoris (Kochab)", hip: 72607, mag: 2.2, j2000: [222.676357, 74.155504, -32.61, 11.42, 24.91], nak: null, book: null, sight: 17, note: "the brighter pole guard about 1000 BC" },
  { id: "kratu", name: "Kratu", western: "Alpha Ursae Majoris (Dubhe)", hip: 54061, mag: 1.95, j2000: [165.931965, 61.751035, -134.11, -34.7, 26.54, -9.4], nak: null, book: null, sight: 17, note: "saptarshi" },
  { id: "pulaha", name: "Pulaha", western: "Beta Ursae Majoris (Merak)", hip: 53910, mag: 2.35, j2000: [165.460319, 56.382426, 81.43, 33.49, 40.9], nak: null, book: null, sight: 17, note: "saptarshi" },
  { id: "pulastya", name: "Pulastya", western: "Gamma Ursae Majoris (Phecda)", hip: 58001, mag: 2.43, j2000: [178.457697, 53.69476, 107.68, 11.01, 39.21], nak: null, book: null, sight: 17, note: "saptarshi" },
  { id: "atri", name: "Atri", western: "Delta Ursae Majoris (Megrez)", hip: 59774, mag: 3.34, j2000: [183.856503, 57.032615, 104.11, 7.3, 40.51], nak: null, book: null, sight: 17, note: "saptarshi" },
  { id: "angiras", name: "Angiras", western: "Epsilon Ursae Majoris (Alioth)", hip: 62956, mag: 1.75, j2000: [193.50729, 55.959823, 111.91, -8.24, 39.51], nak: null, book: null, sight: 17, note: "saptarshi" },
  { id: "vasishtha", name: "Vasishtha", western: "Zeta Ursae Majoris (Mizar)", hip: 65378, mag: 2.25, j2000: [200.981419, 54.925352, 119.01, -25.97, 38.01], nak: null, book: null, sight: 17, note: "saptarshi" },
  { id: "marichi", name: "Marichi", western: "Eta Ursae Majoris (Alkaid)", hip: 67301, mag: 1.8, j2000: [206.885157, 49.313267, -121.17, -14.91, 31.38], nak: null, book: null, sight: 17, note: "saptarshi" },
  { id: "arundhati", name: "Arundhati", western: "80 Ursae Majoris (Alcor)", hip: 65477, mag: 4.05, j2000: [201.306408, 54.98796, 120.21, -16.04, 39.91], nak: null, book: null, sight: 17, note: "Vasishtha's companion" },
  { id: "trishanku", name: "Trishanku", western: "Alpha Crucis (Acrux)", hip: 60718, mag: 0.67, j2000: [186.649563, -63.099093, -35.83, -14.86, 10.13], nak: null, book: null, sight: 17, note: "Southern Cross" },
  { id: "mimosa", name: "Mimosa", western: "Beta Crucis (Mimosa)", hip: 62434, mag: 1.15, j2000: [191.930287, -59.688772, -42.97, -16.18, 11.71], nak: null, book: null, sight: 17, note: "Southern Cross" },
  { id: "gacrux", name: "Gacrux", western: "Gamma Crucis (Gacrux)", hip: 61084, mag: 1.63, j2000: [187.791498, -57.113213, 28.23, -265.08, 36.83], nak: null, book: null, sight: 17, note: "Southern Cross" },
  { id: "rigilKentaurus", name: "Rigil Kentaurus", western: "Alpha Centauri (Rigil Kentaurus)", hip: 71683, mag: 0.14, j2000: [219.902058, -60.833994, -3679.25, 473.67, 754.81, -22.4], nak: null, book: null, sight: 17, note: null },
  { id: "hadar", name: "Hadar", western: "Beta Centauri (Hadar)", hip: 68702, mag: 0.54, j2000: [210.955856, -60.373035, -33.27, -23.16, 8.32], nak: null, book: null, sight: 17, note: null },
  { id: "achernar", name: "Achernar", western: "Alpha Eridani (Achernar)", hip: 7588, mag: 0.42, j2000: [24.428523, -57.236753, 87.0, -38.24, 23.39, 16], nak: null, book: null, sight: 17, note: null },
  { id: "rigel", name: "Rigel", western: "Beta Orionis (Rigel)", hip: 24436, mag: 0.19, j2000: [78.634467, -8.201638, 1.31, 0.5, 3.78, 17.8], nak: null, book: null, sight: 17, note: null },
  { id: "procyon", name: "Procyon", western: "Alpha Canis Minoris (Procyon)", hip: 37279, mag: 0.46, j2000: [114.825498, 5.224988, -714.59, -1036.8, 284.56, -3.2], nak: null, book: null, sight: 17, note: null },
  { id: "castor", name: "Castor", western: "Alpha Geminorum (Castor)", hip: 36850, mag: 1.58, j2000: [113.649472, 31.888282, -191.45, -145.19, 64.12], nak: null, book: null, sight: 17, note: null },
  { id: "fomalhaut", name: "Fomalhaut", western: "Alpha Piscis Austrini (Fomalhaut)", hip: 113368, mag: 1.18, j2000: [344.412693, -29.622237, 328.95, -164.67, 129.81, 6.5], nak: null, book: null, sight: 17, note: null },
  { id: "deneb", name: "Deneb", western: "Alpha Cygni (Deneb)", hip: 102098, mag: 1.3, j2000: [310.35798, 45.280339, 2.01, 1.85, 2.31], nak: null, book: null, sight: 17, note: null },
  { id: "bellatrix", name: "Bellatrix", western: "Gamma Orionis (Bellatrix)", hip: 25336, mag: 1.55, j2000: [81.282764, 6.349703, -8.11, -12.88, 12.92], nak: null, book: null, sight: 17, note: null },
  { id: "mintaka", name: "Mintaka", western: "Delta Orionis (Mintaka)", hip: 25930, mag: 2.14, j2000: [83.001667, -0.299095, 0.64, -0.69, 4.71], nak: null, book: null, sight: 17, note: "Orion's belt" },
  { id: "alnilam", name: "Alnilam", western: "Epsilon Orionis (Alnilam)", hip: 26311, mag: 1.62, j2000: [84.053389, -1.201919, 1.44, -0.78, 1.65], nak: null, book: null, sight: 17, note: "Orion's belt" },
  { id: "alnitak", name: "Alnitak", western: "Zeta Orionis (Alnitak)", hip: 26727, mag: 1.68, j2000: [85.189694, -1.942574, 3.19, 2.03, 4.43], nak: null, book: null, sight: 17, note: "Orion's belt" },
  { id: "saiph", name: "Saiph", western: "Kappa Orionis (Saiph)", hip: 27366, mag: 2.01, j2000: [86.93912, -9.669605, 1.46, -1.28, 5.04], nak: null, book: null, sight: 17, note: null },
  { id: "mirfak", name: "Mirfak", western: "Alpha Persei (Mirfak)", hip: 15863, mag: 1.9, j2000: [51.080709, 49.861179, 23.75, -26.23, 6.44], nak: null, book: null, sight: 17, note: null },
  { id: "algol", name: "Algol", western: "Beta Persei (Algol)", hip: 14576, mag: 2.1, j2000: [47.042219, 40.955647, 2.99, -1.66, 36.27], nak: null, book: null, sight: 17, note: null },
  { id: "hamal", name: "Hamal", western: "Alpha Arietis (Hamal)", hip: 9884, mag: 2.17, j2000: [31.793357, 23.462418, 188.55, -148.08, 49.56], nak: null, book: null, sight: 17, note: null },
  { id: "alpheratz", name: "Alpheratz", western: "Alpha Andromedae (Alpheratz)", hip: 677, mag: 2.04, j2000: [2.096916, 29.090431, 137.46, -163.44, 33.62], nak: null, book: null, sight: 17, note: "taken by some as Uttara Bhadrapada's star" },
  { id: "mirach", name: "Mirach", western: "Beta Andromedae (Mirach)", hip: 5447, mag: 2.17, j2000: [17.433016, 35.620558, 175.9, -112.2, 16.52], nak: null, book: null, sight: 17, note: null },
  { id: "almach", name: "Almach", western: "Gamma Andromedae (Almach)", hip: 9640, mag: 2.24, j2000: [30.974801, 42.329728, 42.32, -49.3, 8.3], nak: null, book: null, sight: 17, note: null },
  { id: "diphda", name: "Diphda", western: "Beta Ceti (Diphda)", hip: 3419, mag: 2.21, j2000: [10.897379, -17.986606, 232.55, 31.99, 33.86], nak: null, book: null, sight: 17, note: null },
  { id: "menkar", name: "Menkar", western: "Alpha Ceti (Menkar)", hip: 14135, mag: 2.62, j2000: [45.569888, 4.089739, -10.41, -76.85, 13.09], nak: null, book: null, sight: 17, note: null },
  { id: "alphard", name: "Alphard", western: "Alpha Hydrae (Alphard)", hip: 46390, mag: 2.13, j2000: [141.896845, -8.6586, -15.23, 34.37, 18.09], nak: null, book: null, sight: 17, note: null },
  { id: "algieba", name: "Algieba", western: "Gamma Leonis (Algieba)", hip: 50583, mag: 2.17, j2000: [154.993127, 19.841485, 304.3, -154.28, 25.07], nak: null, book: null, sight: 17, note: null },
  { id: "vindemiatrix", name: "Vindemiatrix", western: "Epsilon Virginis (Vindemiatrix)", hip: 63608, mag: 3.0, j2000: [195.544158, 10.95915, -273.8, 19.96, 29.76], nak: null, book: null, sight: 17, note: null },
  { id: "zubeneschamali", name: "Zubeneschamali", western: "Beta Librae (Zubeneschamali)", hip: 74785, mag: 2.57, j2000: [229.251724, -9.382914, -98.1, -19.65, 17.62], nak: null, book: null, sight: 17, note: null },
  { id: "iotaLibrae", name: "Iota Librae", western: "Iota Librae", hip: 74392, mag: 4.52, j2000: [228.055376, -19.791711, -35.4, -32.79, 8.59], nak: null, book: null, sight: 17, note: "Burgess's choice for Vishakha's star" },
  { id: "zetaHydrae", name: "Zeta Hydrae", western: "Zeta Hydrae", hip: 43813, mag: 3.28, j2000: [133.848442, 5.945565, -100.06, 15.46, 19.51], nak: null, book: null, sight: 17, note: "taken by some as Ashlesha's star" },
  { id: "acrab", name: "Acrab", western: "Beta Scorpii (Acrab)", hip: 78820, mag: 2.59, j2000: [241.3593, -19.805453, -5.2, -24.04, 8.07], nak: null, book: null, sight: 17, note: null },
  { id: "sargas", name: "Sargas", western: "Theta Scorpii (Sargas)", hip: 86228, mag: 1.93, j2000: [264.329708, -42.997828, 5.54, -3.12, 10.86], nak: null, book: null, sight: 17, note: null },
  { id: "kausAustralis", name: "Kaus Australis", western: "Epsilon Sagittarii (Kaus Australis)", hip: 90185, mag: 1.8, j2000: [276.042993, -34.384616, -39.42, -124.2, 22.76], nak: null, book: null, sight: 17, note: null },
  { id: "rasalhague", name: "Rasalhague", western: "Alpha Ophiuchi (Rasalhague)", hip: 86032, mag: 2.13, j2000: [263.733623, 12.560037, 108.07, -221.57, 67.13], nak: null, book: null, sight: 17, note: null },
  { id: "alphecca", name: "Alphecca", western: "Alpha Coronae Borealis (Alphecca)", hip: 76267, mag: 2.22, j2000: [233.67195, 26.714693, 120.27, -89.58, 43.46], nak: null, book: null, sight: 17, note: null },
  { id: "scheat", name: "Scheat", western: "Beta Pegasi (Scheat)", hip: 113881, mag: 2.49, j2000: [345.943573, 28.082787, 187.65, 136.93, 16.64], nak: null, book: null, sight: 17, note: null },
  { id: "enif", name: "Enif", western: "Epsilon Pegasi (Enif)", hip: 107315, mag: 2.55, j2000: [326.046484, 9.875009, 26.92, 0.44, 4.73], nak: null, book: null, sight: 17, note: null },
  { id: "sadalsuud", name: "Sadalsuud", western: "Beta Aquarii (Sadalsuud)", hip: 106278, mag: 3.04, j2000: [322.889715, -5.571176, 18.77, -8.21, 6.07], nak: null, book: null, sight: 17, note: null },
  { id: "denebAlgedi", name: "Deneb Algedi", western: "Delta Capricorni (Deneb Algedi)", hip: 107556, mag: 2.94, j2000: [326.760184, -16.127287, 261.7, -296.7, 84.27], nak: null, book: null, sight: 17, note: null },
  { id: "dabih", name: "Dabih", western: "Beta Capricorni (Dabih)", hip: 100345, mag: 3.21, j2000: [305.252805, -14.781383, 44.92, 7.38, 9.98], nak: null, book: null, sight: 17, note: null },
  { id: "algedi", name: "Algedi", western: "Alpha-2 Capricorni (Algedi)", hip: 100064, mag: 3.74, j2000: [304.513566, -12.544852, 62.63, 2.66, 30.82], nak: null, book: null, sight: 17, note: null },
  { id: "avior", name: "Avior", western: "Epsilon Carinae (Avior)", hip: 41037, mag: 2.0, j2000: [125.62848, -59.509484, -25.52, 22.06, 5.39], nak: null, book: null, sight: 17, note: null },
  { id: "miaplacidus", name: "Miaplacidus", western: "Beta Carinae (Miaplacidus)", hip: 45238, mag: 1.66, j2000: [138.299906, -69.717208, -156.47, 108.95, 28.82], nak: null, book: null, sight: 17, note: null },
  { id: "adhara", name: "Adhara", western: "Epsilon Canis Majoris (Adhara)", hip: 33579, mag: 1.42, j2000: [104.656453, -28.972086, 3.24, 1.33, 8.05], nak: null, book: null, sight: 17, note: null },
  { id: "wezen", name: "Wezen", western: "Delta Canis Majoris (Wezen)", hip: 34444, mag: 1.96, j2000: [107.09785, -26.3932, -3.12, 3.31, 2.03], nak: null, book: null, sight: 17, note: null },
  { id: "alhena", name: "Alhena", western: "Gamma Geminorum (Alhena)", hip: 31681, mag: 1.93, j2000: [99.42796, 16.39928, 13.81, -54.96, 29.84], nak: null, book: null, sight: 17, note: null },
  { id: "phact", name: "Phact", western: "Alpha Columbae (Phact)", hip: 26634, mag: 2.61, j2000: [84.912254, -34.07411, 1.58, -24.82, 12.48], nak: null, book: null, sight: 17, note: null },
  { id: "peacock", name: "Peacock", western: "Alpha Pavonis (Peacock)", hip: 100751, mag: 1.86, j2000: [306.411904, -56.73509, 6.9, -86.02, 18.24], nak: null, book: null, sight: 17, note: null },
  { id: "alnair", name: "Alnair", western: "Alpha Gruis (Alnair)", hip: 109268, mag: 1.7, j2000: [332.05827, -46.960974, 126.69, -147.47, 32.29], nak: null, book: null, sight: 17, note: null },
  { id: "corCaroli", name: "Cor Caroli", western: "Alpha Canum Venaticorum (Cor Caroli)", hip: 63125, mag: 2.85, j2000: [194.006943, 38.318376, -235.08, 53.54, 28.41], nak: null, book: null, sight: 17, note: null },
  { id: "alderamin", name: "Alderamin", western: "Alpha Cephei (Alderamin)", hip: 105199, mag: 2.51, j2000: [319.644885, 62.585574, 150.55, 49.09, 66.5], nak: null, book: null, sight: 17, note: "the pole star of about 7500 AD" },
  { id: "etamin", name: "Eltanin", western: "Gamma Draconis (Eltanin)", hip: 87833, mag: 2.36, j2000: [269.151541, 51.488896, -8.48, -22.79, 21.14], nak: null, book: null, sight: 17, note: null },
  { id: "unukalhai", name: "Unukalhai", western: "Alpha Serpentis (Unukalhai)", hip: 77070, mag: 2.8, j2000: [236.066976, 6.425629, 133.84, 44.81, 44.1], nak: null, book: null, sight: 17, note: null },];
export const YOGATARAS: Star[] = STARS.filter((s) => s.nak !== null);
const find = (s: string | Star) => { const x = typeof s === "string" ? STARS.find((y) => y.id === s) : s; if (!x) throw new RangeError("No such star: " + s); return x; };

export interface StarPlace {
  id: string; /** tropical, mean equinox of date */ lon: number; lat: number; /** in the ayanamsa asked for */ sidereal: number;
  /** mean equator of date */ ra: number; dec: number;
  /** The siddhantas' way of placing stars: where the star's hour circle meets the ecliptic (sidereal), and the distance to it along that circle. */ dhruvaka: number; vikshepa: number;
}
/** Where a star stood or will stand, at any date (true TT Julian day), without aberration or nutation. */
export function starPlace(star: string | Star, jdTT: number, ayanamsa: string | CustomAyanamsa = "lahiri"): StarPlace {
  const s = find(star), p = onDate(starVector(s.j2000, jdTT), jdTT), eps = frameOf(jdTT).obliquity, e = toEquator(p.lon, p.lat, eps), ay = deepAyanamsa(ayanamsa, jdTT);
  const foot = norm360(Math.atan2(sind(e.ra), cosd(e.ra) * cosd(eps)) / RAD), footDec = Math.asin(sind(eps) * sind(foot)) / RAD;
  return { id: s.id, lon: p.lon, lat: p.lat, sidereal: norm360(p.lon - ay), ra: e.ra, dec: e.dec, dhruvaka: norm360(foot - ay), vikshepa: e.dec - footDec };
}

export interface Meeting { body: Body; star: string; /** planet's longitude less the star's */ ahead: number; /** true distance in the sky */ gap: number }
const BODIES: Body[] = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"];
/** Planets with the stars they stand beside: within `orb` degrees of longitude. Nearest first. Other points (ascendant, nodes) may be given as tropical longitudes on the mean equinox. */
export function starMeetings(eph: Pick<Ephemeris, "at">, jdUT: number, orb = 1, points: Record<string, number> = {}, among: Star[] = STARS): (Omit<Meeting, "body"> & { body: string })[] {
  const tt = ttFromUt(jdUT), at: Record<string, { lon: number; lat: number }> = { ...Object.fromEntries(BODIES.map((b) => [b, eph.at(b, tt)])), ...Object.fromEntries(Object.entries(points).map(([k, lon]) => [k, { lon, lat: 0 }])) };
  const shift = precession(tt) - longPrecession(tt);
  return among.flatMap((s) => {
    const p = onDate(starVector(s.j2000, tt), tt), lon = norm360(p.lon + shift);
    return Object.entries(at).flatMap(([body, x]) => sep(x.lon, lon) > orb ? [] : [{ body, star: s.id, ahead: diff(x.lon, lon), gap: Math.acos(Math.min(1, sind(x.lat) * sind(p.lat) + cosd(x.lat) * cosd(p.lat) * cosd(x.lon - lon))) / RAD }]);
  }).sort((a, b) => Math.abs(a.ahead) - Math.abs(b.ahead));
}

export interface StarSight { star: string; /** last evening seen in the west, then first morning seen in the east (UT Julian days); null where neither happens */ lost: number | null; found: number | null; always: "never lost" | "never rises" | null }
/**
 * When a star is lost in the Sun's light and when it comes back, in the year after an instant, by the Surya Siddhanta's rule: lost when it sets less than
 * `sight` degrees of time after the Sun, found when it rises as much before. Stars far to the north are never lost (9.18).
 */
export function starSight(eph: Pick<Ephemeris, "at">, star: string | Star, fromJd: number, spot: Spot): StarSight {
  const s = find(star), tt = ttFromUt(fromJd), { dpsi, deps } = nutation(tt), p = onDate(starVector(s.j2000, tt), tt), e = toEquator(p.lon + dpsi, p.lat, meanObliquity(tt) + deps);
  const c = -tand(spot.lat) * tand(e.dec);
  if (c >= 1) return { star: s.id, lost: null, found: null, always: "never rises" };
  if (c <= -1) return { star: s.id, lost: null, found: null, always: "never lost" };
  const half = Math.acos(c) / RAD, noon = Math.ceil(fromJd + spot.lon / 360) - spot.lon / 360;
  let lost: number | null = null, found: number | null = null, wasWest = false, wasEast = true, eveningBefore = 0;
  for (let d = noon; d < noon + 367 && (lost === null || found === null); d++) {
    const set = crossing(eph, "sun", d, spot, "set"), rise = crossing(eph, "sun", d + 0.3, spot, "rise");
    if (set === null || rise === null) { wasWest = false; wasEast = true; continue; }
    // Degrees of time by which the star sets after sunset, and rises before sunrise.
    const after = diff(e.ra + half, sidereal(set) + spot.lon), before = diff(sidereal(rise) + spot.lon, e.ra - half);
    const west = after >= s.sight, east = before >= s.sight;
    if (wasWest && !west && after > -90) {
      // It rises again a whole turn less its time above the horizon later; if that is already early enough before sunrise, it is never out of sight.
      if (after + 360 - 2 * half + s.sight <= norm360(sidereal(rise) - sidereal(set))) return { star: s.id, lost: null, found: null, always: "never lost" };
      lost = eveningBefore;
    }
    if (!wasEast && east && before < 90) found = rise - before / 360.98565;
    wasWest = west; wasEast = east; eveningBefore = set + after / 360.98565;
  }
  return { star: s.id, lost, found, always: null };
}
