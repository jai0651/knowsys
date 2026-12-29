"""One way to fill in count.py."""

SIZE = 4  # bytes in one float32


def dense(inputs, outputs):
    parameters = inputs * outputs
    multiply_adds = parameters  # each weight is used once
    moved = (parameters + inputs + outputs) * SIZE
    return parameters, multiply_adds, moved


def conv(height, width, channels, filters, k=3):
    parameters = k * k * channels * filters
    multiply_adds = height * width * parameters  # each weight is used at every place
    numbers = parameters + height * width * channels + height * width * filters
    return parameters, multiply_adds, numbers * SIZE


def token_layer(tokens, d, hidden):
    parameters = 4 * d * d + 2 * d * hidden
    pairs = tokens * (tokens + 1) // 2  # each token looks at itself and earlier ones
    multiply_adds = tokens * parameters + pairs * 2 * d
    return parameters, multiply_adds, parameters * SIZE


def tokens_per_second(parameters, bytes_per_second):
    return bytes_per_second / (parameters * SIZE)


if __name__ == "__main__":
    print("dense 784 -> 10:   ", dense(784, 10))
    print("conv 28x28, 8:     ", conv(28, 28, 1, 8))
    print("token layer, 1:    ", token_layer(1, 768, 3072))
    print("7 billion weights: ", tokens_per_second(7_000_000_000, 100e9), "tokens/s")
