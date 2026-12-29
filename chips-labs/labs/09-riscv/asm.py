"""Turns assembly text into 32-bit numbers. You don't need to change this file.

    python3 asm.py dot.s
"""
import sys


def reg(name):
    n = int(name[1:]) if name.startswith("x") else -1
    if not 0 <= n <= 31:
        raise ValueError(f"not a register: {name}")
    return n


def small(n, bits=12):
    """Check that n fits in a signed field, then keep its low bits."""
    if not -(1 << (bits - 1)) <= n < (1 << (bits - 1)):
        raise ValueError(f"{n} does not fit in {bits} bits")
    return n & ((1 << bits) - 1)


def fields(funct7, rs2, rs1, funct3, rd, opcode):
    return (funct7 << 25) | (rs2 << 20) | (rs1 << 15) | (funct3 << 12) | (rd << 7) | opcode


def encode(op, args, here, labels):
    if op in ("add", "mul"):
        rd, rs1, rs2 = map(reg, args)
        return fields(int(op == "mul"), rs2, rs1, 0, rd, 0b0110011)
    if op == "addi":
        imm = small(int(args[2]))
        return fields(imm >> 5, imm & 31, reg(args[1]), 0, reg(args[0]), 0b0010011)
    if op in ("lw", "sw"):
        offset, base = args[1].rstrip(")").split("(")
        imm = small(int(offset))
        if op == "lw":
            return fields(imm >> 5, imm & 31, reg(base), 2, reg(args[0]), 0b0000011)
        return fields(imm >> 5, reg(args[0]), reg(base), 2, imm & 31, 0b0100011)
    if op == "beq":
        imm = small(labels[args[2]] - here, 13)  # distance in bytes
        high = ((imm >> 12) << 6) | ((imm >> 5) & 63)
        low = (((imm >> 1) & 15) << 1) | ((imm >> 11) & 1)
        return fields(high, reg(args[1]), reg(args[0]), 0, low, 0b1100011)
    raise ValueError(f"unknown instruction: {op}")


def parse(text):
    """Returns the instructions as (line, op, args) and the address of every label."""
    lines, labels = [], {}
    for raw in text.splitlines():
        line = raw.split("#")[0].strip()
        if ":" in line:
            name, line = line.split(":", 1)
            labels[name.strip()] = 4 * len(lines)
            line = line.strip()
        if line:
            op, _, rest = line.partition(" ")
            lines.append((line, op, [a.strip() for a in rest.split(",")]))
    return lines, labels


def assemble(text):
    lines, labels = parse(text)
    return [encode(op, args, 4 * i, labels) for i, (_, op, args) in enumerate(lines)]


if __name__ == "__main__":
    source = open(sys.argv[1]).read()
    for i, ((line, _, _), word) in enumerate(zip(parse(source)[0], assemble(source))):
        print(f"{4 * i:3}  0x{word:08x}  {line}")
