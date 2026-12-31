"""Second outside check for the Jyotish rules: run PyJHora (AGPL) as a black box and keep only the numbers it prints.
We never read its source to write ours and never ship it. Usage: python pyjhora_fixture.py <out.json>"""
import json, sys, warnings, io, contextlib, traceback
warnings.filterwarnings("ignore")
with contextlib.redirect_stdout(io.StringIO()):
    import swisseph as swe
    from jhora.panchanga import drik
    from jhora import utils, const
    from jhora.horoscope.chart import charts, ashtakavarga, strength, arudhas, house
    from jhora.horoscope.dhasa.graha import vimsottari, yogini, ashtottari
    from jhora.horoscope.dhasa.raasi import chara
BIRTHS = [ # y, m, d, h, min, lat, lon, tz
    (1990, 1, 1, 6, 30, 28.6139, 77.2090, 5.5), (1985, 7, 21, 14, 20, 19.0760, 72.8777, 5.5), (1972, 11, 3, 23, 5, 13.0827, 80.2707, 5.5),
    (2001, 4, 22, 3, 45, 22.5726, 88.3639, 5.5), (1964, 9, 9, 10, 15, 26.9124, 75.7873, 5.5), (1998, 12, 30, 18, 50, 17.3850, 78.4867, 5.5),
    (1955, 2, 24, 19, 15, 37.7749, -122.4194, -8.0), (1979, 6, 5, 0, 40, 51.5074, -0.1278, 1.0), (2010, 10, 18, 12, 0, 25.3176, 82.9739, 5.5),
    (1948, 3, 12, 8, 8, 9.9312, 76.2673, 5.5), (1993, 8, 27, 21, 33, -33.8688, 151.2093, 10.0), (1918, 10, 16, 14, 20, 13.0, 77.5833, 5.5),
]
def safe(f):
    try:
        with contextlib.redirect_stdout(io.StringIO()): return f()
    except Exception as e: return "ERR " + "".join(traceback.format_exception_only(e)).strip()[:200]
rows = []
with contextlib.redirect_stdout(io.StringIO()):
    drik.set_ayanamsa_mode("LAHIRI")
for y, m, d, h, mi, lat, lon, tz in BIRTHS:
    jd = swe.julday(y, m, d, h + mi / 60); pl = drik.Place("x", lat, lon, tz); dob = drik.Date(y, m, d); tob = (h, mi, 0)
    pp = safe(lambda: charts.rasi_chart(jd, pl))
    r = dict(birth=[y, m, d, h, mi, lat, lon, tz], rasi=pp)
    r["vargas"] = {n: safe(lambda: [p[1][0] for p in charts.divisional_chart(jd, pl, divisional_chart_factor=n)][:10]) for n in (2, 3, 4, 7, 9, 10, 12, 16, 20, 24, 27, 30, 40, 45, 60)}
    chart1d = safe(lambda: utils.get_house_planet_list_from_planet_positions(pp))
    def av():
        import copy; a = copy.deepcopy(ashtakavarga.get_ashtaka_varga(chart1d)); s = ashtakavarga.sodhaya_pindas(copy.deepcopy(a[0]), chart1d)
        return dict(bav=a[0], sav=a[1], pinda=s)
    r["av"] = safe(av)
    r["shadbala"] = safe(lambda: strength.shad_bala(jd, pl))
    for k in ("sthana", "kaala", "uchcha", "sapthavargaja", "ojayugama", "kendra", "dreshkon", "nathonnath", "paksha", "tribhaga", "abda", "masa", "vaara", "hora", "ayana", "cheshta_bala_new", "cheshta", "drik", "dig"):
        name = "_" + (k if "bala" in k else k + "_bala"); f = getattr(strength, name)
        def run():
            for args in ((jd, pl), (pp,), (pp, charts.divisional_chart(jd, pl, divisional_chart_factor=9))):
                try: return [round(float(x), 3) for x in f(*args)]
                except TypeError: continue
            return "ERR signature"
        r.setdefault("parts", {})[k] = safe(run)
    r["vim"] = safe(lambda: [[k, v] for k, v in vimsottari.vimsottari_mahadasa(jd, pl).items()])
    r["yogini"] = safe(lambda: yogini.get_dhasa_antardhasa(dob, tob, pl, dhasa_level_index=1)[:9])
    r["ashtottari"] = safe(lambda: ashtottari.get_dhasa_antardhasa(dob, tob, pl, dhasa_level_index=1)[:9])
    r["chara"] = {str(cm): safe(lambda: chara.get_dhasa_antardhasa(dob, tob, pl, chara_method=cm, dhasa_level_index=1)) for cm in (1, 2)}
    r["arudha"] = safe(lambda: arudhas.bhava_arudhas_from_planet_positions(pp))
    r["karaka"] = safe(lambda: house.chara_karakas(pp))
    r["tithi"] = safe(lambda: list(drik.tithi(jd, pl))[:3]); r["nak"] = safe(lambda: list(drik.nakshatra(jd, pl))[:4])
    r["yoga"] = safe(lambda: list(drik.yogam(jd, pl))[:3]); r["sunrise"] = safe(lambda: drik.sunrise(jd, pl)[0])
    rows.append(r)
json.dump(dict(by="PyJHora 5.0.8.5, run as a black box", rows=rows), open(sys.argv[1], "w"), default=lambda o: float(o) if hasattr(o, "__float__") else str(o))
