// Loads the program and made-up data, runs the GPU, checks the totals.
module tb;
  parameter LANES = 4;
  reg clk = 0;
  reg reset = 1;
  wire done;
  integer i, cycles, total, expected;

  gpu #(.LANES(LANES)) dut(.clk(clk), .reset(reset), .done(done));

  always #5 clk = ~clk;

  initial begin
    for (i = 0; i < 64; i = i + 1)   dut.imem[i] = 0;
    for (i = 0; i < 2048; i = i + 1) dut.dmem[i] = 0;
    $readmemh("program.hex", dut.imem, 0, 12);

    expected = 0;
    for (i = 0; i < 784; i = i + 1) begin
      dut.dmem[i]       = (i * 7) % 256;   // made-up pixel
      dut.dmem[784 + i] = (i * 3) % 11;    // made-up weight
      expected = expected + ((i * 7) % 256) * ((i * 3) % 11);
    end

    @(negedge clk);
    reset = 0;
    cycles = 0;
    while (done !== 1'b1 && cycles < 20000) begin
      @(negedge clk);
      cycles = cycles + 1;
    end

    total = 0;
    for (i = 0; i < LANES; i = i + 1) begin
      $display("thread %0d stored %0d", i, $signed(dut.dmem[1568 + i]));
      total = total + dut.dmem[1568 + i];
    end

    if (done !== 1'b1)
      $display("FAIL: the program never reached HALT");
    else if (total !== expected)
      $display("FAIL: total is %0d, should be %0d", total, expected);
    else
      $display("PASS: total %0d with %0d lanes in %0d cycles", total, LANES, cycles);
    $finish;
  end
endmodule
