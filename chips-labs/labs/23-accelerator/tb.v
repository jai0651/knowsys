// Runs 20 pictures and compares every score with Python's.
module tb;
  reg clk = 0, start = 0;
  wire done;
  wire [3:0] winner;
  wire [319:0] totals;
  accel dut(clk, start, done, winner, totals);

  always #5 clk = ~clk;

  reg [7:0] pictures [0:20*784-1];
  reg [31:0] expected [0:20*11-1];
  integer p, i, k, ticks, wrong, shown;

  initial begin
    // A shortcut only a test can take: fill the memories directly.
    $readmemh("weights.hex", dut.table10.cells);
    $readmemh("pictures.hex", pictures);
    $readmemh("expected.hex", expected);
    wrong = 0;
    shown = 0;
    for (p = 0; p < 20; p = p + 1) begin
      for (i = 0; i < 784; i = i + 1) dut.pixels.cells[i] = pictures[p*784 + i];

      @(negedge clk) start = 1;
      @(negedge clk) start = 0;
      ticks = 1;
      while (done !== 1 && ticks < 2000) begin
        @(negedge clk) ticks = ticks + 1;
      end

      for (k = 0; k < 10; k = k + 1)
        if (totals[32*k +: 32] !== expected[p*11 + k]) begin
          wrong = wrong + 1;
          if (shown < 3) begin
            shown = shown + 1;
            $display("picture %0d, digit %0d: Python says %0d, your chip says %0d",
                     p, k, $signed(expected[p*11 + k]), $signed(totals[32*k +: 32]));
          end
        end
      if (winner !== expected[p*11 + 10][3:0]) wrong = wrong + 1;
    end

    if (wrong == 0)
      $display("PASS: 20 pictures match Python, %0d ticks each", ticks);
    else
      $display("FAIL: %0d answers differ from Python", wrong);
    $finish(0);
  end
endmodule
