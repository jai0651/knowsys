"""Check your functions.   python3 check.py            (your code)
                           python3 check.py solution   (the answers)
"""
import importlib
import sys

sys.dont_write_bytecode = True
import digits

q = importlib.import_module("solution.quant" if "solution" in sys.argv[1:] else "quant")

failed = []


def check(name, got, want):
    if got is None:
        print(f"{name}: not written yet")
    elif got != want:
        print(f"{name}: FAIL")
        print(f"  got  {got}")
        print(f"  want {want}")
    else:
        print(f"{name}: ok")
        return
    failed.append(name)


got = q.scale_and_zero(-1.0, 3.0)
check("scale_and_zero", got and (round(got[0], 6), got[1]), (round(4 / 255, 6), -64))
check("quantize", q.quantize([-100.0, -1.0, 0.0, 1.0, 100.0], 0.5, 10), [-128, 8, 10, 12, 127])
check("int_total", q.int_total([2, -3, 1], [-128, 0, 127], -128), -129)
check("prune", q.prune([[0.5, -0.1, 0.2], [-0.9, 0.05, 0.3]], 0.5), [[0.5, 0.0, 0.0], [-0.9, 0.0, 0.3]])
check("storage_bytes", q.storage_bytes([[0, 5, 0, 0], [0, 0, -2, 0]]), (8, 6, 3))

if failed:
    print(f"{len(failed)} of 5 parts still to fix")
    sys.exit(1)

print("\nTraining ten sets of weights on 1,000 made-up pictures...")
train_set = digits.pictures(1000, seed=1)
test_set = digits.pictures(1000, seed=2)
weights = digits.train(train_set)

pixel_scale, pixel_zero = q.scale_and_zero(0.0, 1.0)
codes = [(q.quantize(p, pixel_scale, pixel_zero), label) for p, label in test_set]


def float_right(rows):
    right = 0
    for pixels, label in test_set:
        scores = digits.score(rows, pixels)
        right += scores.index(max(scores)) == label
    return right


def int8_right(rows):
    scales = [max(abs(w) for w in row) / 127 for row in rows]
    qrows = [q.quantize(row, s, 0) for row, s in zip(rows, scales)]
    right, biggest = 0, 0
    for qpixels, label in codes:
        totals = [q.int_total(row, qpixels, pixel_zero) for row in qrows]
        biggest = max(biggest, max(abs(t) for t in totals))
        # Each digit has its own scale, so convert back before comparing.
        scores = [t * s * pixel_scale for t, s in zip(totals, scales)]
        right += scores.index(max(scores)) == label
    return right, biggest


print("pictures named correctly, out of 1,000 the training never saw")
print(f"  float weights:              {float_right(weights)}")
right, biggest = int8_right(weights)
print(f"  int8 weights and pixels:    {right}")
print(f"  biggest total seen: {biggest:,}, which needs {biggest.bit_length() + 1} bits with its sign")

for fraction in (0.5, 0.8):
    cut = q.prune(weights, fraction)
    again = digits.train(train_set, rounds=3, start=cut)
    dense, positions, bitmask = q.storage_bytes(again)
    print(f"\n{fraction:.0%} of the weights set to zero")
    print(f"  int8, straight after cutting:   {int8_right(cut)[0]}")
    print(f"  int8, after more training:      {int8_right(again)[0]}")
    print(f"  bytes: dense {dense:,}, positions {positions:,}, bitmask {bitmask:,}")

print("\nAll 5 parts work.")
