# Labs for the chip course (/chips)

Each folder under `labs/` belongs to one chapter, and the chapter page gives the commands.
You need Python 3, Icarus Verilog (`brew install icarus-verilog`) and, for chapter 24, Yosys (`brew install yosys`).

After changing a lab, rebuild the download from the repository root:

    rm public/chips/chips-labs.zip && zip -rq public/chips/chips-labs.zip chips-labs -x '*__pycache__*'
