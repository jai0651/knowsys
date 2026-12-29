"""A tiny RISC-V interpreter. Finish the five TODOs, then run: python3 check.py"""


def signed(value, bits):
    """Read the low bits of value as a two's complement number."""
    value &= (1 << bits) - 1
    return value - (1 << bits) if value >> (bits - 1) else value


def imm_i(word):
    return signed(word >> 20, 12)


def imm_s(word):
    # TODO 1: sw splits its 12-bit number in two. The high 7 bits sit where funct7
    # would be, and the low 5 bits sit where rd would be. Glue them together,
    # then pass the result through signed(..., 12).
    raise NotImplementedError("imm_s")


def imm_b(word):
    return signed(
        ((word >> 31) << 12) | (((word >> 7) & 1) << 11)
        | (((word >> 25) & 63) << 5) | (((word >> 8) & 15) << 1), 13)


def run(program, regs, memory, max_steps=100_000):
    """Obeys the program until the program counter leaves it. Returns the number of instructions run."""
    pc = 0
    steps = 0
    while 0 <= pc < 4 * len(program):
        word = program[pc // 4]

        opcode = word & 127
        rd = (word >> 7) & 31
        funct3 = (word >> 12) & 7
        rs1 = (word >> 15) & 31
        rs2 = (word >> 20) & 31
        funct7 = word >> 25

        next_pc = pc + 4
        result = None  # set this to write register rd

        if opcode == 0b0110011 and funct3 == 0 and funct7 == 0:  # add
            result = regs[rs1] + regs[rs2]
        elif opcode == 0b0110011 and funct3 == 0 and funct7 == 1:  # mul
            # TODO 2: like add, but multiply.
            raise NotImplementedError("mul")
        elif opcode == 0b0010011 and funct3 == 0:  # addi
            # TODO 3: a register plus the number imm_i(word).
            raise NotImplementedError("addi")
        elif opcode == 0b0000011 and funct3 == 2:  # lw
            # TODO 4: result comes from memory[address].
            raise NotImplementedError("lw")
        elif opcode == 0b0100011 and funct3 == 2:  # sw
            # TODO 4 (continued): put regs[rs2] into memory[address].
            raise NotImplementedError("sw")
        elif opcode == 0b1100011 and funct3 == 0:  # beq
            # TODO 5: if the two registers are equal, change next_pc.
            raise NotImplementedError("beq")
        else:
            raise ValueError(f"unknown instruction 0x{word:08x} at address {pc}")

        if result is not None and rd != 0:  # x0 stays 0
            regs[rd] = signed(result, 32)

        pc = next_pc
        steps += 1
        if steps > max_steps:
            raise RuntimeError("too many steps: is a loop never ending?")
    return steps
