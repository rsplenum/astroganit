"""Build AstroGanit's compact ephemeris from NASA JPL DE440 (public domain).

For each body we fit Chebyshev polynomials straight to the quantity a Jyotish engine
needs: the APPARENT geocentric ecliptic longitude and latitude, referred to the MEAN
equinox and ecliptic of date (light-time and aberration included;
nutation left out because it cancels in sidereal work). Light bending by the Sun is also
left out: it is at most 1.75 arcsec, and only for a planet grazing the Sun's disc.
The Moon also gets a coarse distance, for parallax at moonrise.

    python build.py <de440s.bsp> <out dir>

Coefficients are stored as zigzag varints in steps of Q arcseconds, so one chunk of
3648 days is about 60 KB. Time argument: Terrestrial Time (TT) Julian day.
"""
import json, sys, os
import numpy as np
from multiprocessing import Pool
from skyfield.api import load_file, load
from skyfield.framelib import ICRS_to_J2000 as B

JD0 = 2396758.5            # 1850-01-01 00:00 TT
CHUNK = 3648               # days; every segment length below divides it
NCHUNK = 30                # to JD 2506198.5 (August 2149)
Q = 0.01                   # arcsec per unit, angles
QD = 10                    # km per unit, Moon distance
#        name       key                       days  nLon nLat nDist
BODIES = [
    ("sun",     "sun",                 16,  9,  3, 0),
    ("moon",    "moon",                 4, 11, 10, 6),
    ("mercury", "mercury",              8, 10,  9, 0),
    ("venus",   "venus",               16, 11, 11, 0),
    ("mars",    "mars barycenter",     32, 13, 11, 0),
    ("jupiter", "jupiter barycenter",  32, 10,  8, 0),
    ("saturn",  "saturn barycenter",   32, 10,  7, 0),
    ("uranus",  "uranus barycenter",   64, 12,  8, 0),
    ("neptune", "neptune barycenter",  64, 12,  8, 0),
    ("pluto",   "pluto barycenter",    64, 12,  9, 0),
]
# One small file for the whole 300 years, for scans over a lifetime (sade sati, Jupiter ingresses).
SLOW = [("jupiter", "jupiter barycenter", 64, 12, 0, 0), ("saturn", "saturn barycenter", 64, 11, 0, 0)]
SLOW_Q = 0.5
BSP = None


def mean_obliquity(T):  # IAU 2006, radians
    s = 84381.406 + T * (-46.836769 + T * (-0.0001831 + T * (0.00200340 + T * (-5.76e-7 - 4.34e-8 * T))))
    return np.radians(s / 3600)


def apparent(eph, ts, key, jd):
    """lon, lat (deg, mean ecliptic & equinox of date) and distance (km)."""
    t = ts.tt_jd(jd)
    x = eph["earth"].at(t).observe(eph[key]).apparent(deflectors=()).position
    r = np.einsum("ij,jn->in", B, x.km)
    r = np.einsum("ijn,jn->in", t.P, r)
    e = mean_obliquity((jd - 2451545.0) / 36525.0)
    ce, se = np.cos(e), np.sin(e)
    X, Y, Z = r[0], ce * r[1] + se * r[2], -se * r[1] + ce * r[2]
    d = np.sqrt(X * X + Y * Y + Z * Z)
    return np.degrees(np.arctan2(Y, X)), np.degrees(np.arcsin(Z / d)), d


def varint(a):
    out = bytearray()
    for v in a:
        v = int(v)
        z = (v << 1) if v >= 0 else ((-v << 1) - 1)
        while z > 127:
            out.append((z & 127) | 128)
            z >>= 7
        out.append(z)
    return bytes(out)


def fit(vals, n):
    """vals: (seg, N) at Chebyshev-Gauss nodes -> (seg, n) coefficients."""
    N = vals.shape[1]
    k = np.arange(N)
    th = np.pi * (k + 0.5) / N
    M = np.cos(np.outer(np.arange(n), th)) * 2 / N
    M[0] /= 2
    return vals @ M.T


def job(c):
    eph, ts = load_file(BSP), load.timescale(builtin=True)
    blob, worst = b"", {}
    for name, key, days, nl, nb, nd in BODIES:
        seg = CHUNK // days
        N = 18
        th = np.pi * (np.arange(N) + 0.5) / N
        start = JD0 + c * CHUNK + days * np.arange(seg)
        jd = (start[:, None] + days / 2 * (1 + np.cos(th))[None, :])
        L, Bt, D = (a.reshape(seg, N) for a in apparent(eph, ts, key, jd.ravel()))
        L = np.degrees(np.unwrap(np.radians(L), axis=1))
        cl = fit(L, nl); cl[:, 0] = cl[:, 0] % 360
        ql = np.rint(cl * 3600 / Q).astype(np.int64)
        qb = np.rint(fit(Bt, nb) * 3600 / Q).astype(np.int64)
        parts = [ql, qb]
        if nd:
            parts.append(np.rint(fit(D, nd) / QD).astype(np.int64))
        blob += varint(np.concatenate(parts, axis=1).ravel())
        # check on points that were not fitted
        x = np.linspace(-1, 1, 9)
        jt = (start[:, None] + days / 2 * (1 + x)[None, :])
        L2, B2, D2 = (a.reshape(seg, 9) for a in apparent(eph, ts, key, jt.ravel()))
        T = np.cos(np.outer(np.arange(18), np.arccos(x)))
        dl = ((ql * Q / 3600) @ T[:nl] - L2 + 180) % 360 - 180
        db = (qb * Q / 3600) @ T[:nb] - B2
        w = [float(np.abs(dl).max() * 3600), float(np.abs(db).max() * 3600)]
        if nd:
            w.append(float(np.abs((parts[2] * QD) @ T[:nd] - D2).max()))
        worst[name] = w
    return c, blob, worst


def slow(out):
    eph, ts = load_file(BSP), load.timescale(builtin=True)
    blob, days = b"", 64
    seg = CHUNK * NCHUNK // days
    for name, key, _, nl, _, _ in SLOW:
        th = np.pi * (np.arange(18) + 0.5) / 18
        start = JD0 + days * np.arange(seg)
        jd = start[:, None] + days / 2 * (1 + np.cos(th))[None, :]
        L = apparent(eph, ts, key, jd.ravel())[0].reshape(seg, 18)
        cl = fit(np.degrees(np.unwrap(np.radians(L), axis=1)), nl)
        cl[:, 0] %= 360
        blob += varint(np.rint(cl * 3600 / SLOW_Q).astype(np.int64).ravel())
    open(f"{out}/slow.bin", "wb").write(blob)
    return len(blob)


if __name__ == "__main__":
    BSP, out = sys.argv[1], sys.argv[2]
    os.makedirs(out, exist_ok=True)
    only = range(NCHUNK) if len(sys.argv) < 4 else [int(x) for x in sys.argv[3].split(",")]
    worst = {}
    sizes = []
    with Pool(4) as p:
        for c, blob, w in p.imap(job, only):
            open(f"{out}/{c:02d}.bin", "wb").write(blob)
            sizes.append(len(blob))
            for k, v in w.items():
                worst[k] = [max(a, b) for a, b in zip(v, worst.get(k, [0] * 3))]
    json.dump({
        "source": "NASA/JPL DE440s", "jd0": JD0, "chunkDays": CHUNK, "chunks": NCHUNK, "qArcsec": Q, "qKm": QD,
        "bodies": [dict(name=n, days=d, lon=a, lat=b, dist=c) for n, _, d, a, b, c in BODIES],
        "slow": dict(q=SLOW_Q, bodies=[dict(name=n, days=d, lon=a, lat=0, dist=0) for n, _, d, a, _, _ in SLOW]),
        "worstFitArcsec": {k: [round(x, 4) for x in v] for k, v in worst.items()},
    }, open(f"{out}/manifest.json", "w"), indent=1)
    print("slow file", slow(out))
    print("bytes per chunk", min(sizes), max(sizes), "total", sum(sizes))
    for k, v in worst.items():
        print(k, [round(x, 4) for x in v])
