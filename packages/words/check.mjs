// Checks every names/<code>.json and festivals.json. Plain Node, no dependencies.
// Prints all offenders; exit code 0 only when there are none.
//   node check.mjs            every file present, and every language must be present
//   node check.mjs hi mr bn   only these
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const dir = new URL('.', import.meta.url).pathname;
const ALL = 'en hi bn mr te ta gu ur kn or ml pa as mai sa ne kok sd ks doi brx mni sat'.split(' ');
const DEVA = '\u0900-\u097F\uA8E0-\uA8FF', DANDA = '\u0964\u0965';
const ARAB = '\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF';
const SCRIPT = {
  Latn: 'A-Za-zĀ-ž', Deva: DEVA, Beng: '\u0980-\u09FF' + DANDA, Telu: '\u0C00-\u0C7F', Taml: '\u0B80-\u0BFF',
  Gujr: '\u0A80-\u0AFF', Arab: ARAB, Knda: '\u0C80-\u0CFF', Orya: '\u0B00-\u0B7F' + DANDA, Mlym: '\u0D00-\u0D7F',
  Guru: '\u0A00-\u0A7F' + DANDA, Olck: '\u1C50-\u1C7F',
};
// mni is Bengali script because that is the script CLDR 49 uses for it (mni-Beng).
const LANG_SCRIPT = { en: 'Latn', hi: 'Deva', bn: 'Beng', mr: 'Deva', te: 'Telu', ta: 'Taml', gu: 'Gujr', ur: 'Arab',
  kn: 'Knda', or: 'Orya', ml: 'Mlym', pa: 'Guru', as: 'Beng', mai: 'Deva', sa: 'Deva', ne: 'Deva', kok: 'Deva',
  sd: 'Arab', ks: 'Arab', doi: 'Deva', brx: 'Deva', mni: 'Beng', sat: 'Olck' };
const SOLAR = ['ta', 'ml', 'bn', 'as', 'or', 'pa'];
const ARR = { rashis: 12, nakshatras: 27, tithis: 16, yogas: 27, karanas: 11, weekdays: 7, weekdaysShort: 7,
  gregorianMonths: 12, gregorianMonthsShort: 12, lunarMonths: 12, solarMonths: 12, ritus: 6 };
const OBJ = {
  grahas: 'Su Mo Ma Me Ju Ve Sa Ra Ke', pakshas: 'shukla krishna', choghadiya: 'udveg char labh amrit kaal shubh rog',
  times: 'rahu yama gulika abhijit brahma',
  words: 'panchang tithi nakshatra yoga karana vara sunrise sunset moonrise moonset today tomorrow yesterday kundli rashi lagna dasha festival ekadashi language',
  cldr: 'and digits am pm hour12',
  ui: 'dateOfBirth placeOfBirth timeOfBirth name date time place city year month day night sun moon planet calendar horoscope marriage question answer price free search share print close back next previous map start end percent privacyPolicy newMoon fullMoon sadeSati mangalDosha kaalSarp vikramSamvat shakaSamvat degree house navamsha',
};
// Lists whose entries may legitimately read the same (short forms; month names are often not abbreviated).
const MAY_REPEAT = new Set(['weekdaysShort', 'gregorianMonthsShort']);
const bad = [];
const checkString = (lang, path, v) => {
  const say = (why) => bad.push(`${lang} ${path}: ${why}: ${JSON.stringify(v)}`);
  if (typeof v !== 'string' || v === '') return say('not a non-empty string');
  if (v !== v.trim() || /\s{2,}/.test(v)) say('stray spaces');
  if (v !== v.normalize('NFC')) say('not NFC');
  if (/[()\[\]<>*†‡|=_#]/.test(v)) say('bracket or markup');
  let s = v;
  if (path === 'cldr.and') {
    if (!s.includes('{0}') || !s.includes('{1}')) say('list pattern lacks {0} or {1}');
    s = s.replace('{0}', '').replace('{1}', '');
  }
  if (/[{}]/.test(s)) say('brace');
  if (path === 'cldr.digits') {
    if (v !== 'latn' && ([...v].length !== 10 || !new RegExp(`^[${SCRIPT[LANG_SCRIPT[lang]]}]+$`, 'u').test(v))) say('digits');
    return;
  }
  if (lang !== 'en' && /[A-Za-z]/.test(s)) say('Latin letters');
  const ok = new RegExp(`^[${SCRIPT[LANG_SCRIPT[lang]]}\\s\\-.,'’\u200C\u200D${lang === 'en' ? '0-9/&:' : ''}]*$`, 'u');
  if (!ok.test(s)) say('outside the script');
  if (lang === 'as' && s.includes('\u09B0')) say('Bengali ra in Assamese');
};
const present = existsSync(dir + 'names') ? readdirSync(dir + 'names').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : [];
const asked = process.argv.slice(2);
for (const lang of asked.length ? asked : ALL) {
  if (!present.includes(lang)) { bad.push(`${lang}: names/${lang}.json is missing`); continue; }
  const d = JSON.parse(readFileSync(`${dir}names/${lang}.json`, 'utf8'));
  if (d.lang !== lang) bad.push(`${lang}: wrong "lang"`);
  if (d.script !== LANG_SCRIPT[lang]) bad.push(`${lang}: wrong "script"`);
  if (d.dir !== (d.script === 'Arab' ? 'rtl' : 'ltr')) bad.push(`${lang}: wrong "dir"`);
  checkString(lang, 'native', d.native);
  const leaves = [];
  for (const [key, n] of Object.entries(ARR)) {
    if (key === 'solarMonths' && !SOLAR.includes(lang)) { if (key in d) bad.push(`${lang}: unexpected solarMonths`); continue; }
    if (!Array.isArray(d[key]) || d[key].length !== n) { bad.push(`${lang} ${key}: expected ${n} entries`); continue; }
    d[key].forEach((v, i) => leaves.push([`${key}[${i}]`, v]));
    if (!MAY_REPEAT.has(key)) {
      const seen = new Map();
      d[key].forEach((v, i) => { if (v === null) return; if (seen.has(v)) bad.push(`${lang} ${key}[${i}]: repeats [${seen.get(v)}]: ${v}`); else seen.set(v, i); });
    }
  }
  for (const [key, names] of Object.entries(OBJ)) {
    const want = names.split(' ');
    const got = Object.keys(d[key] ?? {});
    if (got.join() !== want.join()) { bad.push(`${lang} ${key}: keys differ`); continue; }
    want.forEach((k) => leaves.push([`${key}.${k}`, d[key][k]]));
    if (key !== 'words' && key !== 'cldr' && key !== 'ui') {
      const vals = Object.values(d[key]).filter((v) => v !== null);
      if (new Set(vals).size !== vals.length) bad.push(`${lang} ${key}: repeated value`);
    }
  }
  const missing = new Set(d.missing);
  for (const [path, v] of leaves) {
    if (v === null) {
      if (!missing.has(path)) bad.push(`${lang} ${path}: null but not in "missing"`);
      if (!d.missingWhy?.[path]) bad.push(`${lang} ${path}: null without a reason`);
      continue;
    }
    if (missing.has(path)) bad.push(`${lang} ${path}: filled but listed in "missing"`);
    if (!d.sources?.[path]) bad.push(`${lang} ${path}: no source`);
    if (path === 'cldr.hour12') { if (typeof v !== 'boolean') bad.push(`${lang} ${path}: not a boolean`); continue; }
    checkString(lang, path, v);
  }
}
if (existsSync(dir + 'festivals.json')) {
  const f = JSON.parse(readFileSync(dir + 'festivals.json', 'utf8'));
  const srcFile = dir + 'festivals.sources.json';
  const src = existsSync(srcFile) ? JSON.parse(readFileSync(srcFile, 'utf8')) : {};
  for (const [id, names] of Object.entries(f)) {
    if (!src[id]) bad.push(`festival ${id}: no source`);
    for (const [lang, v] of Object.entries(names)) {
      if (!LANG_SCRIPT[lang]) bad.push(`festival ${id}: unknown language ${lang}`);
      else checkString(lang, `festival.${id}`, v);
    }
  }
}
if (bad.length) { console.log(bad.join('\n')); console.log(`\n${bad.length} offenders`); process.exit(1); }
console.log('ok');
