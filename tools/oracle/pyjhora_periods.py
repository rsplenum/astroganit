"""Outside check for the planet and star period systems (src/deep/periods.ts).
PyJHora (AGPL) is run as a black box; its source is not read and nothing of it is shipped. Usage: python pyjhora_periods.py <out.json>
Every row is [lords, start in ms UT, years]. Years are mean sidereal ones unless the row says otherwise."""
import contextlib, importlib, inspect, io, json, os, sys, warnings
warnings.filterwarnings("ignore")
sys.path.insert(0, os.path.dirname(__file__))
with contextlib.redirect_stdout(io.StringIO()):
    import swisseph as swe
    from jhora import const
    from jhora.panchanga import drik
    from jhora.horoscope.chart import charts
    drik.set_ayanamsa_mode("LAHIRI")
from pyjhora_births import BIRTHS
G = "jhora.horoscope.dhasa.graha."
SIDEREAL = const.DHASA_YEAR_DURATION.MEAN_SIDEREAL_YEAR

def quiet(f):
    with contextlib.redirect_stdout(io.StringIO()): return f()
def module(k): return quiet(lambda: importlib.import_module({"panchasvara": "jhora.horoscope.dhasa.panchasvara", "kalachakra": "jhora.horoscope.dhasa.raasi.kalachakra"}.get(k, G + k)))
def plain(x):
    if isinstance(x, (tuple, list)): return [plain(a) for a in x]
    return x if isinstance(x, (str, int, float, bool)) or x is None else float(x)

def rows(k, birth, level=1, keep=99, fn="get_dhasa_antardhasa", **kw):
    """One call; what the function cannot take is left out, and a refusal is recorded as text."""
    y, m, d, h, mi, lat, lon, tz = birth
    f = getattr(module(k), fn)
    known = inspect.signature(f).parameters
    for name, v in (("dhasa_duration_type", SIDEREAL), ("round_duration", False), ("from_birth", False)):
        if name in known: kw.setdefault(name, v)
    try: r = quiet(lambda: f(drik.Date(y, m, d), (h, mi, 0), drik.Place("x", lat, lon, tz), dhasa_level_index=level, **kw))
    except Exception as e: return "ERR " + type(e).__name__ + " " + str(e)[:120]
    if isinstance(r, tuple) or (len(r) == 2 and isinstance(r[1], list) and r[1] and isinstance(r[1][0], (list, tuple)) and len(r[1][0]) == 3): r = r[1]
    out = []
    for lords, (yy, mm, dd, hh), years in r[:keep]:
        lords = plain(lords)
        out.append([lords if isinstance(lords, list) else [lords], round((swe.julday(yy, mm, dd, hh) - tz / 24 - 2440587.5) * 86400000), round(float(years), 5)])
    return out

def checks(birth):
    y, m, d, h, mi, lat, lon, tz = birth
    pp = quiet(lambda: charts.rasi_chart(swe.julday(y, m, d, h + mi / 60), drik.Place("x", lat, lon, tz)))
    out = {}
    for k in ("ashtottari", "shastihayani"):
        f = module(k).applicability_check
        try: out[k] = plain(quiet(lambda: f(pp)))
        except Exception as e: out[k] = "ERR " + str(e)[:80]
    return out

out = []
for n, b in enumerate(BIRTHS):
    r = dict(birth=list(b), applies=checks(b))
    r["vimshottari"] = {"Mo": rows("vimsottari", b)}
    for s in ("L", 0, 2, 7): r["vimshottari"]["As" if s == "L" else str(s)] = rows("vimsottari", b, keep=2, dhasa_starting_planet=s)
    for s in (4, 5, 8): r["vimshottari"]["star" + str(s)] = rows("vimsottari", b, keep=2, star_position_from_moon=s)
    r["vimshottari"]["tribhagi"] = rows("vimsottari", b, keep=12, use_tribhagi_variation=True)
    r["rashiBhukta"] = rows("vimsottari", b, 2, 24, use_rasi_bhukthi_variation=True)
    r["years"] = {t.name: [x[1] for x in rows("vimsottari", b, dhasa_duration_type=t)] for t in const.DHASA_YEAR_DURATION}
    if n < 2: r["order"] = {str(o): rows("vimsottari", b, 2, 18, antardhasa_option=o) for o in range(1, 7)}
    r["ashtottari"] = {"ardra": rows("ashtottari", b, 2, 16, antardhasa_option=1), "krittika": rows("ashtottari", b, 1, 8, seed_star=3)}
    r["yogini"] = rows("yogini", b, 1, 9)
    r["yoginiLagna"] = rows("yogini", b, 1, 2, dhasa_starting_planet="L")
    r["shodashottariLagna"] = rows("shodasottari", b, 1, 2, dhasa_starting_planet="L")
    for k in ("shastihayani", "tithi_ashtottari", "tithi_yogini", "yoga_vimsottari", "karana_chathuraaseethi_sama", "buddhi_gathi", "kaala", "naisargika", "moola", "karaka", "karaka_kendradhi", "rashmi", "ashtaka_varga"): r[k] = rows(k, b, 1, 18)
    r["saptharishi_nakshathra"] = rows("saptharishi_nakshathra", b, 2, 11)
    r["tara"] = {str(t): rows("tara", b, 1, 9, dhasa_method=t) for t in (1, 2)}
    r["panchasvara"] = {str(t): rows("panchasvara", b, 1, 5, **({} if t == 1 else {"dhasa_method": t})) for t in (1, 2)}
    r["ayus"] = {t: {"base": rows("aayu", b, fn=f, apply_haranas=False)} for t, f in (("pinda", "pindayu_dhasa_bhukthi"), ("nisarga", "nisargayu_dhasa_bhukthi"), ("amsha", "amsayu_dhasa_bhukthi"))}
    r["kalachakra"] = {t.name: {"maha": rows("kalachakra", b, 1, 14, dhasa_method=t), "antara": [x[0][1] for x in rows("kalachakra", b, 2, 45, dhasa_method=t)]} for t in const.KALACHAKRA_TYPE}
    out.append(r)

# One Moon in every pada of the zodiac: its nine signs, as the sub-periods of the first period in the pada-by-pada school.
padas, step = {}, 0
while len(padas) < 108 and step < 400:
    jd = swe.julday(2000, 1, 1, 0) + step / 8; step += 1
    y, m, d, h = swe.revjul(jd); b = (y, m, d, int(h), int(round((h % 1) * 60)), 28.6, 77.2, 5.5)
    moon = quiet(lambda: charts.rasi_chart(jd, drik.Place("x", 28.6, 77.2, 5.5)))[2][1]; lon = moon[0] * 30 + moon[1]; p = int(lon / (10 / 3))
    if p in padas or not 0.05 < (lon / (10 / 3)) % 1 < 0.95: continue
    x = rows("kalachakra", b, 2, 9, dhasa_method=const.KALACHAKRA_TYPE.RAGHAVACHARYA)
    padas[p] = x if isinstance(x, str) else [a[0][1] for a in x]
ty, yv, kc = module("tithi_yogini"), module("yoga_vimsottari"), module("karana_chathuraaseethi_sama")
json.dump(dict(by="PyJHora 5.0.8.5, run as a black box", rows=out, padas=[padas.get(i) for i in range(108)],
    tithi=[plain(ty.yogini_adhipathi(i))[0] for i in range(1, 31)], yoga=[plain(yv.vimsottari_adhipathi(i))[0] for i in range(1, 28)]), open(sys.argv[1], "w"), separators=(",", ":"))
