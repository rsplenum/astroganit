"""Outside check for the deeper tables (upagrahas, special ascendants, vimsopaka, sahams, conditional dashas, extra vargas).
PyJHora (AGPL) is run as a black box; its source is not read and nothing of it is shipped. Usage: python pyjhora_depth.py <out.json>"""
import json, sys, warnings, io, contextlib
warnings.filterwarnings("ignore")
import importlib, os
sys.path.insert(0, os.path.dirname(__file__))
with contextlib.redirect_stdout(io.StringIO()):
    import swisseph as swe
    from jhora.panchanga import drik
    from jhora.horoscope.chart import charts
    from jhora.horoscope.transit import saham
D = "jhora.horoscope.dhasa.graha."
from pyjhora_births import BIRTHS
def safe(f):
    try:
        with contextlib.redirect_stdout(io.StringIO()): return f()
    except Exception as e: return "ERR " + type(e).__name__ + " " + str(e)[:160]
with contextlib.redirect_stdout(io.StringIO()): drik.set_ayanamsa_mode("LAHIRI")
rows = []
for y, m, d, h, mi, lat, lon, tz in BIRTHS:
    jd = swe.julday(y, m, d, h + mi / 60); pl = drik.Place("x", lat, lon, tz); dob = drik.Date(y, m, d); tob = (h, mi, 0)
    pp = safe(lambda: charts.rasi_chart(jd, pl)); sun = pp[1][1][0] * 30 + pp[1][1][1]
    r = dict(birth=[y, m, d, h, mi, lat, lon, tz])
    r["vargas"] = {n: safe(lambda: [p[1][0] for p in charts.divisional_chart(jd, pl, divisional_chart_factor=n)][:10]) for n in (5, 6, 8, 11, 81, 108, 144)}
    r["lagnas"] = {k: safe(lambda: getattr(drik, k + "_lagna")(jd, pl)[:2]) for k in ("sree", "indu", "pranapada", "bhava", "hora", "ghati")}
    r["solar"] = {k: safe(lambda: drik.solar_upagraha_longitudes(sun, k)[:2]) for k in ("dhuma", "vyatipaata", "parivesha", "indrachaapa", "upakethu")}
    r["day"] = {k: safe(lambda: getattr(drik, k + "_longitude")(dob, tob, pl)[:2]) for k in ("gulika", "maandi")}
    r["vimsopaka"] = {k: safe(lambda: [[p, v] for p, v in getattr(charts, "vimsopaka_" + k + "_of_planets")(jd, pl).items()]) for k in ("shadvarga", "sapthavarga", "dhasavarga", "shodhasavarga")}
    r["saham"] = {f[:-6]: safe(lambda: float(getattr(saham, f)(jd, pl))) for f in dir(saham) if f.endswith("_saham")}
    r["dasha"] = {}
    for k in ("shodasottari", "dwadasottari", "panchottari", "sataatbika", "chathuraaseethi_sama", "dwisaptati", "shastihayani", "shattrimsa_sama"):
        mod = importlib.import_module(D + k)
        r["dasha"][k] = safe(lambda: mod.get_dhasa_antardhasa(dob, tob, pl, dhasa_level_index=1)[:9])
    rows.append(r)
json.dump(dict(by="PyJHora 5.0.8.5, run as a black box", rows=rows), open(sys.argv[1], "w"), default=lambda o: float(o) if hasattr(o, "__float__") else str(o))
