# Score one digit: add up pixel times weight.
# Before it starts: x10 = address of the pixels, x11 = address of the weights,
# x14 = where to put the score.
        addi x12, x0, 0        # total = 0
        addi x13, x0, 784      # pairs left to do
loop:   beq  x13, x0, done     # none left? leave the loop
        lw   x5, 0(x10)        # fetch a pixel
        lw   x6, 0(x11)        # fetch its weight
        mul  x7, x5, x6        # multiply them
        add  x12, x12, x7      # add to the total
        addi x10, x10, 4       # next pixel
        addi x11, x11, 4       # next weight
        addi x13, x13, -1      # one fewer left
        beq  x0, x0, loop      # always jump back
done:   sw   x12, 0(x14)       # store the score
