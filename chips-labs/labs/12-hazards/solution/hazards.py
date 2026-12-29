"""A working answer for hazards.py."""


def stalls(producer_op, distance, forwarding):
    if not forwarding:
        return max(0, 3 - distance)
    if producer_op == "lw" and distance == 1:
        return 1
    return 0


class OneBit:
    def __init__(self):
        self.last = False

    def predict(self):
        return self.last

    def update(self, taken):
        self.last = taken


class TwoBit:
    def __init__(self):
        self.count = 1

    def predict(self):
        return self.count >= 2

    def update(self, taken):
        if taken:
            self.count = min(3, self.count + 1)
        else:
            self.count = max(0, self.count - 1)
