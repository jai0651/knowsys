"""Checks count.py.  Use `python3 check.py solution` to check the worked answer."""
import pathlib
import sys

here = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(here / "solution" if "solution" in sys.argv[1:] else here))
import count  # noqa: E402

TESTS = [
    ("dense", (784, 10), (7840, 7840, 34536)),
    ("dense", (3, 2), (6, 6, 44)),
    ("conv", (28, 28, 1, 8), (72, 56448, 28512)),
    ("conv", (56, 56, 1, 8), (72, 225792, 113184)),
    ("conv", (4, 4, 3, 2), (54, 864, 536)),
    ("token_layer", (1, 768, 3072), (7077888, 7079424, 28311552)),
    ("token_layer", (1024, 768, 3072), (7077888, 8053850112, 28311552)),
    ("tokens_per_second", (25_000_000, 100e9), 1000.0),
]

failed = set()
for name, args, want in TESTS:
    got = getattr(count, name)(*args)
    if got != want and name not in failed:
        failed.add(name)
        print(f"FAIL {name}{args}: got {got}, want {want}")
for name in dict.fromkeys(t[0] for t in TESTS):
    if name not in failed:
        print(f"PASS {name}")
