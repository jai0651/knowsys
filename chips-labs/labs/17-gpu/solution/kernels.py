def dot_kernel(tid, n, pixels, weights, shared):
    """What ONE thread does. tid is its number, n is how many threads there are."""
    shared[tid] = pixels[tid] * weights[tid]
    yield       # wait until every thread in the block gets here

    step = 1
    while step < n:
        if tid % (2 * step) == 0 and tid + step < n:
            shared[tid] = shared[tid] + shared[tid + step]
        yield   # everyone finishes this round before the next one starts
        step = 2 * step


def warps_needed(work, wait):
    """Fewest warps that keep the lanes busy: each does `work` ticks, then waits `wait` ticks."""
    others = (wait + work - 1) // work    # wait / work, rounded up
    return 1 + others
