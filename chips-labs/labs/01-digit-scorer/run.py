"""Run your scorer and check it.   python3 run.py            (your code)
                                   python3 run.py solution   (the answers)
"""
import importlib
import sys

sys.dont_write_bytecode = True
import machine

module = importlib.import_module("solution.scorer" if "solution" in sys.argv[1:] else "scorer")


def check(name, function, expected_reads):
    right = 0
    for digit in range(10):
        mem = machine.load(machine.smudged(digit, seed=digit))
        unit = machine.Unit()
        scores = function(mem, unit)
        if scores is None or len(scores) != 10:
            print(f"{name}: FAIL, it should return a list of 10 scores")
            return False
        right += max(range(10), key=lambda d: scores[d]) == digit
    counts = (mem.reads, unit.multiplies, unit.adds)
    good = right == 10 and counts == (expected_reads, 7840, 7840)
    print(f"{name}: {'PASS' if good else 'FAIL'}")
    print(f"  pictures named correctly: {right} of 10")
    print(f"  for one picture: {counts[0]:,} memory reads, {counts[1]:,} multiplies, {counts[2]:,} adds")
    if not good:
        print(f"  wanted: 10 of 10, {expected_reads:,} reads, 7,840 multiplies, 7,840 adds")
    return good


check("score_simple", module.score_simple, 15680)
check("score_reuse", module.score_reuse, 8624)
