"""Outside check for kp-deep, nadi, prashna and pakshi. PyJHora (AGPL) is run as a black box, its source is not read and nothing of it is
shipped; Swiss Ephemeris gives independent Placidus cusps. Only answers are written. Usage: python pyjhora_kp.py <out.json>"""
import json, sys, os, io, warnings, contextlib
warnings.filterwarnings("ignore"); sys.path.insert(0, os.path.dirname(__file__))
with contextlib.redirect_stdout(io.StringIO()):
    import swisseph as swe
    from jhora import utils, const
    from jhora.panchanga import drik, pancha_paksha as pp
    from jhora.horoscope.chart import charts, sphuta
from pyjhora_births import BIRTHS
def q(f):
    with contextlib.redirect_stdout(io.StringIO()): return f()
def safe(f):
    try: return q(f)
    except Exception as e: return "ERR " + type(e).__name__
out = dict(by="PyJHora 5.0.8.5 and Swiss Ephemeris (Moshier), run as black boxes")
# [number, sign, star, sub, sub-sub, 4th, 5th, 6th] for longitudes spread over the circle by the golden angle.
lons = [round((k * 137.50776405) % 360, 6) for k in range(1, 361)]
out["lords"] = [[x] + list(list(q(lambda: utils.kp_lords_for_longitude(0, x, True, True, 5)).values())[0]) for x in lons]
out["table249"] = [[v[0]] + [round(x, 6) for x in v[2:4]] + list(v[4:]) for _, v in sorted(const.prasna_kp_249_dict.items())]
out["rasi108"] = [q(lambda: utils.get_prasna_lagna_108_for_rasi_chart(k)) for k in range(1, 109)]
out["navamsa108"] = [q(lambda: utils.get_prasna_lagna_108_for_navamsa(k)) for k in range(1, 109)]
out["nadiRasi"] = [q(lambda: utils.get_prasna_lagna_nadi_for_rasi_chart(k)) for k in range(1, 1801, 37)]
out["nadiEdges"] = [round(float(x), 7) for x in q(charts._chandra_kala_nadi_boundaries)]
# Birds: fifty rows per paksha(1 bright, 2 dark)-weekday(1 Sunday)-bird(1 vulture): [day or night, main act, bird, its act, length, relation].
out["birthBird"] = [[int(q(lambda: pp._get_birth_bird_from_nakshathra(s, p))) for s in range(1, 28)] for p in (1, 2)]
out["birds"] = {f"{p}-{w}-{b}": [[r[2], r[4], r[5], r[6], round(r[7], 4), r[8]] for r in q(lambda: pp.get_matching_pancha_pakshi_data_from_db(b, w, p))]
                for p in (1, 2) for w in range(1, 8) for b in range(1, 6)}
rows = []
for y, m, d, h, mi, lat, lon, tz in BIRTHS:
    jd = swe.julday(y, m, d, h + mi / 60 - tz); r = dict(birth=[y, m, d, h, mi, lat, lon, tz])
    for name, mode in (("old", 5), ("new", 45)):
        swe.set_sid_mode(mode); r[name] = dict(ayan=swe.get_ayanamsa_ex_ut(jd, swe.FLG_MOSEPH | swe.FLG_NONUT)[1], cusps=list(swe.houses_ex(jd, lat, lon, b"P", swe.FLG_SIDEREAL)[0]))
    # Cusps of a horary number: turn the meridian until Swiss Ephemeris puts the number's first degree on the ascendant.
    eps, _, dpsi = swe.calc_ut(jd, swe.ECL_NUT, swe.FLG_MOSEPH)[0][:3]; r["horary"] = []
    for n in (1, 70, 137, 211):
        want = (const.prasna_kp_249_dict[n][0] * 30 + const.prasna_kp_249_dict[n][2] + r["old"]["ayan"] + dpsi) % 360
        off = lambda a: (swe.houses_armc(a % 360, lat, eps, b"P")[1][0] - want + 180) % 360 - 180
        lo = min(range(0, 360), key=lambda a: abs(off(a))) - 2.0; hi = lo + 4
        for _ in range(60): mid = (lo + hi) / 2; lo, hi = (mid, hi) if off(mid) < 0 else (lo, mid)
        r["horary"].append([n, [round((x - dpsi - r["old"]["ayan"]) % 360, 6) for x in swe.houses_armc(lo % 360, lat, eps, b"P")[0]]])
    q(lambda: drik.set_ayanamsa_mode("LAHIRI"))
    pl = drik.Place("x", lat, lon, tz); dob = drik.Date(y, m, d); tob = (h, mi, 0)
    r["sphuta"] = {k: safe(lambda: [float(v) for v in getattr(sphuta, k + "_sphuta")(dob, tob, pl)][:2]) for k in ("tri", "chatur", "pancha", "prana", "deha", "mrityu")}
    r["bhrigu"] = safe(lambda: [float(v) for v in drik.bhrigu_bindhu_lagna(swe.julday(y, m, d, h + mi / 60), pl)][:2])
    rows.append(r)
out["rows"] = rows
json.dump(out, open(sys.argv[1], "w"), default=lambda o: float(o) if hasattr(o, "__float__") else str(o), separators=(",", ":"))
