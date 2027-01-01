"""Outside check for the sign (rashi) based period systems and the strength rules behind them.
PyJHora (AGPL) is run as a black box; its source is not copied and nothing of it is shipped.
Usage: python pyjhora_sign_periods.py <out.json>
Each system is kept as "sign:years:order" per period, where order is the twelve sub-period signs as letters a (Aries) to l (Pisces)."""
import contextlib, importlib, io, json, os, sys, warnings
warnings.filterwarnings("ignore")
sys.path.insert(0, os.path.dirname(__file__))
with contextlib.redirect_stdout(io.StringIO()):
    import swisseph as swe
    from jhora import const
    from jhora.panchanga import drik
    from jhora.horoscope.chart import charts, house
    from jhora.horoscope.dhasa import sudharsana_chakra
    from jhora.horoscope.dhasa.graha import moola
from pyjhora_births import BIRTHS

EXTRA = [(1996, 12, 7, 10, 34, 13.0878, 80.2785, 5.5)]  # the chart that PyJHora's own published test lists use
R = "jhora.horoscope.dhasa.raasi."
V = {k: importlib.import_module(R + k) for k in ("brahma chakra chara chathurvidha_utthara drig karaka_kendraadhi lagna_kendraadhi lagnamsaka mandooka "
     "narayana navamsa nirayana padhanadhamsa paryaaya raashiyanka sandhya shoola sthira sudasa tara_lagna trikona varnada yogardha").split()}
def std(m, **k): return lambda a, n: V[m].get_dhasa_antardhasa(*a, dhasa_level_index=n, round_duration=False, **k)
def nar(f, **k): return lambda a, n: getattr(V["narayana"], f)(*a, dhasa_level_index=n, round_duration=False, **k)
S = {"brahma": std("brahma"), "chakra": std("chakra"), "sandhya": std("sandhya"), "panchaka": std("sandhya", use_pachaka_variation=True),
     "lagna-kendradi": std("lagna_kendraadhi"), "lagnamshaka": std("lagnamsaka"), "yogardha": std("yogardha"), "tara-lagna": std("tara_lagna"),
     "moola": lambda a, n: moola.get_dhasa_antardhasa(*a, dhasa_level_index=n, round_duration=False),
     "niryana-shula": std("nirayana"), "narayana": nar("narayana_dhasa_for_rasi_chart"), "narayana-rath": nar("narayana_dhasa_for_rasi_chart", dhasa_method=const.NARAYANA_OPTION.SANJAY_RATH)}
for m in const.CHARA_TYPE: S[f"chara-{m.value}"] = std("chara", chara_method=m)
for m in const.DRIG_TYPE: S[f"drig-{m.value}"] = std("drig", dhasa_method=m)
for m in const.MANDOOKA_TYPE: S[f"mandooka-{m.value}"] = std("mandooka", dhasa_method=m, divisional_chart_factor=11 if m.value == 1 else 1)
for m in const.PADHANADHAMSA_TYPE: S[f"padanathamsha-{m.value}"] = std("padhanadhamsa", dhasa_method=m)
for m in const.CHATHURVIDHA_METHOD if hasattr(const, "CHATHURVIDHA_METHOD") else [1, 2, 3, 4]: S[f"chaturvidha-{getattr(m, 'value', m)}"] = std("chathurvidha_utthara", dhasa_method=m)
for m in const.NAVAMSA_METHOD: S[f"navamsha-{m.value}"] = std("navamsa", dhasa_method=m, divisional_chart_factor=1)
for m in const.STHIRA_METHOD: S[f"sthira-{m.value}"] = std("sthira", dhasa_method=m)
for m in const.SUDASA_METHOD:
    for o in range(1, 6): S[f"sudasa-{m.value}-{o}"] = std("sudasa", dhasa_method=m, antardhasa_option=o)
for m in const.TRIKONA_METHOD: S[f"trikona-{m.value}"] = std("trikona", method=m)
for m in const.VARNADA_METHOD: S[f"varnada-{m.value}"] = std("varnada", varnada_method=m)
for m in (1, 2): S[f"rashiyanka-{m}"] = std("raashiyanka", dhasa_method=m)
for k in range(1, 9): S[f"karaka-kendradi-{k}"] = std("karaka_kendraadhi", karaka_index=k)
for h in range(1, 13): S[f"shula-{h}"] = std("shoola", house_index=h)
for n in (2, 3, 4, 7, 9, 10, 12, 16, 20, 24, 30, 40, 45, 60): S[f"narayana-d{n}"] = nar("narayana_dhasa_for_divisional_chart", divisional_chart_factor=n)
for n in (2, 3, 4, 6, 7, 9, 10, 12): S[f"paryaya-d{n}"] = std("paryaaya", divisional_chart_factor=n)
S["paryaya-tribhagi-d6"] = std("paryaaya", divisional_chart_factor=6, use_tribhagi_variation=True)

def safe(f):
    try:
        with contextlib.redirect_stdout(io.StringIO()): return f()
    except Exception as e: return "ERR " + type(e).__name__ + " " + str(e)[:160]
def rows(r):
    kind = None
    if isinstance(r, tuple) and len(r) == 2 and not isinstance(r[0], (list, tuple)): kind, r = r
    return kind, [(x[0] if isinstance(x[0], (list, tuple)) else (x[0],), float(x[-1])) for x in r]
def pack(f, a):
    kind, top = rows(f(a, 1)); _, sub = rows(f(a, 2)); out = []; i = 0
    for (s,), y in top:
        o = ""
        while i < len(sub) and sub[i][0][0] == s and len(o) < 12: o += "abcdefghijkl"[sub[i][0][1]]; i += 1
        out.append(f"{s}:{round(y, 4):g}:{o}")
    return (f"{kind}|" if kind is not None else "") + " ".join(out)
def spent(f, a):
    """Days from the start of the first period to birth, for the systems that open with a balance."""
    y, m, d, h = f(a, 1)[0][1]; (b, t, _) = a
    return round(swe.julday(b.year, b.month, b.day, t[0] + t[1] / 60) - swe.julday(y, m, d, h), 2)
def strengths(pp):
    st = "".join("1" if house.stronger_rasi_from_planet_positions(pp, a, b) == a else "0" for a in range(12) for b in range(a + 1, 12))
    return dict(signs=st, mars_ketu=house.stronger_planet_from_planet_positions(pp, 2, 8), saturn_rahu=house.stronger_planet_from_planet_positions(pp, 6, 7))
with contextlib.redirect_stdout(io.StringIO()): drik.set_ayanamsa_mode("LAHIRI")
out = []
for y, m, d, h, mi, lat, lon, tz in BIRTHS + EXTRA:
    jd = swe.julday(y, m, d, h + mi / 60); pl = drik.Place("x", lat, lon, tz); a = (drik.Date(y, m, d), (h, mi, 0), pl)
    pp = safe(lambda: charts.rasi_chart(jd, pl))
    r = dict(birth=[y, m, d, h, mi, lat, lon, tz], lons=[round(p[1][0] * 30 + p[1][1], 5) for p in pp[:10]])
    r["strength"] = {n: safe(lambda: strengths(pp if n == 1 else charts.divisional_chart(jd, pl, divisional_chart_factor=n))) for n in (1, 9, 10)}
    r["finders"] = dict(brahma=safe(lambda: house.brahma(pp)), rudra=safe(lambda: house.rudra(pp)), maheshwara=safe(lambda: house.maheshwara_from_planet_positions(pp)),
                        trishula=safe(lambda: house.trishoola_rasis(pp)), varnada=safe(lambda: {v.value: [charts.varnada_lagna(*a, house_index=k, varnada_method=v)[0] for k in range(1, 13)] for v in const.VARNADA_METHOD}))
    r["systems"] = {k: safe(lambda: pack(f, a)) for k, f in S.items()}
    r["spent"] = {k: safe(lambda: spent(S[k], a)) for k in ("sudasa-1-1", "sudasa-3-1")}
    r["sudarshana"] = safe(lambda: [[x[0] if not isinstance(x[0], tuple) else list(x[0]), float(x[-1])] for x in sudharsana_chakra.get_dhasa_antardhasa(*a, dhasa_level_index=1, dhasa_cycles=1)[:12]])
    out.append(r)
json.dump(dict(by="PyJHora 5.0.8.5, run as a black box", rows=out), open(sys.argv[1], "w"), default=lambda o: float(o) if hasattr(o, "__float__") else str(o))
