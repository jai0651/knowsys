"""Find the slowest path in a netlist. Usage: python3 timing.py [mac.json]"""
import json
import sys

# Made-up delays in picoseconds (ps). Real kits list many numbers per cell.
DELAY = {"INV": 10, "BUF": 15, "NAND": 15, "NOR": 18, "XOR": 30}
CLOCK_TO_Q = 40   # after the clock edge, a flip-flop takes this long to change Q
SETUP = 30        # D must be steady this long before the next clock edge


def load(path):
    """Return (gates, ends).

    gates maps each wire that a gate drives to (cell type, [input wires]).
    ends lists the wires that go into the D pin of a flip-flop.
    Any wire that is not in gates starts a path: it comes from a flip-flop,
    or from pixel and weight, which we pretend come from flip-flops too.
    """
    with open(path) as f:
        cells = json.load(f)["modules"]["mac"]["cells"].values()
    gates, ends = {}, []
    for cell in cells:
        kind, pins = cell["type"], cell["connections"]
        if kind == "DFF":
            ends.append(pins["D"][0])
        else:
            inputs = [pins[name][0] for name in ("A", "B") if name in pins]
            gates[pins["Y"][0]] = (kind, inputs)
    return gates, ends


def arrival(wire, gates, seen):
    """Time in ps, counted from the clock edge, at which this wire is settled.

    seen is a dictionary for remembering answers, so each wire is worked out once.
    """
    if wire not in gates:
        return CLOCK_TO_Q
    if wire not in seen:
        kind, inputs = gates[wire]
        seen[wire] = DELAY[kind] + max(arrival(w, gates, seen) for w in inputs)
    return seen[wire]


def shortest_period(path):
    gates, ends = load(path)
    seen = {}
    return max(arrival(wire, gates, seen) for wire in ends) + SETUP


def check():
    """A tiny circuit worked out by hand: two XOR gates and one NAND."""
    gates = {"x": ("XOR", ["a", "b"]), "y": ("XOR", ["x", "c"]), "z": ("NAND", ["y", "a"])}
    got = arrival("z", gates, {})
    want = 40 + 30 + 30 + 15
    if got != want:
        print(f"FAIL: on the tiny test circuit, wire z should settle at {want} ps, you got {got} ps")
        sys.exit(1)
    print("PASS: tiny test circuit")


if __name__ == "__main__":
    check()
    path = sys.argv[1] if len(sys.argv) > 1 else "mac.json"
    period = shortest_period(path)
    print(f"{path}: shortest clock period {period} ps, fastest clock {1000 / period:.2f} GHz")
