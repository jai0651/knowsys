"""Checks bits.py. 'python3 check.py solution' checks the answer instead."""
import random
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here / "solution" if "solution" in sys.argv[1:] else here))
import bits


def check_to_bits():
    for n in range(-128, 128):
        want = format(n % 256, "08b")
        got = bits.to_bits(n)
        assert got == want, f"to_bits({n}) gave {got!r}, expected {want!r}"


def check_from_bits():
    for n in range(-128, 128):
        s = format(n % 256, "08b")
        got = bits.from_bits(s)
        assert got == n, f"from_bits({s!r}) gave {got}, expected {n}"


def check_wrap():
    for n in range(-1000, 1001):
        want = (n + 128) % 256 - 128
        got = bits.wrap(n)
        assert got == want, f"wrap({n}) gave {got}, expected {want}"


def check_quantize():
    ints, scale = bits.quantize([0.5, -1.0, 0.73, 0.0])
    assert abs(scale - 1 / 127) < 1e-12, f"scale was {scale}, expected 1/127"
    assert ints[1:] == [-127, 93, 0] and ints[0] in (63, 64), f"ints were {ints}"
    ints, scale = bits.quantize([2.0, -4.0])
    assert ints[1] == -127, f"for [2.0, -4.0] ints were {ints}"


checks = [check_to_bits, check_from_bits, check_wrap, check_quantize]
broken = 0
for check in checks:
    name = check.__name__.replace("check_", "")
    try:
        check()
        print(f"{name}: ok")
    except NotImplementedError:
        print(f"{name}: not written yet")
        broken += 1
    except Exception as e:
        print(f"{name}: {e}")
        broken += 1

if broken:
    print(f"{broken} of {len(checks)} parts still to fix")
    sys.exit(1)

# A made-up picture and made-up weights, the same on every run.
random.seed(2)
pixels = [random.choice([0, 0, 0, 1]) for _ in range(784)]
weights = [random.uniform(-1, 1) for _ in range(784)]
ints, scale = bits.quantize(weights)

exact = sum(p * w for p, w in zip(pixels, weights))
total = sum(p * w for p, w in zip(pixels, ints))
print()
print(f"score with float weights: {exact:.4f}")
print(f"score with int8 weights:  {total * scale:.4f}")
print(f"total kept in int8 bits:  {bits.wrap(total)}  (true total {total})")
print("All 4 parts work.")
