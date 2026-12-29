"""Run: python3 check.py           (tests your cache.py)
   or:  python3 check.py solution  (tests the answer)"""
import sys

if len(sys.argv) > 1:
    sys.path.insert(0, sys.argv[1])
from cache import Cache

KB = 1024
failed = 0


def run(name, cache, addresses, expected):
    global failed
    for a in addresses:
        cache.read(a)
    ok = cache.misses == expected
    failed += not ok
    total = cache.hits + cache.misses
    print(f"{'ok   ' if ok else 'WRONG'} {name:34} {cache.misses:6} misses of {total:6} reads"
          + ("" if ok else f"  (expected {expected})"))


# 784 pixels, one byte each, starting at address 0.
run("pixels, one pass", Cache(32 * KB), range(784), 13)
run("pixels, ten passes", Cache(32 * KB), list(range(784)) * 10, 13)

# A 256 x 256 grid of 4-byte numbers, stored row by row.
N = 256
by_rows = [(r * N + c) * 4 for r in range(N) for c in range(N)]
by_cols = [(r * N + c) * 4 for c in range(N) for r in range(N)]
run("grid by rows", Cache(32 * KB), by_rows, 4096)
run("grid by columns", Cache(32 * KB), by_cols, 65536)

# Pixel, weight, pixel, weight... The weights start exactly 32 KB later,
# so each weight line wants the same slot as a pixel line.
pairs = [a for i in range(784) for a in (i, 32 * KB + i)]
run("pixel and weight, 1 line per set", Cache(32 * KB, ways=1), pairs, 1568)
run("pixel and weight, 2 lines per set", Cache(32 * KB, ways=2), pairs, 26)

# A, B, A, C, A in a set of two: B must be the one pushed out, not A.
one_set = Cache(128, ways=2)
run("least recently used goes first", one_set, [0, 64, 0, 128, 0], 3)

print("PASS: your cache behaves" if not failed else f"FAIL: {failed} of 7 checks are wrong")
