"""Measure your machine's roofline. Fill in the two functions marked TODO."""
import os
import subprocess

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # kernel.c is one folder up
KS = [1, 2, 4, 8, 16, 32, 64, 128]


def intensity(k):
    """FLOP per byte for kernel.c when it does k multiply-adds on each number."""
    return (2 * k) / 8  # 2 FLOP per multiply-add; 4 bytes read + 4 written


def roof(i, peak, bandwidth):
    """Highest possible GFLOP/s at intensity i. peak is GFLOP/s, bandwidth is GB/s."""
    return min(peak, bandwidth * i)


def build():
    exe = os.path.join(HERE, "kernel")
    subprocess.run(["cc", "-O3", os.path.join(HERE, "kernel.c"), "-o", exe], check=True)
    return exe


def main():
    if intensity(1) <= 0 or roof(1, 1, 1) <= 0:
        raise SystemExit("FAIL: fill in intensity() and roof() first.")
    for k, want in [(1, 0.25), (8, 2.0), (64, 16.0)]:
        if abs(intensity(k) - want) > 1e-9:
            raise SystemExit(f"FAIL: intensity({k}) gave {intensity(k)}, but it should be {want}.")
    for args, want in [((0.5, 100, 20), 10), ((50, 100, 20), 100)]:
        if abs(roof(*args) - want) > 1e-9:
            raise SystemExit(f"FAIL: roof{args} gave {roof(*args)}, but it should be {want}.")

    exe = build()
    measured = {}
    for k in KS:
        out = subprocess.run([exe, str(k)], capture_output=True, text=True, check=True)
        measured[k] = float(out.stdout)

    peak = max(measured.values())
    bandwidth = measured[1] / intensity(1)   # at k = 1 we assume memory is the limit
    print(f"compute roof : {peak:6.1f} GFLOP/s (best rate seen)")
    print(f"bandwidth    : {bandwidth:6.1f} GB/s (worked out from k = 1)")
    print(f"ridge point  : {peak / bandwidth:6.2f} FLOP per byte\n")
    print("   k  FLOP/byte  measured  roof says")
    for k in KS:
        i = intensity(k)
        r = roof(i, peak, bandwidth)
        bar = "#" * max(1, round(30 * measured[k] / peak))
        print(f"{k:4d}  {i:9.2f}  {measured[k]:8.1f}  {r:9.1f}  {bar}")


if __name__ == "__main__":
    main()
