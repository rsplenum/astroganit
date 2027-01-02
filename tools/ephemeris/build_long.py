"""Build the long ephemeris, 5400 BC to 5400 AD, from NASA JPL DE441 (public domain).

    python build_long.py <de441_part-1.bsp> <de441_part-2.bsp> <out dir>

The two kernels (1.65 GB each) are at https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/

Unlike build.py, which stores what the eye sees from the Earth, this stores what the planets do:
longitude, latitude and distance from the Sun (from the Earth for the Moon) in the fixed ecliptic
of J2000. Seen from the Sun the paths are smooth, so eleven thousand years fit in about 20 MB and
distances and heliocentric places come with them. Light-time, aberration and precession are then
worked out in packages/engine/src/deep/long-ephemeris.ts.

One file holds 32768 days (about 90 years). Body by body, part by part (lon, lat, dist), each stretch
has Chebyshev coefficients as whole numbers, Rice coded; the file opens with one Rice parameter for
each coefficient. Time argument: TDB, which never differs from TT by more than 2 ms.
"""
import json, os, sys
from multiprocessing import Pool
import numpy as np
from jplephem.spk import SPK

JD0, CHUNK, NCHUNK = -262144.5, 32768, 121
SPLIT = 2440416.5          # the two kernels meet in 1969
ARC = 648000 / np.pi
AU = 149597870.7
E0 = np.radians(84381.406 / 3600)
# Frame bias (IAU 2006): from the ICRS axes to the mean equator and equinox of J2000.
DX, DY, DA = -0.016617 / ARC, -0.0068192 / ARC, -0.0146 / ARC
BIAS = np.array([[1 - (DX**2 + DA**2) / 2, DA, -DX], [-DA - DY * DX, 1 - (DY**2 + DA**2) / 2, -DY], [DX - DY * DA, DY + DX * DA, 1 - (DY**2 + DX**2) / 2]])
ROT = np.array([[1, 0, 0], [0, np.cos(E0), np.sin(E0)], [0, -np.sin(E0), np.cos(E0)]]) @ BIAS
# name, NAIF number, days in a stretch, step of the angles (arcsec), step of the distance (km), cut-off (arcsec)
BODIES = [
    ("moon", None, 32, .05, 3, .08),
    ("mercury", 1, 64, .05, 30, .08),
    ("venus", 2, 256, .05, 50, .08),
    ("earth", 3, 256, .05, 50, .08),          # the Earth-Moon barycentre
    ("mars", 4, 256, .05, 100, .08),
    ("jupiter", 5, 1024, .1, 1000, .1),
    ("saturn", 6, 1024, .1, 2000, .1),
    ("uranus", 7, 4096, .1, 4000, .1),
    ("neptune", 8, 4096, .1, 6000, .1),
    ("pluto", 9, 4096, .1, 6000, .1),
]
KERNELS = None
PATHS = []


def position(centre, target, jd):
    global KERNELS
    KERNELS = KERNELS or [SPK.open(p) for p in PATHS]
    out, early = np.empty((3,) + jd.shape), jd < SPLIT
    for k, m in zip(KERNELS, (early, ~early)):
        if m.any():
            out[:, m] = k[centre, target].compute(jd[m])[:3]
    return out


def sphere(body, jd):
    """lon, lat (arcsec) and distance (km) in the ecliptic and equinox of J2000."""
    x = position(3, 301, jd) - position(3, 399, jd) if body is None else position(0, body, jd) - position(0, 10, jd)
    x = np.einsum("ij,j...->i...", ROT, x)
    r = np.sqrt((x * x).sum(0))
    return np.arctan2(x[1], x[0]) * ARC, np.arcsin(x[2] / r) * ARC, r


def nodes(days):
    return min(140, 44 + days // 24)


def fits(c, body, days):
    """Full-length Chebyshev coefficients, [part][stretch, k]."""
    N, start = nodes(days), JD0 + c * CHUNK + days * np.arange(CHUNK // days)
    th = np.pi * (np.arange(N) + .5) / N
    M = np.cos(np.outer(np.arange(N), th)) * 2 / N
    M[0] /= 2
    lon, lat, r = sphere(body, start[:, None] + days / 2 * (1 + np.cos(th)))
    lon = np.unwrap(lon, axis=1, period=1296000)
    parts = [v @ M.T for v in (lon, lat, r)]
    parts[0][:, 0] %= 1296000
    return parts


def lengths(c):
    """How many coefficients each part needs in chunk c for what is left out to stay under the cut-off."""
    out = []
    for name, body, days, qa, qd, tol in BODIES:
        parts = fits(c, body, days)
        for i, p in enumerate(parts):
            tail = np.abs(p[:, ::-1]).cumsum(1)[:, ::-1].max(0)
            limit = tol if i < 2 else max(tol / ARC * p[:, 0].mean(), qd)
            out.append(int(np.argmax(tail < limit)))
    return out


def rice(a):
    """One column: the best parameter, then each value's (unary, tail) pair."""
    z = np.where(a >= 0, 2 * a, -2 * a - 1)
    k = min(range(28), key=lambda k: int((z >> k).sum()) + len(z) * (k + 1))
    return k, z


def encode(cols):
    """cols: integer arrays [stretch, k] in order. Header of parameters, then the bits stretch by stretch."""
    head, bits = bytearray(), []
    for a in cols:
        ks, zs = zip(*(rice(a[:, j]) for j in range(a.shape[1])))
        head += bytes(ks)
        for row in np.stack(zs, 1):
            for k, z in zip(ks, row):
                z = int(z)
                bits.append("1" * (z >> k) + "0" + (format(z & ((1 << k) - 1), "0%db" % k) if k else ""))
    s = "".join(bits)
    s += "0" * (-len(s) % 8)
    return bytes(head) + int(s, 2).to_bytes(len(s) // 8, "big")


def job(a):
    c, lens = a
    cols, worst = [], {}
    for b, (name, body, days, qa, qd, tol) in enumerate(BODIES):
        n = lens[3 * b:3 * b + 3]
        q = [np.rint(p[:, :m] / s).astype(np.int64) for p, m, s in zip(fits(c, body, days), n, (qa, qa, qd))]
        cols += q
        # Check on instants that were not fitted.
        x = np.cos(np.linspace(.03, 3.1, 41))
        jd = JD0 + c * CHUNK + days * np.arange(CHUNK // days)[:, None] + days / 2 * (1 + x)
        T = np.cos(np.outer(np.arange(max(n)), np.arccos(x)))
        got = [(v * s) @ T[:m] for v, m, s in zip(q, n, (qa, qa, qd))]
        want = sphere(body, jd)
        d = (got[0] - want[0] + 648000) % 1296000 - 648000
        worst[name] = [float(np.abs(d).max()), float(np.abs(got[1] - want[1]).max()), float(np.abs(got[2] - want[2]).max())]
    return c, encode(cols), worst


if __name__ == "__main__":
    PATHS[:] = sys.argv[1:3]
    out = sys.argv[3]
    os.makedirs(out, exist_ok=True)
    with Pool(3) as pool:
        lens = np.max(pool.map(lengths, range(NCHUNK)), axis=0).tolist()
        print(lens, flush=True)
        total, big, worst = 0, 0, {}
        for c, blob, w in pool.imap(job, [(c, lens) for c in range(NCHUNK)]):
            open(f"{out}/{c:03d}.bin", "wb").write(blob)
            total, big = total + len(blob), max(big, len(blob))
            for k, v in w.items():
                worst[k] = [max(a, b) for a, b in zip(v, worst.get(k, [0] * 3))]
    json.dump({
        "source": "NASA/JPL DE441", "jd0": JD0, "chunkDays": CHUNK, "chunks": NCHUNK,
        "bodies": [dict(name=b[0], days=b[2], n=lens[3 * i:3 * i + 3], q=b[3], qKm=b[4]) for i, b in enumerate(BODIES)],
        "worstFit": {k: [round(x, 3) for x in v] for k, v in worst.items()},
    }, open(f"{out}/manifest.json", "w"), indent=1)
    print("total", total, "largest", big)
    for k, v in worst.items():
        print(k, [round(x, 3) for x in v])
