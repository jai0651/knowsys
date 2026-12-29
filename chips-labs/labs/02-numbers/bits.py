"""Your work goes here. Run:  python3 check.py"""


def to_bits(n):
    """n is from -128 to 127. Return its 8 bits as a string: -5 -> '11111011'."""
    # Hint: a negative n has the same bits as the plain number n + 256.
    raise NotImplementedError


def from_bits(s):
    """The reverse: '11111011' -> -5. The left column is worth -128."""
    raise NotImplementedError


def wrap(n):
    """n is any whole number. Return what int8 keeps of it: 200 -> -56."""
    # Hint: shift by 128, take the remainder by 256, shift back.
    raise NotImplementedError


def quantize(weights):
    """Return (ints, scale). The largest weight, ignoring sign, becomes 127 or -127."""
    # Hint: abs(x) drops the sign, round(x) gives the nearest whole number.
    raise NotImplementedError
