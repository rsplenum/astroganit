"""Outside check for deep/strength.ts, deep/bindus.ts and deep/lifespan.ts.
PyJHora (AGPL) is run as a black box; its source is not read and nothing of it is shipped.
Usage: python pyjhora_strength.py <fixtures folder>   (writes deep-strength.json and deep-bindus.json)"""
import contextlib, copy, io, json, os, sys, warnings
warnings.filterwarnings("ignore")
sys.path.insert(0, os.path.dirname(__file__))
with contextlib.redirect_stdout(io.StringIO()):
    import swisseph as swe
    from jhora import const, utils
    from jhora.panchanga import drik
    from jhora.horoscope.chart import ashtakavarga, charts, strength
    from jhora.horoscope.dhasa.graha import aayu
from pyjhora_births import BIRTHS

def plain(x):
    if isinstance(x, dict): return {str(k): plain(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)) or hasattr(x, "tolist"): return [plain(v) for v in (x.tolist() if hasattr(x, "tolist") else x)]
    if isinstance(x, bool) or x is None or isinstance(x, (int, str)): return x
    return round(float(x), 4)
def safe(f):
    try:
        with contextlib.redirect_stdout(io.StringIO()): return plain(f())
    except Exception as e: return "ERR " + type(e).__name__ + " " + str(e)[:160]
with contextlib.redirect_stdout(io.StringIO()): drik.set_ayanamsa_mode("LAHIRI")

def hora(jd, pl, clock):
    """Lord of the running hora from the panchanga side of the library; asked before sunrise it already starts from the lord of the day before."""
    clock_of = lambda s: sum(int(x) / 60 ** i for i, x in enumerate(s.split(":")))
    rows = drik.shubha_hora(jd, pl)
    if clock < clock_of(rows[0][1]): clock += 24
    last = -1.0
    for lord, a, b in rows:
        a, b = clock_of(a), clock_of(b)
        while a < last - 0.01: a += 24
        while b < a: b += 24
        last = a
        if a <= clock < b: return lord
SIX = ("moon_benefic_9_from_moon", "moon_malefic_9_from_mars", "moon_benefic_2_from_jupiter", "moon_malefic_12_from_jupiter", "venus_benefic_4_from_mars", "venus_malefic_5_from_mars")
PARASHARA, VARAHA = ({k: on for k in SIX} for on in (True, False))
def table(houses, **flags):
    bav, sav, pra = copy.deepcopy(ashtakavarga.get_ashtaka_varga(houses, **flags))
    tri = copy.deepcopy(ashtakavarga._trikona_sodhana(copy.deepcopy(bav)))
    eka = copy.deepcopy(ashtakavarga._ekadhipatya_sodhana(copy.deepcopy(tri), houses))
    return dict(bav=bav, sav=sav, prastara=pra, trikona=tri, ekadhipatya=eka,
                pinda=ashtakavarga.sodhaya_pindas(copy.deepcopy(bav), houses, rasimana_option=const.RASIMANA_MULTIPLIER_OPTION.RASIMANA_ALTERNATE))

strong, points = [], []
for y, m, d, h, mi, lat, lon, tz in BIRTHS:
    jd = swe.julday(y, m, d, h + mi / 60); pl = drik.Place("x", lat, lon, tz); birth = [y, m, d, h, mi, lat, lon, tz]
    pp = charts.rasi_chart(jd, pl)
    r = dict(birth=birth, lon=plain([p[1][0] * 30 + p[1][1] for p in pp][:10]))
    for k in ("abdadhipathi", "masadhipathi", "vaaradhipathi", "hora_bala", "yuddha_bala", "kaala_bala", "ayana_bala", "cheshta_bala_new", "drik_bala",
              "sapthavargaja_bala1", "ishta_phala", "subha_rashmi", "cheshta_rashmi", "bhava_adhipathi_bala", "bhava_dig_bala", "bhava_drik_bala"):
        r[k] = safe(lambda: getattr(strength, "_" + k)(jd, pl))
    r["hora_lord"] = safe(lambda: hora(jd, pl, h + mi / 60))
    r["uccha_rashmi"] = safe(lambda: strength._uccha_rashmi(pp))
    r["bhava_bala"] = safe(lambda: strength.bhava_bala(jd, pl))
    r["aspects"] = safe(lambda: strength.planet_aspect_relationship_table(pp))
    r["aspects_pvr"] = safe(lambda: strength.planet_aspect_relationship_table_pvr(pp, normalize_as_percentage=False))
    r["vimsopaka"] = {k: safe(lambda: [[p, v] for p, v in getattr(charts, "vimsopaka_" + k + "_of_planets")(jd, pl).items()]) for k in ("shadvarga", "sapthavarga", "dhasavarga", "shodhasavarga")}
    with contextlib.redirect_stdout(io.StringIO()): aayu._get_global_constants(jd, pl)
    r["life"] = dict(
        kind=safe(lambda: aayu._get_aayur_type(pp)),
        pinda=safe(lambda: aayu._pindayu(pp, apply_haranas=False)), nisarga=safe(lambda: aayu._nisargayu(pp, apply_haranas=False)), amsha=safe(lambda: aayu._amsayu(pp, apply_haranas=False)),
        bharana=safe(lambda: aayu._bharana(pp)), astangata=safe(lambda: aayu._astangata_harana(pp)), shatru=safe(lambda: aayu._shatru_kshetra_harana(pp)),
        shatru_santhanam=safe(lambda: aayu._shatru_kshetra_harana_santhanam(pp)), chakrapata=safe(lambda: aayu._chakrapata_harana(pp)),
        krurodaya=safe(lambda: aayu._krurodaya_harana(pp)), krurodaya_santhanam=safe(lambda: aayu._krurodaya_harana_santhanam(pp)),
        lagna=safe(lambda: aayu._lagna_longevity(jd, pl)), lagna_santhanam=safe(lambda: aayu._lagna_longevity_santhanam(jd, pl)))
    strong.append(r)
    houses = utils.get_house_planet_list_from_planet_positions(pp); nine = utils.get_house_planet_list_from_planet_positions(charts.divisional_chart(jd, pl, divisional_chart_factor=9))
    points.append(dict(birth=birth, varahamihira=safe(lambda: table(houses, **VARAHA)), parashara=safe(lambda: table(houses, **PARASHARA)), navamsa=safe(lambda: table(nine, **VARAHA))))
for name, rows in (("deep-strength", strong), ("deep-bindus", points)):
    json.dump(dict(by="PyJHora 5.0.8.5, run as a black box", rows=rows), open(os.path.join(sys.argv[1], name + ".json"), "w"), separators=(",", ":"))
