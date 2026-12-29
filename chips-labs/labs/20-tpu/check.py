"""Run with: python3 check.py"""
import random

from tpu import PEAK, multiply_adds_per_second, run_tiled, tile_count

failed = 0


def check(name, got, want):
    global failed
    if got == want:
        print("ok   ", name)
    else:
        failed += 1
        shown = f"got {got}, want {want}"
        print("WRONG", name, "-", shown if len(shown) < 60 else "the numbers differ")


random.seed(1)
weights = [[random.randint(-127, 127) for _ in range(10)] for _ in range(784)]
pictures = [[random.randint(0, 127) for _ in range(784)] for _ in range(5)]
direct = [[sum(p[i] * weights[i][j] for i in range(784)) for j in range(10)] for p in pictures]

check("digit layer on a 256 grid needs 4 tiles", tile_count(784, 10, 256), 4)
check("digit layer on a 128 grid needs 7 tiles", tile_count(784, 10, 128), 7)
for grid in (256, 128, 3):
    check(f"scores with grid {grid}", run_tiled(pictures, weights, grid), direct)
check("speed at batch 200", multiply_adds_per_second(200), 200 * 34e9)
check("speed is capped by the multipliers", multiply_adds_per_second(5000), PEAK)

print("PASS" if failed == 0 else f"{failed} checks failed")
