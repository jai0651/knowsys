"""Your job: score one picture against all ten digits, two ways.

Get numbers with      mem.read(address)
Multiply with         unit.multiply(a, b)
Add with              unit.add(a, b)

Where things are in memory:
    weight for digit d, dot i:   WEIGHTS_START + 784 * d + i
    dot i of the picture:        PIXELS_START + i

Both functions return a list of 10 scores, one for each digit.
"""
from machine import PIXELS_START, WEIGHTS_START


def score_simple(mem, unit):
    """One digit at a time. Read the pixel and the weight for every multiply-add."""
    scores = []
    for d in range(10):
        total = 0.0
        for i in range(784):
            pass  # TODO: read the pixel, read the weight, multiply, add to total
        scores.append(total)
    return scores


def score_reuse(mem, unit):
    """One dot at a time. Read each pixel once and use it for all ten digits."""
    totals = [0.0] * 10
    for i in range(784):
        pass  # TODO: read the pixel once, then loop over the ten digits
    return totals
