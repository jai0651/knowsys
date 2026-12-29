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
        line = address // self.line_bytes
        s = self.slots[line % self.sets]
        if line in s:
            s.remove(line)
            s.append(line)
            self.hits += 1
            return True
        if len(s) == self.ways:
            s.pop(0)
        s.append(line)
        self.misses += 1
        return False
