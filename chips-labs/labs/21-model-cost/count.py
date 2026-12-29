"""Count what a model asks of a chip.

Fill in the four functions, then run:  python3 check.py
Every number is float32 (4 bytes) and we leave out bias numbers.
"""

SIZE = 4  # bytes in one float32


def dense(inputs, outputs):
    """A layer where every input has its own weight for every output.

    Return (parameters, multiply_adds, bytes_moved).
    Bytes moved: read each weight once, read each input once, write each output once.
    """
    return None


def conv(height, width, channels, filters, k=3):
    """A k x k convolution over a height x width picture with `channels` numbers per dot.

    The edges are padded, so the output is height x width x filters.
    Return (parameters, multiply_adds, bytes_moved), counted as in dense().
    """
    return None


def token_layer(tokens, d, hidden):
    """One transformer layer, given `tokens` tokens at once.

    d is the length of each token's list, hidden is the feed-forward middle size.
    Return (parameters, multiply_adds, weight_bytes).
    """
    return None


def tokens_per_second(parameters, bytes_per_second):
    """Writing one token at a time, every weight is read once per token.

    Return the most tokens per second that the memory allows.
    """
    return None


if __name__ == "__main__":
    print("dense 784 -> 10:   ", dense(784, 10))
    print("conv 28x28, 8:     ", conv(28, 28, 1, 8))
    print("token layer, 1:    ", token_layer(1, 768, 3072))
    print("7 billion weights: ", tokens_per_second(7_000_000_000, 100e9), "tokens/s")
