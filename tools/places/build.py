"""Turn GeoNames cities (CC BY 4.0) into small files the browser can search offline: public/geo/<first two letters>.json
    python build.py <cities5000.zip> <admin1.txt> <countryInfo.txt> <wikidata dir> <out dir>
Row: [name, region, country, lat, lon, zone index, population/1000, matched old or other name]
For each Indian language there is also n-<language>.json, { regions: {English: own}, towns: [row with the town's name in that script] }, from Wikidata
(CC0; the two queries are in names.sparql) joined on the GeoNames number, and for Hindi from GeoNames' own list as well.
"""
import collections, csv, glob, json, math, os, re, sys, unicodedata, zipfile
z, a1, ci, wd, out = sys.argv[1:]
admin = {l.split("\t")[0]: l.split("\t")[1] for l in open(a1, encoding="utf8")}
country = {l.split("\t")[0]: l.split("\t")[4] for l in open(ci, encoding="utf8") if not l.startswith("#")}
fold = lambda s: re.sub(r"[^a-z0-9 ]", "", unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()).strip()
PLAIN = {"ø": "o", "ł": "l", "đ": "d", "ð": "d", "ħ": "h", "ı": "i", "ß": "ss", "æ": "ae", "œ": "oe", "þ": "th", "ŋ": "n", "ə": "a"}  # as in apps/web/src/lib/birth.ts
zones, buckets, n = {}, collections.defaultdict(dict), 0
HOME = ("IN", "NP", "LK", "BD", "PK")
rows_all = []
SCRIPT = {"deva": "\u0900-\u097f", "beng": "\u0980-\u09ff", "guru": "\u0a00-\u0a7f", "gujr": "\u0a80-\u0aff", "orya": "\u0b00-\u0b7f", "taml": "\u0b80-\u0bff", "telu": "\u0c00-\u0c7f", "knda": "\u0c80-\u0cff", "mlym": "\u0d00-\u0d7f", "arab": "\u0600-\u06ff", "olck": "\u1c50-\u1c7f", "mtei": "\uabc0-\uabff"}
WRITTEN = {"hi": "deva", "mr": "deva", "ne": "deva", "mai": "deva", "sa": "deva", "gom": "deva", "bn": "beng", "as": "beng", "mni": "beng", "pa": "guru", "gu": "gujr", "or": "orya", "ta": "taml", "te": "telu", "kn": "knda", "ml": "mlym", "ur": "arab", "sd": "arab", "ks": "arab", "sat": "olck"}
CODE = {"gom": "kok"}  # Wikidata files Konkani under its Goan code
DISTRICT = r"( (जिला|ज़िला|जिल्हा|जिल्ला|मण्डलम्|मण्डलः|जनपद|శహరం|జిల్లా|నగరం|জেলা|জিলা|শহর|જિલ્લો|જિલ્લા|શહેર|மாவட்டம்|ಜಿಲ್ಲೆ|ജില്ല|ଜିଲ୍ଲା|ਜ਼ਿਲ੍ਹਾ|ਜ਼ਿਲ੍ਹਾ|ضلع|ضلعو|ᱱᱟᱝᱜᱽᱨᱟᱦᱟ|ᱦᱚᱱᱚᱛ))+$|^ضلع "
def native(s, l):
    """The name alone, if it is in the language's own letters: no Latin, no "(city)", no "district of"."""
    s = unicodedata.normalize("NFC", re.sub(r"\s*[(,].*", "", s)).replace("\u200e", "").strip()
    s = re.sub(DISTRICT, "", s).strip()
    return s if 2 <= len(s) <= 30 and re.fullmatch(f"[{SCRIPT[WRITTEN[l]]}\u200c\u200d .\u2019'-]+", s) else None
called, regions_in = collections.defaultdict(dict), collections.defaultdict(dict)
for f in glob.glob(f"{wd}/*-Q*.csv"):
    l = os.path.basename(f).split("-")[0]
    if l in WRITTEN:
        for r in csv.DictReader(open(f, encoding="utf8")):
            if native(r["l"], l): called[l].setdefault(r["g"], native(r["l"], l))
# Names set by hand where the source is a slip or a spelling nobody uses on a signboard. By GeoNames' plain name, large towns only.
OWN = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "own.json"), encoding="utf8"))
for r in csv.DictReader(open(f"{wd}/states.csv", encoding="utf8")):
    if r["k"] in WRITTEN and native(r["l"], r["k"]): regions_in[r["k"]][fold(r["en"])] = native(r["l"], r["k"])
known = collections.defaultdict(dict)
for line in zipfile.ZipFile(z).read("cities5000.txt").decode("utf8").splitlines():
    f = line.split("\t")
    name, asc, alt, lat, lon, cc, ad, pop, tz = f[1], f[2], f[3], float(f[4]), float(f[5]), f[8], f[10], int(f[14] or 0), f[17]
    if not tz or f[7] in ("PPLX", "PPLH", "PPLQ", "PPLW"): continue
    n += 1
    if cc in HOME and asc: name = asc  # Rampur, as people write it, not Rāmpur
    row = [name, admin.get(f"{cc}.{ad}", ""), country.get(cc, cc), round(lat, 3), round(lon, 3), zones.setdefault(tz, len(zones)), round(pop / 1000)]
    rows_all.append((row, cc))
    main = fold(asc or name)
    for l in WRITTEN:
        a = (OWN.get(l, {}).get(main) if cc == "IN" and pop > 60000 else None) or called[l].get(f[0])
        if a: known[l][(f[0], a)] = row + [a]
        if a and called[l].get(f[0], a) != a: known[l][(f[0], called[l][f[0]])] = row + [called[l][f[0]]]
    if cc in ("IN", "NP"):
        for a in dict.fromkeys(x.strip() for x in alt.split(",") if re.fullmatch(r"[\u0900-\u097F ]{2,30}", x.strip())): known["hi"].setdefault((f[0], a), row + [a])
    keys, plain = {main: None}, fold("".join(PLAIN.get(c, c) for c in name.lower()))
    if plain[:2] != main[:2]: keys[plain] = None  # people type "dong hoi" for Đồng Hới, though GeoNames' own plain form is "Gjong Hoi"
    # Old and other spellings people actually have on certificates: Bombay, Madras, Benares, Saigon.
    if pop >= (30000 if cc in HOME else 300000):
        for a in alt.split(","):
            if re.fullmatch(r"[A-Za-z][A-Za-z .'-]{2,24}", a) and fold(a) not in keys and not fold(a).startswith(main[:4]): keys[fold(a)] = a
    for k, old in keys.items():
        if len(k) >= 2: buckets[k[:2].replace(" ", "_")][(f[0], k)] = row + ([old] if old else [])
# Two towns with one name in one state: say which by the largest town within 60 km.
same = collections.defaultdict(list)
for row, cc in rows_all: same[tuple(row[:3])].append(row)
near = lambda a, b: math.hypot(a[3] - b[3], (a[4] - b[4]) * math.cos(math.radians(a[3]))) * 111.2
twins = [r for g in same.values() if len(g) > 1 for r in g]
labels = {}
for r in twins:
    big = [x for x, _ in rows_all if x is not r and x[0] != r[0] and abs(x[3] - r[3]) < 0.6 and abs(x[4] - r[4]) < 1.2 and near(x, r) < 60]
    if big: labels[id(r)] = f"{r[1]}, near {max(big, key=lambda x: x[6])[0]}"
regions = {(r[3], r[4], r[0]): labels[id(r)] for r in twins if id(r) in labels}
for b in [*buckets.values(), *known.values()]:
    for r in b.values(): r[1] = regions.get((r[3], r[4], r[0]), r[1])
os.makedirs(out, exist_ok=True)
for f in os.listdir(out): os.remove(os.path.join(out, f))
for b, rows in buckets.items():
    json.dump(sorted(rows.values(), key=lambda r: -r[6]), open(f"{out}/{b}.json", "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
for l, rows in known.items():
    own = {r[1]: regions_in[l][k] for r, _ in rows_all if (k := fold(r[1]).removeprefix("national capital territory of ")) in regions_in[l] and r[2] == "India"}
    json.dump({"regions": own, "towns": sorted(rows.values(), key=lambda r: -r[6])}, open(f"{out}/n-{CODE.get(l, l)}.json", "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
    print(l, len({(r[3], r[4]) for r in rows.values()}), "towns,", len(own), "states")
json.dump(list(zones), open(f"{out}/zones.json", "w"), separators=(",", ":"))
s = [os.path.getsize(f"{out}/{f}") for f in os.listdir(out)]
print(n, "places", len(buckets), "files", sum(s) // 1024, "KB, largest", max(s) // 1024, "KB")
