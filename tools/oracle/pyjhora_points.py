"""Outside check for the sensitive points and the Jaimini tables (upagrahas, special ascendants, varnadas, sphutas, degrees, star counts; karakas, padas, argala, strengths).
PyJHora (AGPL) is run as a black box; its source is not read and nothing of it is shipped. Usage: python pyjhora_points.py <points.json> <jaimini.json>"""
import json, sys, warnings, io, contextlib, os
warnings.filterwarnings("ignore")
sys.path.insert(0, os.path.dirname(__file__))
with contextlib.redirect_stdout(io.StringIO()):
    import swisseph as swe
    from jhora import const, utils
    from jhora.panchanga import drik
    from jhora.horoscope.chart import charts, sphuta, arudhas, house
from pyjhora_births import BIRTHS
def safe(f):
    try:
        with contextlib.redirect_stdout(io.StringIO()): return f()
    except Exception as e: return "ERR " + type(e).__name__ + " " + str(e)[:160]
with contextlib.redirect_stdout(io.StringIO()): drik.set_ayanamsa_mode("LAHIRI")
def lon(x): return round(x[0] * 30 + x[1], 5) if isinstance(x, (list, tuple)) else x
points, jaimini = [], []
SPH = ("tri", "chatur", "pancha", "prana", "deha", "mrityu", "sookshma_tri", "beeja", "kshetra", "tithi", "yoga", "rahu_tithi", "yogi", "avayogi")
for y, m, d, h, mi, lat, lo, tz in BIRTHS:
    jd = swe.julday(y, m, d, h + mi / 60); pl = drik.Place("x", lat, lo, tz); dob = drik.Date(y, m, d); tob = (h, mi, 0)
    pp = safe(lambda: charts.rasi_chart(jd, pl))[:10]; h2p = utils.get_house_planet_list_from_planet_positions(pp)
    birth = [y, m, d, h, mi, lat, lo, tz]; r = dict(birth=birth, lon=[lon(p[1]) for p in pp])
    r["day"] = {k: safe(lambda: lon(getattr(drik, k + "_longitude")(dob, tob, pl)[:2])) for k in ("kaala", "mrityu", "artha_praharaka", "yama_ghantaka", "gulika", "maandi")}
    r["parts"] = {w: [safe(lambda: lon(drik.upagraha_longitude(dob, tob, pl, g, upagraha_part=w)[:2])) for g in range(7)] for w in ("begin", "middle", "end")}
    r["lagnas"] = {k: safe(lambda: lon(getattr(drik, k + "_lagna")(jd, pl)[:2])) for k in ("bhava", "hora", "ghati", "vighati", "pranapada", "sree", "indu", "kunda", "bhrigu_bindhu")}
    r["varnada"] = {n: [safe(lambda: lon(charts.varnada_lagna(dob, tob, pl, house_index=i, varnada_method=n)[:2])) for i in range(1, 13)] for n in (1, 2, 3, 4)}
    r["sphuta"] = {k: safe(lambda: lon(getattr(sphuta, k + "_sphuta")(dob, tob, pl)[:2])) for k in SPH}
    r["mrityuBhaga"] = safe(lambda: charts.planets_in_mrityu_bhaga(dob, tob, pl, pp)); r["pushkara"] = safe(lambda: charts.planets_in_pushkara_navamsa_bhaga(pp)); r["marana"] = safe(lambda: charts.get_planets_in_marana_karaka_sthana(pp))
    r["badhaka"] = safe(lambda: house.baadhakas_of_raasi(pp[0][1][0]))
    r["latta"] = safe(lambda: charts.lattha_stars_planets(pp)); r["latta27"] = safe(lambda: charts.lattha_stars_planets(pp, include_abhijith=False))
    r["nineStars"] = safe(lambda: drik.nava_thaara(jd, pl)); r["specialStars"] = safe(lambda: drik.special_thaara(jd, pl))
    r["specialTithis"] = safe(lambda: drik.special_tithis(jd, pl)); r["vedicTime"] = safe(lambda: drik.vedic_time_equal_day_night_ghati(jd, pl)); r["sunrise"] = safe(lambda: drik.sunrise(jd, pl)[0])
    r["triguna"] = safe(lambda: drik.triguna(jd, pl)); r["weekday"] = safe(lambda: drik.vedic_weekday(jd, pl)); r["karakaTithi"] = safe(lambda: drik.karaka_tithi(jd, pl)); r["karakaYoga"] = safe(lambda: drik.karaka_yogam(jd, pl))
    r["drekkana22"] = safe(lambda: charts.get_22nd_drekkana(charts.divisional_chart(jd, pl, divisional_chart_factor=3)[:10])); r["navamsa64"] = safe(lambda: charts.get_64th_navamsa(charts.divisional_chart(jd, pl, divisional_chart_factor=9)[:10]))
    points.append(r)
    j = dict(birth=birth, lon=r["lon"])
    j["karakas"] = {n: safe(lambda: {str(k): v for k, v in charts.chara_karakas(pp, chara_karaka_method=const.CHARA_KARAKA_METHOD(n)).items()}) for n in (1, 2, 3, 4)}
    j["sthira"] = safe(lambda: house.sthira_karakas(pp)); j["argala"] = safe(lambda: house.get_argala(h2p)); j["sight"] = safe(lambda: house.raasi_drishti_from_chart(h2p))
    j["padas"] = {}
    for n in (1, 9, 10, 12):
        q = safe(lambda: charts.divisional_chart(jd, pl, divisional_chart_factor=n))[:10]
        j["padas"][n] = dict(signs=[p[1][0] for p in q], bhava=[safe(lambda: arudhas.bhava_arudhas_from_planet_positions(q, arudha_base=b)) for b in range(10)], graha=safe(lambda: arudhas.graha_arudhas_from_planet_positions(q)))
    for k in ("brahma", "brahma_new", "rudra", "maheshwara_from_planet_positions", "trishoola_rasis", "order_of_planets_by_strength", "order_of_raasis_by_strength"): j[k] = safe(lambda: getattr(house, k)(pp))
    j["pairs"] = safe(lambda: [[house.stronger_rasi_from_planet_positions(pp, a, b) for b in range(12)] for a in range(12)])
    j["planetPairs"] = {"Sa-Ra": safe(lambda: house.stronger_planet_from_planet_positions(pp, 6, 7)), "Ma-Ke": safe(lambda: house.stronger_planet_from_planet_positions(pp, 2, 8))}
    jaimini.append(j)
def plain(o):
    if isinstance(o, (set, frozenset)): return sorted(o)
    return float(o) if hasattr(o, "__float__") else str(o)
for path, rows in zip(sys.argv[1:3], (points, jaimini)): json.dump(dict(by="PyJHora 5.0.8.5, run as a black box", rows=rows), open(path, "w"), default=plain, separators=(",", ":"))
