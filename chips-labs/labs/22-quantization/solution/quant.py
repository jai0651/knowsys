"""One working answer."""


def scale_and_zero(lo, hi):
    scale = (hi - lo) / 255
    zero_point = -128 - round(lo / scale)
    return scale, zero_point


def quantize(values, scale, zero_point):
    return [max(-128, min(127, round(v / scale) + zero_point)) for v in values]


def int_total(qweights, qpixels, pixel_zero):
    total = 0
    for w, x in zip(qweights, qpixels):
        total += w * (x - pixel_zero)
    return total


def prune(rows, fraction):
    sizes = sorted(abs(w) for row in rows for w in row)
    cut = sizes[int(fraction * len(sizes))]
    return [[w if abs(w) >= cut else 0.0 for w in row] for row in rows]


def storage_bytes(rows):
    count = sum(len(row) for row in rows)
    kept = sum(1 for row in rows for w in row if w != 0)
    return count, 3 * kept, count // 8 + kept
