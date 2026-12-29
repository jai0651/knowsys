"""python3 check.py            checks your dram.py
python3 check.py solution   checks the answer"""
import os
import random
import sys

here = os.path.dirname(os.path.abspath(__file__))
if len(sys.argv) > 1:
    sys.path.insert(0, os.path.join(here, sys.argv[1]))
from dram import ROW_BYTES, read_time

BANKS = 16

CASES = [  # what, addresses, banks, expected ns
    ("one read with nothing open", [0], 1, 27.5),
    ("two reads in one row", [0, 64], 1, 41.25),
    ("two rows, one bank", [0, ROW_BYTES], 1, 68.75),
    ("two rows, two banks", [0, ROW_BYTES], 2, 55.0),
    ("back to an open row", [0, ROW_BYTES, 64], 2, 68.75),
]
for what, addresses, banks, want in CASES:
    got = read_time(addresses, banks)
    if got != want:
        sys.exit(f"FAIL: {what}: expected {want} ns, got {got}")
print(f"PASS: all {len(CASES)} small cases are correct\n")

in_order = list(range(0, 1024 * 1024, 64))
lines_per_row = ROW_BYTES // 64
jumping = [a for start in range(lines_per_row) for a in in_order[start::lines_per_row]]
shuffled = in_order[:]
random.Random(1).shuffle(shuffled)

print(f"Reading {len(in_order):,} lines of 64 bytes (1 MiB), one at a time:")
for name, order in [("in order", in_order), ("jumping a row each", jumping), ("shuffled", shuffled)]:
    print(f"  {name:20} {read_time(order, BANKS):>9,.0f} ns in the DRAM grid")
