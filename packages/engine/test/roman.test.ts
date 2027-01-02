import { expect, test } from "vitest";
import { plain, roman } from "../../words/roman.ts";
import { carry } from "../../words/sanskrit.ts";
test("Devanagari in Roman letters, by the scholars' scheme", () => {
  expect(roman("बृहत्पाराशरहोराशास्त्रम्")).toBe("bṛhatpārāśarahorāśāstram"); expect(roman("कृष्णः। सिंहे ज्ञः ॥ १२")).toBe("kṛṣṇaḥ| siṃhe jñaḥ || 12"); expect(roman("ग्रहाणां योगोऽयम्")).toBe("grahāṇāṃ yogo’yam");
});
test("a word is found however it is typed", () => { for (const [a, b] of [["Kesari", "केसरी"], ["shankha", "शङ्ख"], ["Panchanga", "पञ्चाङ्ग"], ["Lakshmi", "लक्ष्मी"], ["chandra", "चन्द्र"]]) expect(plain(roman(b))).toBe(plain(a)); });
test("a verse keeps every long vowel in the South; a borrowed word does not", () => { expect(carry("राजा", "te", false, true)).toBe("రాజా"); expect(carry("राजा", "te")).toBe("రాజ"); });
