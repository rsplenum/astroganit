/** The Sanskrit names of the almanac, and a rule that writes them in the other scripts of India.
 *  Those scripts share one plan: the same letter sits at the same place in each Unicode block. So a Sanskrit term can be carried across letter by letter, as a printer would set it, with no translation and no guess.
 *  Used only where a language's own file has no word. Never for Tamil, Gurmukhi, Perso-Arabic, Ol Chiki or Meetei, which do not write every Sanskrit letter. */
export const SANSKRIT = {
  grahas: { Su: "सूर्य", Mo: "चन्द्र", Ma: "मङ्गल", Me: "बुध", Ju: "गुरु", Ve: "शुक्र", Sa: "शनि", Ra: "राहु", Ke: "केतु" },
  rashis: ["मेष", "वृषभ", "मिथुन", "कर्क", "सिंह", "कन्या", "तुला", "वृश्चिक", "धनु", "मकर", "कुम्भ", "मीन"],
  nakshatras: ["अश्विनी", "भरणी", "कृत्तिका", "रोहिणी", "मृगशिरा", "आर्द्रा", "पुनर्वसु", "पुष्य", "आश्लेषा", "मघा", "पूर्वाफाल्गुनी", "उत्तराफाल्गुनी", "हस्त", "चित्रा", "स्वाति", "विशाखा", "अनुराधा", "ज्येष्ठा", "मूल", "पूर्वाषाढा", "उत्तराषाढा", "श्रवण", "धनिष्ठा", "शतभिषा", "पूर्वाभाद्रपदा", "उत्तराभाद्रपदा", "रेवती"],
  tithis: ["प्रतिपदा", "द्वितीया", "तृतीया", "चतुर्थी", "पञ्चमी", "षष्ठी", "सप्तमी", "अष्टमी", "नवमी", "दशमी", "एकादशी", "द्वादशी", "त्रयोदशी", "चतुर्दशी", "पूर्णिमा", "अमावास्या"],
  yogas: ["विष्कम्भ", "प्रीति", "आयुष्मान्", "सौभाग्य", "शोभन", "अतिगण्ड", "सुकर्मा", "धृति", "शूल", "गण्ड", "वृद्धि", "ध्रुव", "व्याघात", "हर्षण", "वज्र", "सिद्धि", "व्यतीपात", "वरीयान्", "परिघ", "शिव", "सिद्ध", "साध्य", "शुभ", "शुक्ल", "ब्रह्म", "इन्द्र", "वैधृति"],
  karanas: ["बव", "बालव", "कौलव", "तैतिल", "गर", "वणिज", "विष्टि", "शकुनि", "चतुष्पाद", "नाग", "किंस्तुघ्न"],
  lunarMonths: ["चैत्र", "वैशाख", "ज्येष्ठ", "आषाढ", "श्रावण", "भाद्रपद", "आश्विन", "कार्तिक", "मार्गशीर्ष", "पौष", "माघ", "फाल्गुन"],
  ritus: ["वसन्त", "ग्रीष्म", "वर्षा", "शरद्", "हेमन्त", "शिशिर"],
  pakshas: { shukla: "शुक्ल", krishna: "कृष्ण" },
  choghadiya: { udveg: "उद्वेग", char: "चर", labh: "लाभ", amrit: "अमृत", kaal: "काल", shubh: "शुभ", rog: "रोग" },
  times: { rahu: "राहुकाल", yama: "यमगण्ड", gulika: "गुलिक", abhijit: "अभिजित्", brahma: "ब्राह्म मुहूर्त", vijaya: "विजय मुहूर्त", dur: "दुर्मुहूर्त", varjyam: "वर्ज्य", amrita: "अमृत काल" },
  /** Times with a name of their own, in the order of DAY_NAMES. */
  named: { sarvartha: "सर्वार्थ सिद्धि", amrita: "अमृत सिद्धि", "guru-pushya": "गुरु पुष्य", "ravi-pushya": "रवि पुष्य", ravi: "रवि योग", dvipushkara: "द्विपुष्कर", tripushkara: "त्रिपुष्कर", panchaka: "पञ्चक", bhadra: "भद्रा", "ganda-mula": "गण्ड मूल", yamaghanta: "यमघण्ट", dagdha: "दग्ध योग", krakacha: "क्रकच", samvarta: "संवर्त", visha: "विष योग", hutashana: "हुताशन" },
  /** Days kept all over India under a Sanskrit name. Regional days are left out: they have names of their own. */
  festivals: {
    "vasant-panchami": "वसन्त पञ्चमी", "ratha-saptami": "रथ सप्तमी", "maha-shivaratri": "महाशिवरात्रि", "holika-dahan": "होलिका दहन", "chaitra-navratri": "चैत्र नवरात्रि", "ram-navami": "राम नवमी", "hanuman-jayanti": "हनुमान जयन्ती", "akshaya-tritiya": "अक्षय तृतीया", "parashurama-jayanti": "परशुराम जयन्ती", "shankaracharya-jayanti": "शङ्कराचार्य जयन्ती", "ganga-saptami": "गङ्गा सप्तमी", "sita-navami": "सीता नवमी", "narasimha-jayanti": "नृसिंह जयन्ती", "buddha-purnima": "बुद्ध पूर्णिमा", "guru-purnima": "गुरु पूर्णिमा", "nag-panchami": "नाग पञ्चमी", "raksha-bandhan": "रक्षाबन्धन", janmashtami: "जन्माष्टमी", "ganesh-chaturthi": "गणेश चतुर्थी", "rishi-panchami": "ऋषि पञ्चमी", "radha-ashtami": "राधाष्टमी", "vamana-jayanti": "वामन जयन्ती", "anant-chaturdashi": "अनन्त चतुर्दशी", "pitru-paksha": "पितृपक्ष", mahalaya: "महालय", "sharad-navratri": "शरन्नवरात्रि", "durga-ashtami": "दुर्गाष्टमी", "maha-navami": "महानवमी", "ayudha-puja": "आयुध पूजा", dussehra: "विजयादशमी", "sharad-purnima": "शरत्पूर्णिमा", "valmiki-jayanti": "वाल्मीकि जयन्ती", "govatsa-dwadashi": "गोवत्स द्वादशी", "naraka-chaturdashi": "नरक चतुर्दशी", diwali: "दीपावलि", "govardhan-puja": "गोवर्धन पूजा", "bali-pratipada": "बलि प्रतिपदा", "bhai-dooj": "यम द्वितीया", "skanda-sashti": "स्कन्द षष्ठी", "akshaya-navami": "अक्षय नवमी", "tulsi-vivah": "तुलसी विवाह", "kartik-purnima": "कार्तिक पूर्णिमा", "vivah-panchami": "विवाह पञ्चमी", "gita-jayanti": "गीता जयन्ती", "datta-jayanti": "दत्त जयन्ती", "pradosh-vrat": "प्रदोष", "sankashti-chaturthi": "सङ्कष्ट चतुर्थी", "vinayaka-chaturthi": "विनायक चतुर्थी", "masik-shivaratri": "मास शिवरात्रि", "mauni-amavasya": "मौनी अमावास्या", "magha-purnima": "माघ पूर्णिमा", "shani-jayanti": "शनि जयन्ती", "makar-sankranti": "मकर सङ्क्रान्ति", "vaikuntha-ekadashi": "वैकुण्ठ एकादशी",
    "saphala-ekadashi": "सफला एकादशी", "pausha-putrada-ekadashi": "पौष पुत्रदा एकादशी", "shattila-ekadashi": "षट्तिला एकादशी", "jaya-ekadashi": "जया एकादशी", "vijaya-ekadashi": "विजया एकादशी", "amalaki-ekadashi": "आमलकी एकादशी", "papmochani-ekadashi": "पापमोचनी एकादशी", "kamada-ekadashi": "कामदा एकादशी", "varuthini-ekadashi": "वरूथिनी एकादशी", "mohini-ekadashi": "मोहिनी एकादशी", "apara-ekadashi": "अपरा एकादशी", "nirjala-ekadashi": "निर्जला एकादशी", "yogini-ekadashi": "योगिनी एकादशी", "devshayani-ekadashi": "देवशयनी एकादशी", "kamika-ekadashi": "कामिका एकादशी", "shravana-putrada-ekadashi": "श्रावण पुत्रदा एकादशी", "aja-ekadashi": "अजा एकादशी", "parsva-ekadashi": "पार्श्व एकादशी", "indira-ekadashi": "इन्दिरा एकादशी", "papankusha-ekadashi": "पापाङ्कुशा एकादशी", "rama-ekadashi": "रमा एकादशी", "dev-uthani-ekadashi": "प्रबोधिनी एकादशी", "utpanna-ekadashi": "उत्पन्ना एकादशी", "mokshada-ekadashi": "मोक्षदा एकादशी", "padmini-ekadashi": "पद्मिनी एकादशी", "parama-ekadashi": "परमा एकादशी",
  } as Record<string, string>,
  words: { muhurta: "मुहूर्त", parana: "पारण", sankranti: "सङ्क्रान्ति", panchang: "पञ्चाङ्ग", tithi: "तिथि", nakshatra: "नक्षत्र", yoga: "योग", karana: "करण", sunrise: "सूर्योदय", sunset: "सूर्यास्त", moonrise: "चन्द्रोदय", moonset: "चन्द्रास्त", rashi: "राशि", lagna: "लग्न", dasha: "दशा", kundli: "कुण्डली", hora: "होरा" },
} as const;

const FIRST: Record<string, number> = { Deva: 0x900, Beng: 0x980, Gujr: 0xa80, Orya: 0xb00, Telu: 0xc00, Knda: 0xc80, Mlym: 0xd00 };
export const SCRIPT: Record<string, string> = { hi: "Deva", mr: "Deva", ne: "Deva", sa: "Deva", mai: "Deva", kok: "Deva", doi: "Deva", brx: "Deva", bn: "Beng", as: "Beng", gu: "Gujr", or: "Orya", te: "Telu", kn: "Knda", ml: "Mlym" };
/** One Sanskrit term in the script of a language, or null where the rule does not reach. `thing` is for names of things and hours, which Telugu and Malayalam end in ం: లగ్నం, మുഹൂർത്തം. People and gods do not take it. */
export function carry(s: string, lang: string, thing = false, verse = false): string | null {
  const to = FIRST[SCRIPT[lang]];
  if (!to) return null;
  if (to === 0x900) return s;
  let t = s;
  // The South shortens a long vowel at the end of a word it has borrowed. In a Sanskrit verse every vowel keeps its length.
  if (to >= 0xc00 && !verse) t = t.replace(/ा(?=$|\s)/g, "").replace(/ी(?=$|\s)/g, "ि");
  if (thing && (to === 0xc00 || to === 0xd00)) t = t.replace(/(?<=[क-ह])$/, /ा$/.test(s) ? "" : "ं");
  // A nasal before its own stop is a dot in Gujarati, Telugu and Kannada print; Bengali, Odia and Malayalam keep the joined letter.
  if (to === 0xa80 || to === 0xc00 || to === 0xc80) t = t.replace(/ङ्(?=[क-घ])|ञ्(?=[च-झ])|ण्(?=[ट-ढ])|न्(?=[त-ध])|म्(?=[प-भ])/g, "ं");
  // Between vowels ḍ and ḍh are struck softly, and the East has letters for that: আষাঢ়, ଷୋଡ଼ଶ. They are written with a dot below, which every block has at the same place.
  if (to === 0x980 || to === 0xb00) t = t.replace(/(?<=[क-हा-ृे-ौअ-औ])([डढ])(?!्[डढ])/g, "$1\u093c");
  // Bengali has one letter for b and v, and ends a word in a cut t.
  if (to === 0x980) t = t.replace(/व/g, "ब").replace(/(?<=[^्\s])य/g, "य़").replace(/त्(?=स|$|\s)/g, "\u09ce");
  // Odia keeps v when it leans on another letter, except after r: ସ୍ୱାତି, ପୂର୍ବ. Its l is ଳ, except at the head of a word or before another letter: ମଙ୍ଗଳ, ଶୁକ୍ଳ, but ଲଗ୍ନ, ଫାଲ୍ଗୁନ.
  if (to === 0xb00) t = t.replace(/(?<=[क-यल-ह]्)व/g, "\u0b71").replace(/व/g, "ब").replace(/(?<![\s-]|^)ल(?!्)/g, "ळ");
  t = [...t.normalize("NFD")].map((c) => { const x = c.codePointAt(0)!; return x >= 0x900 && x < 0x980 && x !== 0x964 && x !== 0x965 ? String.fromCodePoint(x - 0x900 + to) : c; }).join("").normalize("NFC");
  // Odia writes y inside a word with a letter of its own. Malayalam closes r before a consonant.
  if (to === 0xb00) t = t.replace(/ର୍ଯ/g, "ର୍ଯ୍ୟ").replace(/(?<=\S)ଯ(?!୍ୟ)/g, "ୟ");
  if (to === 0xd00) t = t.replace(/ര്ത(?!്)/g, "ർത്ത").replace(/ര്(?=[ക-ഹ])(?!യ)/g, "ർ").replace(/ന്(?=$|\s)/g, "ൻ").replace(/ല്(?=[ക-മശ-ഹ])/g, "ൽ").replace(/ങ്(?=[ഗഘ])|മ്(?=[ബഭ])/g, "ം").replace(/ൌ/g, "ൗ");
  return lang === "as" ? t.replace(/র/g, "ৰ") : t;
}
/** The same word with what regions write differently taken out: length of vowels, breath, nasals, the last vowel. What still differs is a slip or a different word, and a person should look. */
export function bones(s: string, lang: string): string {
  const from = FIRST[SCRIPT[lang]] ?? 0x900;
  return [...s.normalize("NFC").replace(/[\u0958-\u095f]/g, (c) => c.normalize("NFD")).replace(/\u0b5f/g, "ଯ").replace(/[ൺൻർൽൾ]/g, (c) => ({ ൺ: "ണ്", ൻ: "ന്", ർ: "ര്", ൽ: "ല്", ൾ: "ള്" })[c]!)].map((c) => { const x = c.codePointAt(0)!; return from !== 0x900 && x >= from && x < from + 0x80 ? String.fromCodePoint(x - from + 0x900) : x === 0x9f0 ? "र" : c; }).join("")
    .replace(/\u094e|\u09ce/g, "त्").replace(/[\u093c\u200c\u200d\s-]/g, "").replace(/[ङञणनम](?=्[क-म])/g, "ं").replace(/[ङञणनम]्(?=[क-म])/g, "ं").replace(/्(?=[क-ह])/g, "+").replace(/ं\+?/g, "ं").replace(/ी/g, "ि").replace(/ू/g, "ु").replace(/व/g, "ब").replace(/ॅ|ै/g, "े").replace(/ौ/g, "ो").replace(/[ाि ु्ः]+$/g, "").replace(/म$/, "");
}
