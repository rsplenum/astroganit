"""Reference values for src/deep/sky-deep.ts, stars.ts, long-ephemeris.ts and eclipses.ts from Swiss Ephemeris and NASA, used ONLY as an outside check.

No Swiss Ephemeris code or data ships in this repo or product; these are numbers it printed.
    python swiss_sky.py <dir with .se1 files from 5400 BC to 5400 AD, and sefstars.txt> <deep-sky.json> [<5MKSEcatalog.txt> <5MKLEcatalog.txt> <deep-eclipses.json>]
The two catalogues are NASA's: https://eclipse.gsfc.nasa.gov/5MCSE/5MKSEcatalog.txt and https://eclipse.gsfc.nasa.gov/5MCLE/5MKLEcatalog.txt
"""
import json, random, sys
import swisseph as swe

swe.set_ephe_path(sys.argv[1])
random.seed(27)
AY = dict(lahiri=1, lahiriIcrc=46, lahiri1940=43, lahiri285=44, trueChitra=27, truePushya=29, trueRevati=28, trueMula=35, raman=3, kp=5, kpNew=45, yukteshwar=7,
          ushaShashi=4, bhasin=8, suryaSiddhanta=21, suryaSiddhantaSun=22, aryabhata=23, aryabhataSun=24, aryabhata522=37, ssRevati=25, ssChitra=26, galacticCentre=17,
          galacticMula=36, galacticBrand=30, galacticCochrane=40, galacticEquator=32, galacticEquator1958=31, galacticEquatorMula=33, mardyks=34, fiorenza=41, faganBradley=0,
          deLuce=2, djwhalKhul=6, sheoran=39, hipparchus=15, sassanian=16, valens=42, kugler1=9, kugler2=10, kugler3=11, huber=12, etaPiscium=13, aldebaran=14, britton=38)
P = dict(sun=0, moon=1, mercury=2, venus=3, mars=4, jupiter=5, saturn=6, uranus=7, neptune=8, pluto=9)
H = dict(placidus=b"P", koch=b"K", regiomontanus=b"R", campanus=b"C", porphyry=b"O", sripati=b"S", equal=b"A", equalMc=b"D", vehlow=b"V", alcabitius=b"B", topocentric=b"T",
         morinus=b"M", meridian=b"X", horizontal=b"H", carter=b"F", krusinski=b"U")
MEAN = swe.FLG_SWIEPH | swe.FLG_NONUT | swe.FLG_NOGDEFL | swe.FLG_SPEED
r6 = lambda x: round(x, 7)
out = dict(by="Swiss Ephemeris " + swe.version)

years = [-5000, -3000, -1000, 0, 500, 1000, 1500, 1850, 1900, 1950, 2000, 2026, 2100, 3000]
out["ayanamsas"] = []
for y in years:
    jd = 2451545 + (y - 2000) * 365.25 + .3
    row = dict(jdTT=jd)
    for n, k in AY.items():
        swe.set_sid_mode(k)
        row[n] = r6(swe.get_ayanamsa_ex(jd, swe.FLG_SWIEPH | swe.FLG_NONUT)[1])
    out["ayanamsas"].append(row)

out["houses"] = []
for i in range(60):
    armc, lat, eps = random.uniform(0, 360), random.uniform(-64, 64), random.uniform(23.3, 24.1)
    row = dict(ramc=armc, lat=lat, eps=eps, cusps={})
    for n, c in H.items():
        cusps, am = swe.houses_armc(armc, lat, eps, c)
        row["cusps"][n] = [r6(x) for x in cusps]
        row["asc"], row["mc"] = am[0], am[1]
    out["houses"].append(row)

out["topo"] = []
for i in range(60):
    jd, lat, lon, h = random.uniform(2415021, 2466000), random.uniform(-65, 65), random.uniform(-180, 180), random.uniform(0, 4000)
    swe.set_topo(lon, lat, h)
    row = dict(jdUT=jd, lat=lat, lon=lon, height=h)
    for n in ("sun", "moon", "venus"):
        x = swe.calc_ut(jd, P[n], MEAN | swe.FLG_TOPOCTR)[0]
        q = swe.calc_ut(jd, P[n], swe.FLG_SWIEPH | swe.FLG_NOGDEFL | swe.FLG_TOPOCTR | swe.FLG_EQUATORIAL)[0]
        az = swe.azalt(jd, swe.EQU2HOR, (lon, lat, h), 0, 0, q[:3])
        row[n] = [r6(x[0]), r6(x[1]), x[2], r6(q[0]), r6(q[1]), r6((az[0] + 180) % 360), r6(az[1])]
    out["topo"].append(row)

out["look"] = []
for i in range(80):
    jd = random.uniform(2415021, 2466000)
    row = dict(jdUT=jd)
    for n, k in P.items():
        ph = swe.pheno_ut(jd, k, swe.FLG_SWIEPH)
        ph = ph[0] if isinstance(ph[0], (tuple, list)) else ph
        hel = swe.calc_ut(jd, k, MEAN | swe.FLG_HELCTR | swe.FLG_TRUEPOS)[0] if k > 1 else [0, 0, 0]
        row[n] = [round(x, 5) for x in ph[:5]] + [r6(hel[0]), r6(hel[1]), r6(hel[2])]
    out["look"].append(row)

out["ways"] = []
for i in range(30):
    jd = random.uniform(2415021, 2466000)
    row = dict(jdTT=jd)
    for n, k in P.items():
        row[n] = [r6(swe.calc(jd, k, MEAN | swe.FLG_TRUEPOS)[0][0]), r6(swe.calc(jd, k, MEAN | swe.FLG_NOABERR)[0][0])]
    out["ways"].append(row)

# The long reach: 5300 BC to 5300 AD
out["long"] = []
swe.set_sid_mode(swe.SIDM_LAHIRI)
for i in range(220):
    jd = -215000 + i * (3650000 + 215000) / 219 + random.uniform(-300, 300)
    row = dict(jdTT=jd, dT=round(swe.deltat(jd) * 86400, 1), eps=r6(swe.calc(jd, swe.ECL_NUT, swe.FLG_SWIEPH)[0][1]), ay=r6(swe.get_ayanamsa_ex(jd, swe.FLG_SWIEPH | swe.FLG_NONUT)[1]))
    for n, k in P.items():
        x, fl = swe.calc(jd, k, MEAN)
        assert fl & swe.FLG_SWIEPH, (n, jd, fl)
        row[n] = [r6(x[0]), r6(x[1]), r6(x[2]), r6(x[3])]
    row["trueNode"] = r6(swe.calc(jd, swe.TRUE_NODE, MEAN)[0][0])
    row["meanNode"] = r6(swe.calc(jd, swe.MEAN_NODE, MEAN)[0][0])
    lat, lon = random.uniform(-55, 55), random.uniform(-180, 180)
    ut = jd - swe.deltat(jd)
    c, am = swe.houses_ex(ut, lat, lon, b"P", swe.FLG_SIDEREAL)
    row["asc"] = dict(jdUT=ut, lat=lat, lon=lon, asc=r6(am[0]), mc=r6(am[1]))
    out["long"].append(row)

# First and last sight at Delhi, Swiss Ephemeris' own (Schaefer's) model of sky and eye.
out["sight"] = []
EV = {1: "first in the east", 2: "last in the west", 3: "first in the west", 4: "last in the east"}
for n in ("Mercury", "Venus", "Mars", "Jupiter", "Saturn"):
    for ev, name in EV.items():
        if n in ("Mars", "Jupiter", "Saturn") and ev > 2:
            continue
        t = 2459580.5
        while t < 2461041.5:
            try:
                d = swe.heliacal_ut(t, (77.2, 28.6, 220), (1013.25, 25, 40, 0), (36, 1, 0, 0, 0, 0), n, ev, swe.FLG_SWIEPH)[0]
            except swe.Error:
                break
            if d >= 2461041.5:
                break
            out["sight"].append(dict(body=n.lower(), what=name, jdUT=round(d, 4)))
            t = d + 20

# Stars: mean place of date without aberration
out["stars"] = []
for jd in (588465.5, 1721057.5, 2415020.5, 2451545, 2461041.5, 2816788.5):
    row = dict(jdTT=jd)
    for s in ("Spica", "Aldebaran", "Regulus", "Antares", "Sirius", "Canopus", "Arcturus", "Vega", "Polaris", "Revati", "Betelgeuse", "Pollux", "Altair", "Fomalhaut", ",alUMa", ",etUMa", ",deCnc", ",laSco"):
        x = swe.fixstar2(s, jd, swe.FLG_SWIEPH | swe.FLG_NONUT | swe.FLG_NOGDEFL | swe.FLG_NOABERR | swe.FLG_TRUEPOS)[0]
        row[s] = [r6(x[0]), r6(x[1])]
    out["stars"].append(row)
json.dump(out, open(sys.argv[2], "w"), separators=(",", ":"))
print({k: len(v) for k, v in out.items()})

if len(sys.argv) > 3:
    MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
    def rows(path, at, want):
        for line in open(path, encoding="latin-1"):
            f = line[at:].split()
            if len(f) < 8 or f[1] not in MONTHS or not f[0].lstrip("-").isdigit() or not want(int(f[0])):
                continue
            h, m, sec = map(int, f[3].split(":"))
            yield swe.julday(int(f[0]), MONTHS.index(f[1]) + 1, int(f[2]), h + m / 60 + sec / 3600, swe.GREG_CAL if int(f[0]) > 1582 else swe.JUL_CAL), f[4:]
    deg = lambda x: float(x[:-1]) * (-1 if x[-1] in "SW" else 1)
    # Everything in a century, and one century each of the far past and future for the families and sizes.
    want = lambda y: 1950 <= y <= 2050 or 0 <= y < 30 or 1000 <= y < 1030 or 2900 <= y < 2930
    num = lambda x: None if x == "-" else float(x)
    # greatest (TD), Delta T, lunation, saros, type, gamma, magnitude, lat, lon, altitude, width km, duration s
    sol = [[round(t, 6), int(f[0]), int(f[1]), int(f[2]), f[3], float(f[5]), float(f[6]), deg(f[7]), deg(f[8]), int(f[9])] + ([int(f[11]), int(f[12][:2]) * 60 + int(f[12][3:5])] if len(f) > 12 and f[11] != "-" else [None, None])
           for t, f in rows(sys.argv[3], 12, want)]
    # greatest (TD), Delta T, lunation, saros, type, gamma, penumbral and umbral magnitude, minutes of penumbral, partial and total phases
    lun = [[round(t, 6), int(f[0]), int(f[1]), int(f[2]), f[3], float(f[5]), float(f[6]), float(f[7]), num(f[8]), num(f[9]), num(f[10])] for t, f in rows(sys.argv[4], 6, want)]
    local = []
    for i in range(60):
        jd, lat, lon, h = random.uniform(2433283, 2469000), random.uniform(-55, 60), random.uniform(-180, 180), 0
        # A graze is passed over: for one of under a hundredth Swiss gave an end earlier than its maximum.
        while True:
            r, t, a = swe.sol_eclipse_when_loc(jd, (lon, lat, h), swe.FLG_SWIEPH)
            if a[8] > 0.01:
                break
            jd = t[0] + 5
        local.append(dict(kind="solar", lat=lat, lon=lon, total=bool(r & (swe.ECL_TOTAL | swe.ECL_ANNULAR)), t=[round(x, 6) for x in t[:5]], mag=round(a[8], 5), obs=round(min(a[2], 1), 5), az=round((a[4] + 180) % 360, 3), alt=round(a[5], 3), dT=round(swe.deltat(t[0]) * 86400, 2)))
        r, t, a = swe.lun_eclipse_when_loc(jd, (lon, lat, h), swe.FLG_SWIEPH)
        # greatest, partial begin and end, total begin and end, penumbral begin and end
        local.append(dict(kind="lunar", lat=lat, lon=lon, t=[round(t[0], 6)] + [round(x, 6) for x in t[2:8]], rise=round(t[8], 6), set=round(t[9], 6), mag=round(a[0], 4), pen=round(a[1], 4), dT=round(swe.deltat(t[0]) * 86400, 2)))
    json.dump(dict(by=["NASA Five Millennium Catalogs of Solar and Lunar Eclipses (Espenak and Meeus)", out["by"]], solar=sol, lunar=lun, local=local), open(sys.argv[5], "w"), separators=(",", ":"))
    print(len(sol), len(lun), len(local))
