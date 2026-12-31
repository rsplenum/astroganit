"""Make reference values with Swiss Ephemeris, used ONLY as an outside check in tests.

No Swiss Ephemeris code or data ships in this repo or product; these are numbers it printed.
    python swiss_fixture.py <dir with .se1 files> <out.json>
"""
import json, random, sys
import swisseph as swe
swe.set_ephe_path(sys.argv[1])
random.seed(108)
P = dict(sun=0, moon=1, mercury=2, venus=3, mars=4, jupiter=5, saturn=6, uranus=7, neptune=8, pluto=9)
AY = dict(lahiri=swe.SIDM_LAHIRI, trueChitra=swe.SIDM_TRUE_CITRA, raman=swe.SIDM_RAMAN,
          kp=swe.SIDM_KRISHNAMURTI, yukteshwar=swe.SIDM_YUKTESHWAR, faganBradley=swe.SIDM_FAGAN_BRADLEY,
          truePushya=swe.SIDM_TRUE_PUSHYA)
rows = []
for i in range(240):
    jd = random.uniform(2396760, 2506190) if i % 2 else random.uniform(2415021, 2470000)
    lat, lon = random.uniform(-62, 62), random.uniform(-180, 180)
    r = dict(jdUT=jd, lat=lat, lon=lon, dT=swe.deltat(jd) * 86400)
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    f = swe.FLG_SWIEPH | swe.FLG_SIDEREAL | swe.FLG_SPEED | swe.FLG_NOGDEFL
    for n, k in P.items():
        x, fl = swe.calc_ut(jd, k, f)
        assert fl & swe.FLG_SWIEPH, (n, fl)
        r[n] = [x[0], x[1], x[3]]
    r["meanNode"] = swe.calc_ut(jd, swe.MEAN_NODE, f)[0][0]
    r["trueNode"] = swe.calc_ut(jd, swe.TRUE_NODE, f)[0][0]
    cusps, am = swe.houses_ex(jd, lat, lon, b"P", swe.FLG_SIDEREAL)
    r["placidus"] = list(cusps); r["asc"], r["mc"] = am[0], am[1]
    r["ay"] = {}
    for n, k in AY.items():
        swe.set_sid_mode(k)
        r["ay"][n] = swe.get_ayanamsa_ex_ut(jd, swe.FLG_SWIEPH | swe.FLG_NONUT)[1]
    # sunrise/sunset: upper limb with refraction, and disc centre without
    geo = (lon, lat, 0)
    for tag, bits in (("limb", 0), ("centre", swe.BIT_DISC_CENTER | swe.BIT_NO_REFRACTION)):
        r["rise_" + tag] = swe.rise_trans(jd, 0, swe.CALC_RISE | bits, geo, 1013.25, 15)[1][0]
        r["set_" + tag] = swe.rise_trans(jd, 0, swe.CALC_SET | bits, geo, 1013.25, 15)[1][0]
    r["moonrise"] = swe.rise_trans(jd, 1, swe.CALC_RISE, geo, 1013.25, 15)[1][0]
    rows.append(r)
json.dump(dict(by="Swiss Ephemeris " + swe.version, rows=rows), open(sys.argv[2], "w"))
print(len(rows))
