"""A tiny DRAM timer. Working answer. Run from the lab folder: python3 check.py solution"""

ROW_BYTES = 8192
STEP_NS = 13.75  # close, open and pick each take this long


def read_time(addresses, banks):
    """Total ns to read these addresses, one at a time.

    For each address:
      row  = address // ROW_BYTES
      bank = row % banks
    Then look at what that bank has open:
      the same row  -> pick                  (1 step)
      nothing       -> open, pick            (2 steps)
      another row   -> close, open, pick     (3 steps)
    and remember that the bank now has this row open.
    """
    open_row = {}  # bank number -> row it has open
    total = 0.0
    for address in addresses:
        row = address // ROW_BYTES
        bank = row % banks
        if open_row.get(bank) == row:
            steps = 1
        elif bank not in open_row:
            steps = 2
        else:
            steps = 3
        total += steps * STEP_NS
        open_row[bank] = row
    return total
