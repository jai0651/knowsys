class Cache:
    def __init__(self, size_bytes, line_bytes=64, ways=1):
        self.line_bytes = line_bytes
        self.ways = ways
        self.sets = size_bytes // line_bytes // ways
        # One list per set. Each holds line numbers, least recently used first.
        self.slots = [[] for _ in range(self.sets)]
        self.hits = 0
        self.misses = 0

    def read(self, address):
        # TODO: as written, every read is a miss. Four steps:
        #   1. which line is this address in?
        #   2. which set does that line belong to? (self.slots[...])
        #   3. if the line is there: move it to the end of the list,
        #      count a hit, return True
        #   4. if not: if the set is full, drop the first entry;
        #      add the line, count a miss, return False
        self.misses += 1
        return False
