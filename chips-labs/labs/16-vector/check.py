"""python3 check.py            checks your kernels.py
python3 check.py solution   checks the worked answer"""
import random
import sys
from pathlib import Path

here = Path(__file__).parent
sys.path.insert(0, str(here))
sys.path.insert(0, str(here / (sys.argv[1] if len(sys.argv) > 1 else "")))

import kernels  # noqa: E402
from machine import LANES, Machine  # noqa: E402

rng = random.Random(16)
failures = 0


def run(fn, *args):
    m = Machine()
    try:
        return fn(m, *args), m.count
    except Exception as e:
        return f"{type(e).__name__}: {e}", m.count


for name in ("dot_vector", "count_bright_vector"):
    bad = None
    for n in (784, 786, 8, 3, 0):
        a = [rng.randrange(256) for _ in range(n)]
        b = [rng.randrange(-128, 128) for _ in range(n)]
        if name == "dot_vector":
            args, want = (a, b), sum(x * y for x, y in zip(a, b))
            limit = 4 * (n // LANES) + 4 * (n % LANES) + 1
        else:
            args, want = (a, 128), sum(x > 128 for x in a)
            limit = 3 * (n // LANES) + 3 * (n % LANES) + 1
        got, count = run(getattr(kernels, name), *args)
        if got != want:
            bad = f"n={n}: got {got}, want {want}"
            break
        if count > limit:
            bad = f"n={n}: right answer, but {count} instructions (at most {limit})"
            break
        if n in (784, 786):
            print(f"  {name} n={n}: {count} instructions")
    print(("FAIL " if bad else "PASS ") + name + (f"  ({bad})" if bad else ""))
    failures += bool(bad)

pixels = [rng.randrange(256) for _ in range(784)]
weights = [rng.randrange(-128, 128) for _ in range(784)]
print(f"For comparison, dot_scalar n=784: {run(kernels.dot_scalar, pixels, weights)[1]} instructions")
sys.exit(1 if failures else 0)
