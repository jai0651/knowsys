"""Your job: finish the three pieces below, then run  python3 check.py"""


def stalls(producer_op, distance, forwarding):
    """How many cycles must an instruction wait in Decode?

    producer_op : "lw", "add", "addi" or "mul", the instruction that writes
                  a register this one reads
    distance    : 1 if the producer is just ahead, 2 if there's one slot
                  (instruction or stall) between them, and so on
    forwarding  : True if the pipeline has the shortcut wires
    """
    return 0   # TODO


class OneBit:
    """Guess that a branch does what it did last time. Start with 'not taken'."""

    def __init__(self):
        self.last = False

    def predict(self):
        return False   # TODO

    def update(self, taken):
        pass           # TODO


class TwoBit:
    """A count from 0 to 3. Guess 'taken' when it is 2 or 3. Start at 1."""

    def __init__(self):
        self.count = 1

    def predict(self):
        return False   # TODO

    def update(self, taken):
        pass           # TODO
