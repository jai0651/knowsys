from machine import LANES


def dot_scalar(m, pixels, weights):
    total = 0
    for i in range(len(pixels)):
        p = m.load(pixels, i)
        w = m.load(weights, i)
        total = m.add(total, m.mul(p, w))
    return total


def dot_vector(m, pixels, weights):
    n = len(pixels)
    full = n - n % LANES          # how far whole registers can go
    totals = [0] * LANES
    for i in range(0, full, LANES):
        p = m.vload(pixels, i)
        w = m.vload(weights, i)
        totals = m.vadd(totals, m.vmul(p, w))
    total = m.vsum(totals)
    for i in range(full, n):      # the leftovers
        p = m.load(pixels, i)
        w = m.load(weights, i)
        total = m.add(total, m.mul(p, w))
    return total


def count_bright_vector(m, pixels, limit):
    n = len(pixels)
    full = n - n % LANES
    counts = [0] * LANES
    for i in range(0, full, LANES):
        mask = m.vgreater(m.vload(pixels, i), [limit] * LANES)
        counts = m.vadd(counts, mask)
    total = m.vsum(counts)
    for i in range(full, n):
        total = m.add(total, m.greater(m.load(pixels, i), limit))
    return total
