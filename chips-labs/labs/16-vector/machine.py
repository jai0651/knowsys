"""A pretend processor that counts the instructions you give it. Nothing to edit here."""

LANES = 4


class Machine:
    def __init__(self):
        self.count = 0

    # one number at a time
    def load(self, data, i):
        self.count += 1
        if not 0 <= i < len(data):
            raise IndexError(f"load({i}) is outside a list of {len(data)} numbers")
        return data[i]

    def mul(self, a, b):
        self.count += 1
        return a * b

    def add(self, a, b):
        self.count += 1
        return a + b

    def greater(self, a, b):
        self.count += 1
        return 1 if a > b else 0

    # LANES numbers at a time
    def vload(self, data, i):
        self.count += 1
        if not 0 <= i <= len(data) - LANES:
            raise IndexError(f"vload({i}) runs off a list of {len(data)} numbers")
        return data[i:i + LANES]

    def vmul(self, a, b):
        self.count += 1
        return [x * y for x, y in zip(a, b)]

    def vadd(self, a, b):
        self.count += 1
        return [x + y for x, y in zip(a, b)]

    def vgreater(self, a, b):
        """Compare lane by lane. Gives a mask: 1 where a > b, else 0."""
        self.count += 1
        return [1 if x > y else 0 for x, y in zip(a, b)]

    def vsum(self, v):
        """Add the lanes of one register together."""
        self.count += 1
        return sum(v)
