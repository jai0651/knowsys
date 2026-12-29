from machine import LANES


def dot_scalar(m, pixels, weights):
    """Done for you: one pair at a time."""
    total = 0
    for i in range(len(pixels)):
        p = m.load(pixels, i)
        w = m.load(weights, i)
        total = m.add(total, m.mul(p, w))
    return total


def dot_vector(m, pixels, weights):
    """Task 1: the same answer, LANES pairs at a time.

    Keep a register of running totals, start it at [0] * LANES,
    use vsum once after the loop, then handle the leftovers
    with load, mul and add.
    """
    return None  # your code


def count_bright_vector(m, pixels, limit):
    """Task 2: how many pixels are greater than limit? No 'if' allowed.

    vgreater gives 1 or 0 in every lane. What can you do with those?
    [limit] * LANES is a register holding limit in every lane.
    """
    return None  # your code
