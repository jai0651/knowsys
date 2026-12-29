def to_bits(n):
    if n < 0:
        n = n + 256
    return format(n, "08b")


def from_bits(s):
    n = int(s, 2)
    if s[0] == "1":
        n = n - 256
    return n


def wrap(n):
    return (n + 128) % 256 - 128


def quantize(weights):
    scale = max(abs(w) for w in weights) / 127
    return [round(w / scale) for w in weights], scale
