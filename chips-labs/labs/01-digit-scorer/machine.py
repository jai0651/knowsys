"""A pretend chip: a memory and an arithmetic unit that count how often you use them.

You don't need to change this file.
"""
import math
import random


class Memory:
    """A long row of numbered slots. The number of a slot is its address."""

    def __init__(self, contents):
        self._slots = list(contents)
        self.reads = 0

    def read(self, address):
        self.reads += 1
        return self._slots[address]


class Unit:
    """The arithmetic unit. All multiplying and adding goes through it."""

    def __init__(self):
        self.multiplies = 0
        self.adds = 0

    def multiply(self, a, b):
        self.multiplies += 1
        return a * b

    def add(self, a, b):
        self.adds += 1
        return a + b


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


def clean(digit):
    """The 784 dots of a perfectly drawn digit, row after row: 1 is ink, 0 is paper."""
    dots = [0] * 784
    for name in DIGITS[digit].split():
        left, top, right, bottom = STROKES[name]
        for y in range(top, bottom + 1):
            for x in range(left, right + 1):
                dots[y * 28 + x] = 1
    return dots


def weights_for(digit):
    """Made-up weights: plus where this digit has ink, a little minus everywhere else.

    All 784 of them add up to zero, so a grubby page doesn't favour any digit.
    """
    dots = clean(digit)
    share = sum(dots) / 784
    scale = math.sqrt(sum(dots) * (1 - share))
    return [(d - share) / scale for d in dots]


def smudged(digit, seed):
    """The clean digit with uneven ink and a grubby page."""
    rng = random.Random(seed)
    return [rng.uniform(0.6, 1.0) if d else rng.uniform(0.0, 0.2) for d in clean(digit)]


WEIGHTS_START = 0      # weight for digit d, dot i:  784 * d + i
PIXELS_START = 7840    # dot i:                      7840 + i


def load(pixels):
    """Put ten sets of weights and one picture into a fresh memory."""
    numbers = []
    for digit in range(10):
        numbers += weights_for(digit)
    return Memory(numbers + pixels)
