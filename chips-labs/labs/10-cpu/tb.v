// Runs two programs on your CPU and checks what they leave behind.
module tb;
  reg clk = 0;
  reg reset = 1;
  cpu dut(clk, reset);

  always #5 clk = ~clk;

  integer i, wrong, cycles, expected;

  task check(input [8*20:1] what, input [31:0] got, input [31:0] want);
    if (got !== want) begin
      wrong = wrong + 1;
      $display("  wrong: %0s should give %0d, got %0d", what, $signed(want), $signed(got));
    end
  endtask

  // hold reset for one edge, then run until the program reaches `stop`
  task run(input [31:0] stop);
    begin
      reset = 1;
      @(negedge clk);
      reset = 0;
      cycles = 0;
      while (dut.pc !== stop && cycles < 10000) begin
        @(negedge clk);
        cycles = cycles + 1;
      end
    end
  endtask

  initial begin
    // program 1: each instruction once
    $readmemh("test.hex", dut.imem.words, 0, 14);
    wrong = 0;
    dut.regs.x[10] = 0;
    run(56);
    check("addi", dut.regs.x[1], 12);
    check("add", dut.regs.x[3], 22);
    check("sub", dut.regs.x[4], 2);
    check("and", dut.regs.x[5], 8);
    check("or", dut.regs.x[6], 14);
    check("addi with -20", dut.regs.x[7], -8);
    check("sw", dut.dmem.words[16], 22);
    check("lw", dut.regs.x[8], 22);
    check("beq, not equal", dut.regs.x[9], 1);
    check("beq, equal (skips)", dut.regs.x[10], 0);
    check("last instruction", dut.regs.x[11], 7);
    if (wrong == 0) $display("PASS: every instruction");
    else $display("FAIL: %0d checks on single instructions", wrong);

    // program 2: add up 784 made-up products
    expected = 0;
    for (i = 0; i < 784; i = i + 1) begin
      dut.dmem.words[i] = (i * 37) % 251;
      expected = expected + (i * 37) % 251;
    end
    $readmemh("sum.hex", dut.imem.words, 0, 9);
    dut.regs.x[10] = 0;       // where the products start
    dut.regs.x[14] = 3136;    // where the total goes (word 784)
    run(36);
    if (dut.dmem.words[784] === expected)
      $display("PASS: the digit loop, total %0d in %0d cycles", expected, cycles);
    else
      $display("FAIL: the digit loop, total should be %0d, got %0d", expected, dut.dmem.words[784]);
    $finish(0);
  end
endmodule
