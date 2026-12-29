# Add up a list of numbers.
# Before it starts: x10 = address of the first number, x13 = how many there are,
# x14 = where to store the total. The list can be empty.
        addi x12, x0, 0        # total = 0
loop:   beq  x13, x0, done
        lw   x5, 0(x10)
        add  x12, x12, x5
        addi x10, x10, 4
        addi x13, x13, -1
        beq  x0, x0, loop
done:   sw   x12, 0(x14)
