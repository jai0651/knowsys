// Feeds 784 made-up pixels into your accumulator and checks every total.
module tb;
  reg clk, reset;
  reg [7:0] pixel;
  wire [19:0] total;
  integer i, expected, wrong;

  accumulator dut(clk, reset, pixel, total);

  always #5 clk = ~clk;   // the clock: flips every 5 time units

  initial begin
    clk = 0; reset = 1; pixel = 0;
    expected = 0; wrong = 0;
    @(negedge clk);       // one rising edge has passed with reset on
    reset = 0;
    for (i = 0; i < 784; i = i + 1) begin
      pixel = (i * 37 + 11) % 256;
      expected = expected + pixel;
      @(negedge clk);
      if (total !== expected[19:0]) begin
        wrong = wrong + 1;
        if (wrong <= 3)
          $display("tick %0d: pixel %0d, total %0d, expected %0d", i + 1, pixel, total, expected);
      end
    end
    if (wrong == 0) $display("PASS: 784 pixels added, total %0d", total);
    else $display("FAIL: %0d of 784 ticks are wrong", wrong);
    $finish(0);
  end
endmodule
