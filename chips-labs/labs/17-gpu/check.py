import importlib.util
import random
import sys
from pathlib import Path

from gpu import run_block

here = Path(__file__).parent
folder = here / "solution" if sys.argv[1:] == ["solution"] else here
spec = importlib.util.spec_from_file_location("kernels", folder / "kernels.py")
kernels = importlib.util.module_from_spec(spec)
spec.loader.exec_module(kernels)


def check_dot():
    note = ""
    for n in (784, 8, 5, 1):
        made_up = random.Random(n)
        pixels = [made_up.randrange(256) for _ in range(n)]
        weights = [made_up.randrange(-3, 4) for _ in range(n)]
        want = sum(p * w for p, w in zip(pixels, weights))
        for seed in range(5):
            got, rounds, reads = run_block(kernels.dot_kernel, n, pixels, weights, seed)
            if got != want:
                return f"FAIL dot_kernel  n={n}: got {got}, want {want}"
            if reads > 2:
                return f"FAIL dot_kernel  n={n}: one thread read {reads} slots in a round, the limit is 2"
        if n == 784:
            note = f"(n=784 took {rounds - 1} rounds of adding)"
    return f"PASS dot_kernel  {note}"


def check_warps():
    for work, wait, want in ((1, 10, 11), (4, 200, 51), (3, 10, 5), (5, 0, 1)):
        got = kernels.warps_needed(work, wait)
        if got != want:
            return f"FAIL warps_needed  work={work}, wait={wait}: got {got}, want {want}"
    return "PASS warps_needed"


print(check_dot())
print(check_warps())
