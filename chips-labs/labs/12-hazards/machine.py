"""A tiny pipeline cycle counter. You don't need to edit this file.

It runs a short RISC-V-like program to get the right values, and asks your
two pieces in hazards.py how many cycles the pipeline would have to waste.
"""

FLUSH_COST = 2   # cycles thrown away after a wrong guess


class Instr:
    def __init__(self, text):
        self.text = text
        parts = text.replace(",", " ").replace("(", " ").replace(")", " ").split()
        self.op, a = parts[0], parts[1:]
        reg = lambda s: int(s[1:])
        self.rd, self.reads, self.imm, self.target = None, (), 0, None
        if self.op == "addi":                      # addi rd, rs1, number
            self.rd, self.reads, self.imm = reg(a[0]), (reg(a[1]),), int(a[2])
        elif self.op in ("add", "mul"):            # add rd, rs1, rs2
            self.rd, self.reads = reg(a[0]), (reg(a[1]), reg(a[2]))
        elif self.op == "lw":                      # lw rd, offset(rs1)
            self.rd, self.imm, self.reads = reg(a[0]), int(a[1]), (reg(a[2]),)
        elif self.op == "sw":                      # sw rs2, offset(rs1)
            self.imm, self.reads = int(a[1]), (reg(a[2]), reg(a[0]))
        elif self.op == "bne":                     # bne rs1, rs2, label
            self.reads, self.target = (reg(a[0]), reg(a[1])), a[2]
        else:
            raise ValueError("unknown instruction: " + text)


def load(source):
    code, labels = [], {}
    for line in source.strip().splitlines():
        line = line.split("#")[0].strip()
        if line.endswith(":"):
            labels[line[:-1]] = len(code)
        elif line:
            code.append(Instr(line))
    return code, labels


def run(source, memory, stalls, predictor=None, forwarding=True):
    """predictor is a class; None means 'always guess not taken'."""
    code, labels = load(source)
    regs = [0] * 32
    pc = 0
    slot = 0            # the cycle in which the current instruction is decoded
    last_writer = {}    # register -> (instruction, its slot)
    guessers = {}       # one predictor for each branch in the program
    count = {"instructions": 0, "stalls": 0, "branches": 0, "wrong": 0}

    while pc < len(code):
        ins = code[pc]
        slot += 1
        wait = 0
        for r in ins.reads:
            if r != 0 and r in last_writer:
                producer, when = last_writer[r]
                wait = max(wait, stalls(producer.op, slot - when, forwarding))
        slot += wait
        count["stalls"] += wait
        count["instructions"] += 1

        v = [regs[r] for r in ins.reads]
        nxt, result = pc + 1, None
        if ins.op == "addi":
            result = v[0] + ins.imm
        elif ins.op == "add":
            result = v[0] + v[1]
        elif ins.op == "mul":
            result = v[0] * v[1]
        elif ins.op == "lw":
            result = memory.get(v[0] + ins.imm, 0)
        elif ins.op == "sw":
            memory[v[0] + ins.imm] = v[1]
        elif ins.op == "bne":
            taken = v[0] != v[1]
            guess = False
            if predictor:
                p = guessers.setdefault(pc, predictor())
                guess = p.predict()
                p.update(taken)
            count["branches"] += 1
            if guess != taken:
                count["wrong"] += 1
                slot += FLUSH_COST
            if taken:
                nxt = labels[ins.target]

        if ins.rd:
            regs[ins.rd] = result
            last_writer[ins.rd] = (ins, slot)
        pc = nxt

    # the last instruction still has Execute, Memory and Write back to go,
    # and the first one spent a cycle in Fetch before it reached Decode
    count["cycles"] = slot + 4
    return count, regs
