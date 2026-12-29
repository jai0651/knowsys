"""Tests your interpreter and programs.

    python3 check.py            tests your files
    python3 check.py solution   tests the worked answers
"""
import os
import sys

here = os.path.dirname(os.path.abspath(__file__))
folder = os.path.join(here, *sys.argv[1:2])
sys.path[:0] = [folder, here]

from asm import assemble
from cpu import run

failures = 0


def test(name, source, regs, memory, where, want):
    """Runs source, then compares one register ("x5") or one memory address with want."""
    global failures
    r = [0] * 32
    for number, value in regs.items():
        r[number] = value
    m = dict(memory)
    try:
        steps = run(assemble(source), r, m)
        got = r[int(where[1:])] if isinstance(where, str) else m.get(where)
    except NotImplementedError as e:
        failures += 1
        print(f"FAIL {name}: {e} is not written yet")
        return
    except Exception as e:
        failures += 1
        print(f"FAIL {name}: {type(e).__name__}: {e}")
        return
    if got != want:
        failures += 1
        print(f"FAIL {name}: got {got}, should be {want}")
    else:
        print(f"ok   {name}: {want} ({steps} instructions run)")


test("add", "add x5, x6, x7", {6: 2, 7: 3}, {}, "x5", 5)
test("mul", "mul x5, x6, x7", {6: -4, 7: 6}, {}, "x5", -24)
test("addi", "addi x5, x6, -1", {6: 10}, {}, "x5", 9)
test("x0 stays 0", "addi x0, x0, 7", {}, {}, "x0", 0)
test("lw", "lw x5, 4(x6)", {6: 100}, {104: 42}, "x5", 42)
test("sw", "sw x5, -4(x6)", {5: 9, 6: 100}, {}, 96, 9)
test("beq", "beq x0, x0, end\naddi x5, x0, 1\nend: addi x6, x0, 2", {}, {}, "x5", 0)

pixels = [(i * 7) % 256 for i in range(784)]
weights = [(i * 5) % 17 - 8 for i in range(784)]
memory = {4 * i: v for i, v in enumerate(pixels)}
memory.update({4000 + 4 * i: v for i, v in enumerate(weights)})
score = sum(p * w for p, w in zip(pixels, weights))
test("dot.s", open(os.path.join(here, "dot.s")).read(), {10: 0, 11: 4000, 14: 8000}, memory, 8000, score)

path = os.path.join(folder, "sum.s")
numbers = {200 + 4 * i: v for i, v in enumerate([5, -2, 40, 7, 100])}
test("sum.s", open(path).read(), {10: 200, 13: 5, 14: 800}, numbers, 800, 150)
test("sum.s, empty list", open(path).read(), {10: 200, 13: 0, 14: 800}, numbers, 800, 0)

print("PASS: everything works" if not failures else f"{failures} test(s) failed")
