"""Made-up digit pictures and a small training loop. You don't need to change this file.

Everything is generated here, so there is nothing to download.
"""
import math
import operator
import random

# Each digit is drawn from straight strokes: (left, top, right, bottom), in dots.
STROKES = {
    "top": (8, 3, 19, 5), "middle": (8, 13, 19, 15), "bottom": (8, 23, 19, 25),
    "up_left": (8, 3, 10, 15), "up_right": (17, 3, 19, 15),
    "low_left": (8, 13, 10, 25), "low_right": (17, 13, 19, 25),
}
DIGITS = [
    "top up_left up_right low_left low_right bottom",
    "up_right low_right",
    "top up_right middle low_left bottom",
    "top up_right middle low_right bottom",
    "up_left up_right middle low_right",
    "top up_left middle low_right bottom",
    "top up_left middle low_left low_right bottom",
    "top up_right low_right",
    "top up_left up_right middle low_left low_right bottom",
    "top up_left up_right middle low_right bottom",
]


def picture(digit, rng):
    """784 numbers from 0 to 1: the digit, nudged off centre, on a grubby page."""
    dx, dy = rng.randint(-2, 2), rng.randint(-1, 1)
    dots = [rng.uniform(0.0, 0.4) for _ in range(784)]
    for name in DIGITS[digit].split():
        left, top, right, bottom = STROKES[name]
        ink = rng.uniform(0.3, 1.0)  # some strokes come out faint
        for y in range(top + dy, bottom + dy + 1):
            for x in range(left + dx, right + dx + 1):
                dots[y * 28 + x] = min(1.0, ink + rng.uniform(-0.2, 0.2))
    return dots


def pictures(count, seed):
    rng = random.Random(seed)
    return [(picture(i % 10, rng), i % 10) for i in range(count)]


def score(weights, pixels):
    """Ten scores: for each digit, multiply-add all 784 pixels."""
    return [sum(map(operator.mul, row, pixels)) for row in weights]


def train(examples, rounds=8, rate=0.01, start=None):
    """After each picture, nudge the weights towards the right answer.

    With `start`, carry on from those weights, and leave every zero in them at zero.
    """
    weights = [list(row) for row in start] if start else [[0.0] * 784 for _ in range(10)]
    keep = [[1.0 if w or not start else 0.0 for w in row] for row in weights]
    for _ in range(rounds):
        for pixels, label in examples:
            s = score(weights, pixels)
            top = max(s)
            exp = [math.exp(v - top) for v in s]
            total = sum(exp)
            for d in range(10):
                nudge = rate * ((d == label) - exp[d] / total)
                if abs(nudge) < 1e-5:
                    continue
                weights[d] = [w + nudge * p * k for w, p, k in zip(weights[d], pixels, keep[d])]
    return weights
