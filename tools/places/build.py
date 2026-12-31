"""Turn GeoNames cities (CC BY 4.0) into small files the browser can search offline: public/geo/<first two letters>.json
    python build.py <cities5000.zip> <admin1.txt> <countryInfo.txt> <out dir>
Row: [name, region, country, lat, lon, zone index, population/1000, matched old or other name]
"""
import collections, json, os, re, sys, unicodedata, zipfile
z, a1, ci, out = sys.argv[1:]
admin = {l.split("\t")[0]: l.split("\t")[1] for l in open(a1, encoding="utf8")}
country = {l.split("\t")[0]: l.split("\t")[4] for l in open(ci, encoding="utf8") if not l.startswith("#")}
fold = lambda s: re.sub(r"[^a-z0-9 ]", "", unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()).strip()
PLAIN = {"ø": "o", "ł": "l", "đ": "d", "ð": "d", "ħ": "h", "ı": "i", "ß": "ss", "æ": "ae", "œ": "oe", "þ": "th", "ŋ": "n", "ə": "a"}  # as in apps/web/src/lib/birth.ts
zones, buckets, n = {}, collections.defaultdict(dict), 0
for line in zipfile.ZipFile(z).read("cities5000.txt").decode("utf8").splitlines():
    f = line.split("\t")
    name, asc, alt, lat, lon, cc, ad, pop, tz = f[1], f[2], f[3], float(f[4]), float(f[5]), f[8], f[10], int(f[14] or 0), f[17]
    if not tz or f[7] in ("PPLX", "PPLH", "PPLQ", "PPLW"): continue
    n += 1
    row = [name, admin.get(f"{cc}.{ad}", ""), country.get(cc, cc), round(lat, 3), round(lon, 3), zones.setdefault(tz, len(zones)), round(pop / 1000)]
    main = fold(asc or name)
    keys, plain = {main: None}, fold("".join(PLAIN.get(c, c) for c in name.lower()))
    if plain[:2] != main[:2]: keys[plain] = None  # people type "dong hoi" for Đồng Hới, though GeoNames' own plain form is "Gjong Hoi"
    # Old and other spellings people actually have on certificates: Bombay, Madras, Benares, Saigon.
    if pop >= (30000 if cc in ("IN", "NP", "LK", "BD", "PK") else 300000):
        for a in alt.split(","):
            if re.fullmatch(r"[A-Za-z][A-Za-z .'-]{2,24}", a) and fold(a) not in keys and not fold(a).startswith(main[:4]): keys[fold(a)] = a
    for k, old in keys.items():
        if len(k) >= 2: buckets[k[:2].replace(" ", "_")][(f[0], k)] = row + ([old] if old else [])
os.makedirs(out, exist_ok=True)
for f in os.listdir(out): os.remove(os.path.join(out, f))
for b, rows in buckets.items():
    json.dump(sorted(rows.values(), key=lambda r: -r[6]), open(f"{out}/{b}.json", "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
json.dump(list(zones), open(f"{out}/zones.json", "w"), separators=(",", ":"))
s = [os.path.getsize(f"{out}/{f}") for f in os.listdir(out)]
print(n, "places", len(buckets), "files", sum(s) // 1024, "KB, largest", max(s) // 1024, "KB")
