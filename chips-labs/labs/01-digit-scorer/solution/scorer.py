"""One way to fill in scorer.py. Run it with:  python3 run.py solution"""
from machine import PIXELS_START, WEIGHTS_START


def score_simple(mem, unit):
    """One digit at a time. Read the pixel and the weight for every multiply-add."""
    scores = []
    for d in range(10):
        total = 0.0
        for i in range(784):
            pixel = mem.read(PIXELS_START + i)
            weight = mem.read(WEIGHTS_START + 784 * d + i)
            total = unit.add(total, unit.multiply(pixel, weight))
        scores.append(total)
    return scores


def score_reuse(mem, unit):
    """One dot at a time. Read each pixel once and use it for all ten digits."""
    totals = [0.0] * 10
    for i in range(784):
        pixel = mem.read(PIXELS_START + i)
        for d in range(10):
            weight = mem.read(WEIGHTS_START + 784 * d + i)
            totals[d] = unit.add(totals[d], unit.multiply(pixel, weight))
    return totals
