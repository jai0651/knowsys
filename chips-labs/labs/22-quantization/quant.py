"""Your job: the five functions below. Plain Python, no libraries.

int8 numbers run from -128 to 127.
The rule that links a real number to its int8 code q is:
    real = scale * (q - zero_point)
"""


def scale_and_zero(lo, hi):
    """Pick (scale, zero_point) so that lo lands on -128 and hi lands on 127.

    The 255 steps between -128 and 127 have to cover hi - lo.
    The zero point is the code that stands for the real number 0. It must be a whole number.
    """
    return None  # TODO


def quantize(values, scale, zero_point):
    """A list of real numbers to a list of int8 codes. Round, then clip to -128..127."""
    return None  # TODO


def int_total(qweights, qpixels, pixel_zero):
    """The multiply-adds for one digit, in whole numbers only.

    The weights have zero point 0. The pixels have zero point pixel_zero.
    """
    return None  # TODO


def prune(rows, fraction):
    """Return a copy of the ten rows with the smallest weights set to 0.0.

    "Smallest" ignores the sign, and is judged over all ten rows together.
    With n weights in all, exactly int(fraction * n) of them should be cut.
    (No two weights here have the same size, so you needn't worry about ties.)
    """
    return None  # TODO


def storage_bytes(rows):
    """Bytes needed to store the weights three ways, as (dense, positions, bitmask).

    dense:     1 byte for every weight, zeros included.
    positions: for each weight that isn't zero, 1 byte of value and 2 bytes of position.
    bitmask:   1 bit for every weight (8 bits to a byte), plus 1 byte for each that isn't zero.
    """
    return None  # TODO
