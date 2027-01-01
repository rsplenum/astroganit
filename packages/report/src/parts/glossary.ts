/** The words used in this report, each in one line. */
import type { Part } from "../part.ts";

const WORDS = `Abhijit|A twenty-eighth star, between Uttara Ashadha and Shravana, used in some counts.
Antar dasha|The second level of a period: one planet's share inside another's years.
Argala|The push that planets in the 2nd, 4th, 5th and 11th from a place give to it.
Arudha|The image of a house: as far from its lord as the lord is from the house. How a thing looks to others.
Ascendant|The point of the zodiac rising in the east at birth, and the sign it stands in, which is the first house. Lagna.
Ashtakavarga|The count of points that seven planets and the ascendant give to each sign.
Atmakaraka|The planet furthest along its sign: in Jaimini it speaks for the self.
Avastha|The state of a planet: its age, whether it is awake, its mood.
Ayanamsa|The distance between the zodiac of the seasons and the zodiac of the stars, now about 24 degrees.
Badhaka|The sign that obstructs: the 11th, 9th or 7th, as the ascendant is movable, fixed or dual.
Benefic|A planet that helps by nature: Jupiter, Venus, a bright Moon, and Mercury in good company.
Bhava|A house: one of the twelve sides of life, counted from the ascendant.
Bindu|One point in ashtakavarga. Rekha in some books.
Combust|So close to the Sun that the planet is lost in its light.
Dasha|A period of life ruled by a planet or a sign.
Debilitated|In the sign where the planet is weakest. Fallen. Neecha.
Dhaiya|Two and a half years of Saturn in the 4th or 8th from the Moon.
Divisional chart|A chart made by cutting each sign into equal parts. Varga. D9 is the ninths.
Drekkana|A third of a sign, 10 degrees.
Dual sign|Gemini, Virgo, Sagittarius, Pisces.
Exalted|In the sign where the planet is strongest. Uchcha.
Fixed sign|Taurus, Leo, Scorpio, Aquarius.
Gandanta|The knot where a water sign ends and a fire sign begins.
Ghati|24 minutes, a sixtieth of a day. 60 palas make one.
Gochara|The movement of the planets now, read against the birth chart.
Graha|The nine that are read: Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu and Ketu.
Hora|Half a sign; also an hour ruled by a planet.
Karaka|The planet that speaks for a matter, as Venus does for marriage.
Karakamsha|The navamsa sign of the Atmakaraka, looked for in the birth chart.
Karana|Half a tithi.
Kendra|The angles: houses 1, 4, 7 and 10.
Maha dasha|The first and longest level of a period.
Malefic|A planet that presses by nature: Saturn, Mars, the Sun, Rahu, Ketu and a dark Moon.
Maraka|Lords of the 2nd and 7th, whom the books watch in the later years.
Moolatrikona|The part of a sign where a planet is at its office, next best to exaltation.
Movable sign|Aries, Cancer, Libra, Capricorn.
Muntha|The birth ascendant moved one sign for each year lived.
Nakshatra|A star: one of 27 equal parts of the Moon's path, 13 degrees 20 minutes each.
Navamsa|A ninth of a sign, and the chart made from it. It is read next after the birth chart.
Node|Where the Moon's path crosses the Sun's: Rahu going north, Ketu going south.
Pada|A quarter of a star. Also another word for arudha.
Pratyantar|The third level of a period.
Pushkara|Certain ninths and degrees where any planet does well.
Rashi|A sign, 30 degrees. Also the Moon's sign.
Retrograde|Seen from the Earth to go backward. Vakri.
Sade sati|The seven and a half years of Saturn over the 12th, 1st and 2nd from the Moon.
Saham|A sensitive degree made from three others, used in the year's chart.
Shadbala|Strength from six sources: place, direction, time, motion, nature and looks.
Sub lord|In Krishnamurti's system, the ruler of an unequal ninth of a star.
Tithi|A lunar day: 12 degrees of the Moon's gain on the Sun. 15 bright and 15 dark make a month.
Trikona|The trines: houses 1, 5 and 9.
Trika|Houses 6, 8 and 12, which wear things down. Dusthana.
Upachaya|Houses 3, 6, 10 and 11, where things improve with time.
Upapada|The image of the 12th house, read for marriage.
Vargottama|In the same sign in the birth chart and the navamsa.
Vedha|A planet elsewhere that blocks a good transit.
Vimshopaka|Strength out of twenty, from the dignity a planet has across the divisional charts.
Vimshottari|The period system of 120 years counted from the Moon's star. The most used.
Virupa|The small measure of strength. 60 make one rupa.
Yoga|A combination that gives a stated result. Also one of 27 parts of the Sun and Moon added together.`.split("\n").map((l) => l.split("|"));
export const glossary: Part = { id: "glossary", title: "Words used here", sa: "शब्दकोशः", lead: "", data: () => WORDS };
