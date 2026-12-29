"""A very small pretend GPU. It runs one block of threads. You don't need to edit this."""
import random


class Shared:
    """Shared memory that notices how much each thread reads between two waits."""

    def __init__(self, n):
        self.data = [0] * n
        self.reads = 0

    def __getitem__(self, i):
        self.reads += 1
        return self.data[i]

    def __setitem__(self, i, value):
        self.data[i] = value


def run_block(kernel, n, pixels, weights, seed):
    """Run n threads. Returns (shared[0], number of rounds, most reads by one thread in a round)."""
    order = random.Random(seed)
    shared = Shared(n)
    threads = [kernel(tid, n, pixels, weights, shared) for tid in range(n)]
    rounds = 0
    most_reads = 0
    while threads:
        order.shuffle(threads)          # no promise about who goes first
        still_running = []
        for thread in threads:
            shared.reads = 0
            try:
                next(thread)            # run up to the next yield
                still_running.append(thread)
            except StopIteration:
                pass
            most_reads = max(most_reads, shared.reads)
        threads = still_running
        if threads:
            rounds += 1
    return shared.data[0], rounds, most_reads
