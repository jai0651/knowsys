"""Run the digit program on the pipeline:  python3 sim.py"""
import random

from machine import run
import hazards

# x10 pixel address, x11 weight address, x12 total, x13 pixels left,
# x14 digits left, x15 where to store the next score
DIGITS = """
    addi x11, x0, 2000
    addi x15, x0, 40000
    addi x14, x0, 10
next_digit:
    addi x10, x0, 0
    addi x12, x0, 0
    addi x13, x0, 784
next_pixel:
    lw   x5, 0(x10)
    lw   x6, 0(x11)
    mul  x7, x5, x6
    add  x12, x12, x7
    addi x10, x10, 4
    addi x11, x11, 4
    addi x13, x13, -1
    bne  x13, x0, next_pixel
    sw   x12, 0(x15)
    addi x15, x15, 4
    addi x14, x14, -1
    bne  x14, x0, next_digit
"""


def make_memory():
    rng = random.Random(7)   # made-up pixels and weights
    memory = {4 * i: rng.randrange(256) for i in range(784)}
    memory.update({2000 + 4 * i: rng.randrange(-8, 9) for i in range(7840)})
    return memory


if __name__ == "__main__":
    setups = [
        ("no forwarding, guess not taken", False, None),
        ("forwarding,    guess not taken", True, None),
        ("forwarding,    1-bit predictor", True, hazards.OneBit),
        ("forwarding,    2-bit predictor", True, hazards.TwoBit),
    ]
    for name, forwarding, predictor in setups:
        c, _ = run(DIGITS, make_memory(), hazards.stalls, predictor, forwarding)
        print(f"{name}: {c['cycles']:6} cycles, {c['stalls']:6} stalls, "
              f"{c['wrong']:5} wrong guesses, "
              f"{c['cycles'] / c['instructions']:.2f} cycles per instruction")
