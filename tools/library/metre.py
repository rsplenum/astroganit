"""Scan a Sanskrit verse. A verse that fits a known metre has every vowel length right,
so a verse read from an old print that does not scan is marked as unsure."""
import re
VOW = "अआइईउऊऋॠऌएऐओऔ"; LONG = set("आईऊॠएऐओऔािीूॄेैोौ") - {"ि"}
SIGN = "ािीुूृॄॢेैोौ"; CONS = set("कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहळ")

def syllables(s):
    """L or G for each syllable of a run of text."""
    s = re.sub(r"[^\u0900-\u0963]", "", s)
    out = []; i = 0; n = len(s)
    while i < n:
        c = s[i]
        if c in VOW:
            out.append(["G" if c in LONG else "L", i]); i += 1
        elif c in CONS:
            j = i + 1; k = 1
            while j < n and s[j] == "्":
                if j + 1 < n and s[j + 1] in CONS: j += 2; k += 1
                else: j += 1; break
            if s[j - 1] == "्":  # a consonant with no vowel closes the syllable before it
                if out: out[-1][0] = "G"
                i = j; continue
            if k > 1 and out: out[-1][0] = "G"
            v = s[j] if j < n and s[j] in SIGN else ""
            if v: j += 1
            out.append(["G" if v in LONG and v else "L", i]); i = j
        elif c in "ंः":
            if out: out[-1][0] = "G"
            i += 1
        else: i += 1
    return "".join(x[0] for x in out)

# g = long, l = short, x = either; each name is one quarter.
EVEN = {
 "indravajra": "xglggllglgx", "indravamsha": "xglggllglglx", "shalini": "ggggglgglgx", "rathoddhata": "glglllglglx", "svagata": "glglllgllgx",
 "dodhaka": "gllgllgllgx", "drutavilambita": "lllgllgllglx", "totaka": "llgllgllgllx", "bhujangaprayata": "lgglgglgglgx",
 "sragvini": "glgglgglgglx", "praharshini": "ggglllllglglgx", "manjubhashini": "llglglllglglgx", "mattamayura": "gggggllggllgx",
 "vasantatilaka": "gglglllgllglgx", "malini": "llllllggglgglgx", "shikharini": "lggggglllllgglllx", "prithvi": "lglllglglllgllgglx"[:0] or "lglllglglllglgglx",
 "mandakranta": "gggglllllgglgglgx", "harini": "lllllgggggglgllglx"[:0] or "lllllggggglgllglx", "shardula": "ggglllglglllggglgglx"[:0] or "ggglllglglllgggllglx"[:0] or "ggglllglglll" "ggg" "lggl" "x"[:0],
 "sragdhara": "gggglgglllllllgglgglggx"[:0], "rucira": "lglgllllglglx", "vaishvadevi": "", "pramitakshara": "llglgllllgllgx"[:0] or "llglglllgllx",
 "jaloddhata": "lgllllglgllx"[:0], "upasthita": "gllglllglgx"[:0], "tunaka": "glglglglglglglx", "narkutaka": "lllllglglllglllgx"[:0],
 "kusumavicitra": "lllllgglllllgx"[:0], "pramanika": "lglglglx", "samanika": "glglglgx", "vidyunmala": "gggggggx", "campakamala": "gllggglllgx"[:0] or "gllgggllgx",
 "manigunanikara": "llllllllllllllx", "pancacamara": "lglglglglglglglx", "bhramaravilasita": "gggglllllgx"[:0] or "ggggllllllx"[:0] or "gggglllllgx",
}
EVEN["shardula"] = "ggglllglglllggglgglx"[:0] + "ggg" + "llg" + "lgl" + "llg" + "ggl" + "ggl" + "x"
EVEN["sragdhara"] = "ggg" + "glg" + "gll" + "lll" + "lgg" + "lgg" + "lgx"
EVEN["vaishvadevi"] = "ggg" + "ggg" + "lgg" + "lgx"
EVEN["narkutaka"] = "lll" + "lgl" + "gll" + "lgl" + "lgl" + "lx"
EVEN["jaloddhata"] = "lgl" + "llg" + "lgl" + "llx"
EVEN = {k: v for k, v in EVEN.items() if v}
HALF = {"pushpitagra": ("llllllglglgx", "llllgllglglgx"), "viyogini": ("llgllglglx", "llggllglglx"), "aparavaktra": ("llllllglglx", "llllgllglglx"),
        "malabharini": ("llgllgglglgx"[:0] or "llgllglglgx", "llggllglglgx"), "vegavati": ("llgllgllgx", "gllgllgllgx"), "harinapluta": ("llgllgllglx", "lllgllgllglx"),
        "vaitaliya": ("llgllglglx", "llggllglglx")}

def fit(p, s): return len(p) == len(s) and all(a == "x" or a.upper() == b for a, b in zip(p, s))
def matras(s): return sum(2 if c == "G" else 1 for c in s)

def feet(s, sixth):
    """Cut half an arya into feet of four measures. sixth: "j" for the long half (30), "l" for the short half (27), "" for eight full feet (32)."""
    i = f = 0; n = len(s)
    while i < n:
        f += 1
        if f == 6 and sixth == "l":
            if s[i] != "L": return False
            i += 1; continue
        if f == 8 and sixth: return i == n - 1
        t = 0; j = i
        while j < n and t < 4: t += 2 if s[j] == "G" else 1; j += 1
        if t != 4 and not (f == 8 and not sixth and j == n and t == 3): return False
        g = s[i:j]
        if f % 2 and g == "LGL": return False
        if f == 6 and sixth == "j" and g not in ("LGL", "LLLL"): return False
        i = j
    return f == 8

def arya(s):
    """Two halves, each of seven and a half feet; the sixth foot tells the long half from the short one."""
    for i in range(12, len(s) - 9):
        a, b = s[:i], s[i:]
        if 25 <= matras(a) <= 32 and ((feet(a, "j") or feet(a, "l")) and (feet(b, "j") or feet(b, "l")) or feet(a, "") and feet(b, "")): return True
    return False

def anushtubh(s):
    """Quarters of eight: fifth short, sixth long in 2 and 4, seventh short there; the odd ones are freer."""
    if len(s) % 16: return False
    for i in range(0, len(s), 16):
        b = s[i + 8:i + 16]
        if b[4:7] != "LGL": return False
        if s[i + 1:i + 3] == "LL" or b[1:3] == "LL": return False
    return True

def metre(text):
    """Name of the metre, or "" when the verse does not scan. Takes one to three couplets, or a half verse."""
    s = syllables(text); n = len(s)
    if not n: return ""
    for k in (4, 2, 6, 8, 3, 1):
        if n % k: continue
        q = [s[i:i + n // k] for i in range(0, n, n // k)]
        for m, p in EVEN.items():
            if all(fit(p, x) for x in q): return m
        if len(q[0]) in (11, 12) and all(fit(EVEN["indravajra"], x) or fit(EVEN["indravamsha"], x) for x in q): return "upajati"
    for h in (2, 1, 3):
        if n % h: continue
        for m, (a, b) in HALF.items():
            L = len(a) + len(b)
            if n == L * h and all(fit(a, s[i:i + len(a)]) and fit(b, s[i + len(a):i + L]) for i in range(0, n, L)): return m
    if n in (16, 32, 48, 64) and anushtubh(s): return "anushtubh"
    # eleven and twelve mixed
    if 44 <= n <= 48:
        from itertools import product
        for c in product((11, 12), repeat=4):
            if sum(c) != n: continue
            i = 0; ok = True
            for w in c:
                x = s[i:i + w]; i += w
                if not fit(EVEN["indravajra" if w == 11 else "indravamsha"], x): ok = False; break
            if ok: return "upajati"
    if arya(s): return "arya"
    if 12 <= n <= 22 and (feet(s, "j") or feet(s, "l")): return "arya"
    return ""
