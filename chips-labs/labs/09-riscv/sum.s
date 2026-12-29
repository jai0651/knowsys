# Your turn (step 2). Add up a list of numbers.
# Before it starts: x10 = address of the first number, x13 = how many there are,
# x14 = where to store the total. The list can be empty.
        sw   x0, 0(x14)        # stores 0, which is only right for an empty list
