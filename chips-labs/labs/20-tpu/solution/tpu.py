"""A very small model of a TPU-like chip running the digit program."""
import math
import random

GRID = 256                   # the multiplier grid is GRID x GRID
PEAK = 65536 * 700_000_000   # multiply-adds per second, first TPU
BYTES_PER_SECOND = 34e9      # from weight memory, first TPU


def tile_count(inputs, outputs, grid):
    """How many grid-sized loads an inputs x outputs table of weights needs."""
    return math.ceil(inputs / grid) * math.ceil(outputs / grid)


def run_tiled(pictures, weights, grid):
    """Score every picture, using one grid-sized block of weights at a time.

    weights[i][j] is the weight from pixel i to digit j.
    """
    inputs, outputs = len(weights), len(weights[0])
    totals = [[0] * outputs for _ in pictures]   # the accumulators
    for top in range(0, inputs, grid):
        for left in range(0, outputs, grid):
            # one tile is loaded once, then every picture goes through it
            for p, picture in enumerate(pictures):
                for i in range(top, min(top + grid, inputs)):
                    for j in range(left, min(left + grid, outputs)):
                        totals[p][j] += picture[i] * weights[i][j]
    return totals


def multiply_adds_per_second(batch):
    """Best speed when each fetched weight byte is used `batch` times."""
    return min(PEAK, BYTES_PER_SECOND * batch)


if __name__ == "__main__":
    random.seed(0)
    weights = [[random.randint(-127, 127) for _ in range(10)] for _ in range(784)]
    pictures = [[random.randint(0, 127) for _ in range(784)] for _ in range(3)]
    print("scores of picture 0:", run_tiled(pictures, weights, GRID)[0])
    tiles = tile_count(784, 10, GRID)
    print(f"tiles: {tiles}, grid cells holding a weight: {7840 / (tiles * GRID * GRID):.1%}")
    print("batch   share of peak")
    for batch in (1, 10, 200, 1350, 2888):
        print(f"{batch:5}   {multiply_adds_per_second(batch) / PEAK:.2%}")
