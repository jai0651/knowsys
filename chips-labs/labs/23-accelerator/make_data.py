"""Make int8 weights and test pictures, and work out the right answers in Python.

Everything is generated here, so there is nothing to download. The weights are
not trained: each digit's weights are built from a clean drawing of that digit.
"""
import random

SIDE = 28
# Which of seven straight strokes each digit uses (like a calculator display).
STROKES = ["abcdef", "bc", "abdeg", "abcdg", "bcfg",
           "acdfg", "acdefg", "abc", "abcdefg", "abcdfg"]
# stroke: (left, top, right, bottom), edges included
BOXES = {"a": (8, 4, 19, 6), "b": (17, 4, 19, 14), "c": (17, 13, 19, 23),
         "d": (8, 21, 19, 23), "e": (8, 13, 10, 23), "f": (8, 4, 10, 14),
         "g": (8, 12, 19, 14)}


def drawing(digit, dx=0, dy=0):
    """A clean 28 x 28 picture of a digit: 1 where there is ink."""
    pixels = [0] * (SIDE * SIDE)
    for stroke in STROKES[digit]:
        left, top, right, bottom = BOXES[stroke]
        for y in range(top, bottom + 1):
            for x in range(left, right + 1):
                pixels[(y + dy) * SIDE + x + dx] = 1
    return pixels


def make_weights():
    """Ten lists of 784 whole numbers from -127 to 127."""
    raw = []
    for d in range(10):
        ink = drawing(d)
        length = sum(ink) ** 0.5  # so digits with more ink get no head start
        raw.append([v / length for v in ink])
    average = [sum(column) / 10 for column in zip(*raw)]
    centred = [[v - a for v, a in zip(row, average)] for row in raw]
    biggest = max(abs(v) for row in centred for v in row)
    # Trained weights are rarely exactly zero, so sprinkle small values everywhere.
    rng = random.Random(8)
    return [[max(-127, min(127, round(v / biggest * 127) + rng.randint(-2, 2)))
             for v in row] for row in centred]


def make_picture(digit, rng):
    """A messy picture: nudged by up to one dot, uneven ink, some specks."""
    ink = drawing(digit, rng.randint(-1, 1), rng.randint(-1, 1))
    return [rng.randint(70, 127) if v else rng.randint(0, 25) for v in ink]


def main():
    rng = random.Random(23)
    weights = make_weights()
    digits = [d for d in range(10) for _ in range(2)]
    pictures = [make_picture(d, rng) for d in digits]

    # One line per pixel position: ten weights side by side, digit 9 on the left.
    with open("weights.hex", "w") as f:
        for i in range(784):
            f.write("".join(f"{weights[d][i] & 0xFF:02x}" for d in range(9, -1, -1)) + "\n")
    with open("pictures.hex", "w") as f:
        for picture in pictures:
            f.writelines(f"{v:02x}\n" for v in picture)

    right = 0
    with open("expected.hex", "w") as f:
        for digit, picture in zip(digits, pictures):
            scores = [sum(p * w for p, w in zip(picture, weights[d])) for d in range(10)]
            winner = scores.index(max(scores))
            right += winner == digit
            f.writelines(f"{s & 0xFFFFFFFF:08x}\n" for s in scores)
            f.write(f"{winner:08x}\n")
    print(f"made {len(pictures)} pictures; Python picks the drawn digit for {right} of them")


if __name__ == "__main__":
    main()
