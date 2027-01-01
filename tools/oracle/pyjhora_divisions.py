"""Outside check for src/deep/divisions.ts. PyJHora (AGPL) is run as a black box: every scheme of every division is probed with one made-up point in each part of each sign.
Nothing of its source is read or shipped. Usage: python pyjhora_divisions.py <out.json>"""
import contextlib, io, json, os, sys, warnings
warnings.filterwarnings("ignore"); sys.path.insert(0, os.path.dirname(__file__))
def quiet(f):
    with contextlib.redirect_stdout(io.StringIO()): return f()
with contextlib.redirect_stdout(io.StringIO()):
    import swisseph as swe
    from jhora.panchanga import drik
    from jhora.horoscope.chart import charts
    drik.set_ayanamsa_mode("LAHIRI")
from pyjhora_births import BIRTHS
D = "0123456789AB"
# The Kashinatha and Raman horas ask for the stronger of two lords of Scorpio and Aquarius; here Mars and Saturn have company and the nodes do not, so that the seven planets rule.
OTHERS = [[i, x] for i, x in enumerate([(4, 3.0), (0, 4.0), (0, 5.0), (6, 6.0), (6, 7.0), (0, 8.0), (6, 9.0), (8, 10.0), (2, 10.0)])]
def probe(f, cells):
    """One string of twelve-base digits per sign; `cells` points evenly spread in a sign."""
    out = []
    for s in range(12):
        row = ""
        for a in range(0, cells, 200):
            pts = [["L", (s, (k + 0.37) * 30 / cells)] for k in range(a, min(cells, a + 200))]
            row += "".join(D[quiet(lambda: f([x] + OTHERS))[0][1][0]] for x in pts) if cells == 2 else "".join(D[x[1][0]] for x in quiet(lambda: f(pts)))
        out.append(row)
    return out
METHODS = {2: 6, 3: 5, 4: 4, 5: 4, 6: 4, 7: 6, 8: 4, 9: 6, 10: 6, 11: 5, 12: 5, 16: 4, 20: 4, 24: 3, 27: 3, 30: 5, 40: 4, 45: 4, 60: 4, 81: 4, 108: 4, 144: 4, 150: 8}
grids = {f"{n}/{m}": probe(lambda p: charts.divisional_positions_from_rasi_positions(p, n, m), 300 if (n, m) == (150, 2) else n) for n, c in METHODS.items() for m in range(1, c + 1)}
custom = {f"{n}/{b}/{m}/{int(e)}": probe(lambda p: charts.custom_divisional_chart(p, n, chart_method=m, base_rasi=b, count_from_end_of_sign=e), n) for n in (13, 20) for b in (0, 1) for m in range(10) for e in (False, True) if not (e and n == 20)}  # for D20 their "count from the end" starts at neither end of the sign, and their own note doubts it
mixed = {f"{a}/{b}": probe(lambda p: charts.mixed_chart_from_rasi_positions(p, a, 1, b, 1), a * b) for a, b in ((9, 9), (9, 12), (12, 9), (3, 4), (10, 7), (9, 3), (4, 10))}
def order(r): return list(r.values())[0] if isinstance(r, dict) else r
rulers = {n: [[order(quiet(lambda: charts.amsa_rulers([["L", (s, (k + 0.37) * 30 / n)]], n))) for k in range(n)] for s in range(12)] for n in (2, 3, 4, 7, 9, 10, 12, 16, 20, 24, 27, 30, 45, 60, 150)}
nadi = [[x, int(quiet(lambda: charts._non_uniform_d150_index_and_longitude(x))[0])] for x in [(k + 0.37) * 360 / 1999 for k in range(1999)]]
rows = []
for y, m, d, h, mi, lat, lon, tz in BIRTHS:
    jd = swe.julday(y, m, d, h + mi / 60); pl = drik.Place("x", lat, lon, tz); pp = quiet(lambda: charts.rasi_chart(jd, pl)); g = pp[:10]
    at = lambda q: [round(x[1][0] * 30 + x[1][1], 7) for x in q][:10]
    d9 = quiet(lambda: charts.divisional_positions_from_rasi_positions(g, 9, 1))
    d3 = {k: quiet(lambda: charts.divisional_positions_from_rasi_positions(g, 3, k)) for k in (1, 2, 3, 4)}
    rows.append(dict(birth=[y, m, d, h, mi, lat, lon, tz], rasi=at(g), charts={n: at(quiet(lambda: charts.divisional_positions_from_rasi_positions(g, n, 1))) for n in METHODS if n != 2},
        navamsa64={str(k): v[0] for k, v in quiet(lambda: charts.get_64th_navamsa(d9)).items()}, decanate22={k: {str(a): b[0] for a, b in quiet(lambda: charts.get_22nd_drekkana(v)).items()} for k, v in d3.items()},
        pushkara=quiet(lambda: charts.planets_in_pushkara_navamsa_bhaga(g)),
        good={k: [[int(a), b] for a, b in quiet(lambda: getattr(charts, f"vaiseshikamsa_{k}_of_planets")(jd, pl)).items()] for k in ("shadvarga", "sapthavarga", "dhasavarga", "shodhasavarga")}))
json.dump(dict(by="PyJHora 5.0.8.5, run as a black box", grids=grids, custom=custom, mixed=mixed, rulers=rulers, nadi=nadi, rows=rows), open(sys.argv[1], "w"), separators=(",", ":"), default=lambda o: float(o) if hasattr(o, "__float__") else str(o))
