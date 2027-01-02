"""Outside check for the annual (Tajika) charts, sahams and every kind of return.
Instants come from Swiss Ephemeris; strengths, year lord, yogas, sahams and year dashas from PyJHora, each run as a black box
(AGPL: source not read, nothing of either is shipped). Every instant is a Julian day in TT, so that a different guess of Delta T for
years to come does not count as a difference. Usage: python pyjhora_tajika.py <dir with .se1 files> <deep-tajika.json> <deep-returns.json>"""
import contextlib, io, json, os, sys, warnings
warnings.filterwarnings("ignore")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
with contextlib.redirect_stdout(io.StringIO()):
    import swisseph as swe
    from jhora.panchanga import drik, vratha
    from jhora.horoscope.chart import charts, strength
    from jhora.horoscope.transit import saham, tajaka, tajaka_yoga
    from jhora.horoscope.dhasa.annual import mudda, patyayini
    from jhora.horoscope.dhasa.raasi import narayana
    drik.set_ayanamsa_mode("LAHIRI")
from pyjhora_births import BIRTHS
tajaka_yoga.charts = charts  # the module calls it without importing it
F = swe.FLG_SWIEPH | swe.FLG_SIDEREAL | swe.FLG_SPEED | swe.FLG_NOGDEFL
BODY = dict(Su=0, Mo=1, Me=2, Ve=3, Ma=4, Ju=5, Sa=6)

def safe(f):
    try:
        with contextlib.redirect_stdout(io.StringIO()): return f()
    except Exception as e: return "ERR " + type(e).__name__ + " " + str(e)[:120]
def lon(g, jd):
    swe.set_ephe_path(sys.argv[1]); swe.set_sid_mode(swe.SIDM_LAHIRI)
    x, fl = swe.calc_ut(jd, BODY[g], F)
    assert fl & swe.FLG_SWIEPH, "Swiss Ephemeris files not found"
    return x[0]
wrap = lambda x: (x + 180) % 360 - 180
def hit(f, target, a, b, step):
    """Every time f passes target between a and b (f in degrees, continuous apart from the turn)."""
    out, t, e = [], a, wrap(f(a) - target)
    while t < b:
        u = min(t + step, b); g = wrap(f(u) - target)
        if e * g <= 0 and abs(e) < 90 and abs(g) < 90 and e != g:
            lo, hi, s = t, u, 1 if g > e else -1
            for _ in range(60):
                m = (lo + hi) / 2
                if wrap(f(m) - target) * s < 0: lo = m
                else: hi = m
            out.append((lo + hi) / 2)
        t, e = u, g
    return out
tt = lambda jd: round(jd + swe.deltat(jd), 7)
def civil(jd):  # PyJHora wants the clock of the place, to the second
    y, m, d, h = swe.revjul(jd); s = round(h * 3600); return drik.Date(y, m, d), (s // 3600, s // 60 % 60, s % 60)

tj, rt = [], []
for y, m, d, h, mi, la, lo, tz in BIRTHS:
    jdl = swe.julday(y, m, d, h + mi / 60); jd0 = jdl - tz / 24; pl = drik.Place("x", la, lo, tz); dob = drik.Date(y, m, d); tob = (h, mi, 0)
    sun0, moon0 = lon("Su", jd0), lon("Mo", jd0)
    row = dict(birth=[y, m, d, h, mi, la, lo, tz], years=[])
    row["saham"] = {f[:-6]: safe(lambda: float(getattr(saham, f)(jdl, pl))) for f in dir(saham) if f.endswith("_saham")}
    for age in (1, 24, 37, 48):
        at = hit(lambda t: lon("Su", t), sun0, jd0 + age * 365.25636 - 3, jd0 + age * 365.25636 + 3, 1)[0]
        here = at + tz / 24; ymd, hms = civil(here); pp = safe(lambda: charts.rasi_chart(here, pl))
        r = dict(age=age, tt=tt(at), positions=[[p, round(s * 30 + x, 6)] for p, (s, x) in pp])
        r["pancha"] = safe(lambda: [strength.pancha_vargeeya_bala(here, pl)[i] for i in range(7)])
        r["dwadasha"] = safe(lambda: [strength.dwadhasa_vargeeya_bala(here, pl)[i] for i in range(7)])
        r["harsha"] = safe(lambda: [strength.harsha_bala(ymd, hms, pl)[i] for i in range(7)])
        r["lord"] = safe(lambda: tajaka.lord_of_the_year(jdl, pl, age + 1))
        r["yogas"] = {k: safe(lambda: getattr(tajaka_yoga, f)(pp)) for k, f in dict(ithasala="get_ithasala_yoga_planet_pairs", eesarpha="get_eesarpha_yoga_planet_pairs",
            nakta="get_nakta_yoga_planet_triples", yamaya="get_yamaya_yoga_planet_triples", manahoo="get_manahoo_yoga_planet_pairs", kamboola="get_kamboola_yoga_planet_pairs", radda="get_radda_yoga_planet_pairs").items()}
        v = safe(lambda: mudda.mudda_dhasa_bhukthi(dob, tob, pl, age + 1, dhasa_level_index=1))
        r["mudda"] = v if isinstance(v, str) else dict(lords=[x[0][0] for x in v], spent=round((at - swe.julday(*v[0][1]) + tz / 24) / (v[0][2] * 365.25), 5))
        r["patyayini"] = safe(lambda: [[x[0][0], round(x[2], 7)] for x in patyayini.get_dhasa_antardhasa(ymd, hms, pl, dhasa_level_index=1)])
        v = safe(lambda: narayana.varsha_narayana_dhasa_bhukthi(dob, tob, pl, years=age + 1, dhasa_level_index=2, round_duration=False))
        r["narayana"] = v if isinstance(v, str) else [[v[i][0][0], round(sum(x[2] for x in v[i:i + 12]) * 120, 3), v[i][0][1], v[i + 1][0][1]] for i in range(0, 288, 12)]  # sign, its years, first two sub-periods
        row["years"].append(r)
    row["tithi"] = [[a, safe(lambda: (lambda x: tt(swe.julday(x[0][0], x[0][1], x[0][2], x[1]) - tz / 24))(vratha.tithi_pravesha(dob, tob, pl, y + a)[0]))] for a in (1, 24, 30, 37, 48)]
    tj.append(row)
    # ---- returns, Swiss Ephemeris alone
    R = dict(birth=row["birth"])
    yr = lambda a: jd0 + a * 365.25636
    R["solar"] = [[a, k, hit(lambda t: lon("Su", t), (sun0 + k) % 360, yr(a) + k / 360 * 365.25636 - 4, yr(a) + k / 360 * 365.25636 + 4, 1)[0]] for a in (0, 30, 37) for k in (0, 1, 2.5, 30, 92.5, 150, 210.2083333333, 330) if a or k]
    elong = lambda t: (lon("Mo", t) - lon("Su", t)) % 360
    total = lambda t: (lon("Mo", t) + lon("Su", t)) % 360
    near = [x[2] for x in R["solar"] if x[0] in (30, 37) and x[1] == 0]
    R["birthTt"] = tt(jd0)
    R["tithi"] = [[tt(x) for x in hit(elong, elong(jd0), n - 45, n + 45, 1)] for n in near]
    R["yoga"] = [[tt(x) for x in hit(total, total(jd0), n - 45, n + 45, 1)] for n in near]
    R["moon"] = [[tt(x) for x in hit(lambda t: lon("Mo", t), moon0, n - 45, n + 45, 1)] for n in near]
    R["planet"] = {g: [tt(x) for x in hit(lambda t: lon(g, t), lon(g, jd0), jd0 + 100, jd0 + 100 + span, 2)] for g, span in dict(Me=800, Ve=900, Ma=1500, Ju=5200, Sa=11500).items()}
    R["solar"] = [[a, k, tt(x)] for a, k, x in R["solar"]]
    rt.append(R)
world = dict(ayanamsa=swe.get_ayanamsa_ex(2451545.0, swe.FLG_SWIEPH | swe.FLG_NONUT)[1], ingress={}, moons=[], meet=[])
for Y in (1950, 1999, 2026, 2060):
    a = swe.julday(Y, 1, 1, 0)
    world["ingress"][Y] = [[s, tt(hit(lambda t: lon("Su", t), s * 30, a, a + 365, 1)[0])] for s in range(12)]
a = swe.julday(2026, 1, 1, 0)
el = lambda t: (lon("Mo", t) - lon("Su", t)) % 360
world["moons"] = [["new", tt(x)] for x in hit(el, 0, a, a + 365, 1)] + [["full", tt(x)] for x in hit(el, 180, a, a + 365, 1)]
for p, q, ang, a, b in (("Ju", "Sa", 0, 2451179.5, 2459580.5), ("Ma", "Sa", 180, 2460000.5, 2463000.5), ("Me", "Ve", 0, 2460310.5, 2461041.5)):
    world["meet"].append([p, q, ang, a, b, [tt(x) for x in hit(lambda t: (lon(p, t) - lon(q, t)) % 360, ang, a, b, 1)]])
world["enter"] = [[g, size, k, a, [tt(x) for x in hit(lambda t: lon(g, t), k * size, a, a + span, 1)]] for g, size, k, a, span in
    (("Ju", 30, 2, 2460676.5, 500), ("Sa", 30, 11, 2460676.5, 900), ("Ma", 30, 3, 2460500.5, 400), ("Me", 360 / 27, 20, 2461041.5, 120), ("Ju", 30 / 9, 24, 2460676.5, 700))]
# Hadda table by asking who is strongest: a planet in its own hadda scores 15. One question for each degree.
def own(d):
    b = strength._hadda_bala([["L", (0, 0.0)]] + [[p, (d // 30, d % 30 + 0.5)] for p in range(9)])
    return [p for p in range(2, 7) if b[p] == 15]
hadda = safe(lambda: [own(d) for d in range(360)])
dump = lambda o, f, by: json.dump(dict(by=by, **o), open(f, "w"), separators=(",", ":"), default=lambda v: float(v) if hasattr(v, "__float__") else str(v))
dump(dict(hadda=hadda, rows=tj), sys.argv[2], "PyJHora 5.0.8.5, run as a black box, at instants found with Swiss Ephemeris")
dump(dict(rows=rt, world=world), sys.argv[3], "Swiss Ephemeris " + swe.version)
