"""python3 check.py  checks the three pieces in hazards.py"""
import hazards


def guesses(cls, history):
    p, out = cls(), ""
    for c in history:
        out += "T" if p.predict() else "N"
        p.update(c == "T")
    return out


failures = 0


def check(name, got, want):
    global failures
    if got != want:
        failures += 1
        print(f"FAIL {name}: expected {want}, got {got}")


for op, distance, forwarding, want in [
    ("add", 1, False, 2), ("add", 2, False, 1), ("add", 3, False, 0),
    ("lw", 1, False, 2), ("add", 1, True, 0), ("addi", 2, True, 0),
    ("lw", 1, True, 1), ("lw", 2, True, 0),
]:
    check(f"stalls({op!r}, {distance}, {forwarding})",
          hazards.stalls(op, distance, forwarding), want)

# a loop that goes round 4 times, run 3 times over
history = "TTTN" * 3
check("OneBit guesses for " + history, guesses(hazards.OneBit, history), "NTTTNTTTNTTT")
check("TwoBit guesses for " + history, guesses(hazards.TwoBit, history), "NTTTTTTTTTTT")

print("PASS: all checks are correct" if not failures else f"{failures} check(s) failed")
