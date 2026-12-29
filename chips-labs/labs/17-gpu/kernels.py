def dot_kernel(tid, n, pixels, weights, shared):
    """What ONE thread does. tid is its number, n is how many threads there are."""
    shared[tid] = pixels[tid] * weights[tid]
    yield       # wait until every thread in the block gets here

    # Your turn: add the products in pairs, round by round, until shared[0] has the total.


def warps_needed(work, wait):
    """Fewest warps that keep the lanes busy: each does `work` ticks, then waits `wait` ticks."""
    return 1    # your turn
