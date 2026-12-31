"""Print the small constant tables the engine needs: Delta-T by year and the largest nutation terms.
Source: Skyfield (MIT) built-in timescale (IERS + Morrison-Stephenson-Hohenkerk 2020) and IAU 2000B."""
import json, sys
import numpy as np
from skyfield.api import load
from skyfield import nutationlib as n
ts = load.timescale(builtin=True)
years = list(range(1849, 2152))
dt = [round(float(ts.ut1_jd(2451544.5 + (y - 2000) * 365.25).delta_t), 2) for y in years]
arr = n.lunisolar_longitude_coefficients[:77], n.lunisolar_obliquity_coefficients[:77], n.nals_t[:77]
L, O, N = (np.asarray(a) for a in arr)
keep = [i for i in range(77) if max(abs(L[i][0]), abs(O[i][0])) >= 5000]   # >= 0.5 mas
terms = [[int(v) for v in N[i]] + [round(float(v) / 1e7, 5) for v in (L[i][0], L[i][1], O[i][0], O[i][1])] for i in keep]
json.dump(dict(deltaT0=1849, deltaT=dt, nutation=terms), open(sys.argv[1], "w"))
print(len(terms), dt[0], dt[100], dt[151], dt[177], dt[-1], terms[:2])
