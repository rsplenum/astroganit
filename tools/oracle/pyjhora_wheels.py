"""Outside checks for the wheels and the transits.

  deep-wheels.json   PyJHora (AGPL) run as a black box: its source is neither read nor shipped.
  deep-transit.json  Swiss Ephemeris instants found by dense sampling and halving (on purpose not the method our code uses),
                     and PyJHora's own sign-entry and conjunction finders.
Usage: python pyjhora_wheels.py <dir with .se1 files> <out dir>"""
import contextlib, io, json, os, sys, warnings
warnings.filterwarnings("ignore")
sys.path.insert(0, os.path.dirname(__file__))
import swisseph as swe
from pyjhora_births import BIRTHS

# ---- Swiss Ephemeris: when things happen ----
swe.set_ephe_path(sys.argv[1])
P = dict(Su=0, Mo=1, Ma=4, Me=2, Ju=5, Ve=3, Sa=6)
SID = swe.FLG_SWIEPH | swe.FLG_SIDEREAL | swe.FLG_SPEED | swe.FLG_NOGDEFL
TROP = swe.FLG_SWIEPH | swe.FLG_SPEED | swe.FLG_NOGDEFL | swe.FLG_NONUT
def pos(k, jd, f=SID):
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    x, fl = swe.calc_ut(jd, k, f)
    assert fl & swe.FLG_SWIEPH, fl
    return x
lon = lambda g, t: pos(P[g], t)[0] if g in P else (pos(swe.TRUE_NODE if g == "Rt" else swe.MEAN_NODE, t)[0])
vel = lambda g, t: pos(P[g], t, TROP)[3]
wrap = lambda x: (x + 180) % 360 - 180
def halve(f, a, b):
    fa = f(a)
    for _ in range(60):
        m = (a + b) / 2
        if b - a < 2e-9: break
        if (f(m) > 0) == (fa > 0): a = m
        else: b = m
    return (a + b) / 2
def entries(g, width, a, b, step):
    """Every time the planet passes an edge of equal cells: [jd, cell entered]."""
    out, t, n = [], a, int(lon(g, a) // width)
    while t < b:
        u = min(b, t + step); x = lon(g, u); m = int(x // width)
        if m != n:
            up = wrap(x - lon(g, t)) > 0; edge = (m if up else n) * width
            out.append([halve(lambda s: wrap(lon(g, s) - edge), t, u), m]); n = m
        t = u
    return out
def zeros(f, a, b, step):
    out, t, fa = [], a, f(a)
    while t < b:
        u = min(b, t + step); fb = f(u)
        if (fa > 0) != (fb > 0) and abs(fa - fb) < 180: out.append([halve(f, t, u), 1 if fb > 0 else -1])
        t, fa = u, fb
    return out
Y = 365.25
A, B = swe.julday(1995, 1, 1, 0), swe.julday(2007, 1, 1, 0)
sky = dict(span=[A, B], moonSpan=[A, A + 120])
sky["signs"] = {g: entries(g, 30, A, B, 0.25) for g in ("Su", "Ma", "Me", "Ju", "Ve", "Sa")}
sky["first"] = {g: int(lon(g, A) // 30) for g in sky["signs"]}
sky["stars"] = {g: entries(g, 360 / 27, A, B, 0.5) for g in ("Ju", "Sa")}
sky["padas"] = dict(Me=entries("Me", 30 / 9, A, A + 2 * Y, 0.05))
sky["moonStars"] = entries("Mo", 360 / 27, A, A + 120, 0.05)
sky["trueRahu"] = entries("Rt", 30, A, B, 0.02)
sky["stations"] = {g: zeros(lambda t: vel(g, t), A, B, 1) for g in ("Ma", "Me", "Ju", "Ve", "Sa")}
PAIRS = [("Ju", "Sa"), ("Ma", "Sa"), ("Me", "Ve"), ("Su", "Ju"), ("Ma", "Ju"), ("Ve", "Ma")]
sky["meet"] = {a + b: zeros(lambda t: wrap(lon(a, t) - lon(b, t)), A, B, 0.25) for a, b in PAIRS}
sky["oppose"] = {a + b: zeros(lambda t: wrap(lon(a, t) - lon(b, t) + 180), A, B, 0.25) for a, b in PAIRS if a + b not in ("MeVe",)}
def burnt(g, t):
    o = dict(Ma=(17, 17), Me=(14, 12), Ju=(11, 11), Ve=(10, 8), Sa=(15, 15))[g]
    return o[1 if vel(g, t) < 0 else 0] - abs(wrap(lon(g, t) - lon("Su", t)))
sky["combust"] = {g: zeros(lambda t: burnt(g, t), A, B, 0.1) for g in ("Ma", "Me", "Ju", "Ve", "Sa")}
# Sunrises for the day-bound conditions: limb with refraction, Delhi.
t, sky["sunrise"] = A, []
for i in range(40):
    t = swe.rise_trans(t, 0, swe.CALC_RISE, (77.209, 28.6139, 0), 1013.25, 15)[1][0]; sky["sunrise"].append(t); t += 0.5
# Saturn through a whole life, for the phases from a birth Moon.
sky["saturnLife"] = dict(span=[swe.julday(1972, 11, 3, 0), swe.julday(2072, 11, 3, 0)], signs=entries("Sa", 30, swe.julday(1972, 11, 3, 0), swe.julday(2072, 11, 3, 0), 1))

# ---- PyJHora ----
with contextlib.redirect_stdout(io.StringIO()):
    from jhora import const
    from jhora.panchanga import drik
    from jhora.horoscope.chart import charts
    from jhora.horoscope.dhasa import sudharsana_chakra as sud
    drik.set_ayanamsa_mode("LAHIRI")
def safe(f):
    try:
        with contextlib.redirect_stdout(io.StringIO()): return f()
    except Exception as e: return "ERR " + type(e).__name__ + " " + str(e)[:160]
pl0 = drik.Place("x", 28.6139, 77.209, 5.5)
jh = dict(entries=[], pairs=[])
for p in range(7):
    for y in (1996, 2003): jh["entries"].append([p, swe.julday(y, 3, 1, 12), safe(lambda: drik.next_planet_entry_date(p, swe.julday(y, 3, 1, 12), pl0))])
for p1, p2 in ((4, 6), (2, 6), (0, 4), (2, 4)):
    jh["pairs"].append([p1, p2, swe.julday(1999, 1, 1, 12), safe(lambda: drik.next_conjunction_of_planet_pair(swe.julday(1999, 1, 1, 12), pl0, p1, p2))])
sky["pyjhora"] = jh
dump = lambda o, f: json.dump(o, open(os.path.join(sys.argv[2], f), "w"), default=lambda o: float(o) if hasattr(o, "__float__") else str(o))
dump(dict(by="Swiss Ephemeris " + swe.version + "; PyJHora 5.0.8.5 as a black box", **sky), "deep-transit.json")

rows = []
for y, m, d, h, mi, lat, lo, tz in BIRTHS:
    jd = swe.julday(y, m, d, h + mi / 60); pl = drik.Place("x", lat, lo, tz)
    pp = safe(lambda: charts.rasi_chart(jd, pl))
    r = dict(birth=[y, m, d, h, mi, lat, lo, tz])
    r["at"] = [x[1][0] * 30 + x[1][1] for x in pp[:10]]
    r["latta"] = safe(lambda: charts.lattha_stars_planets(pp))
    r["tara"] = safe(lambda: charts.nava_thaara_for_all_planets(pp))
    r["special"] = safe(lambda: charts.special_thaara_for_all_planets(pp))
    r["combust"] = safe(lambda: charts.planets_in_combustion(pp))
    r["nakshatra"] = safe(lambda: drik.nakshatra(jd, pl)[:2])
    for k in ("disha_shool", "yogini_vaasa", "chandrabalam", "chandrashtama", "panchaka_rahitha", "vivaha_chakra_palan"): r[k] = safe(lambda: getattr(drik, k)(jd, pl))
    r["sudarshana"] = {n: safe(lambda: sud.sudharshana_chakra_chart(jd, pl, drik.Date(y, m, d), years_from_dob=n)) for n in (1, 5, 30)}
    rows.append(r)
dump(dict(by="PyJHora 5.0.8.5, run as a black box", kota=const.kota_chakra_star_placement_from_birth_star, pala=const.kota_paala_lord_for_star_paadha, special=const.special_thaara_map, names=const.special_thaara_names, rows=rows), "deep-wheels.json")
