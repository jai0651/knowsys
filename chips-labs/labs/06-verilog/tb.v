// Checks both tasks over 784 ticks, one for each pixel of a picture.
module tb;
  reg clk = 0;
  reg reset = 1;
  reg enable = 0;
  reg [7:0] value = 0;
  wire [31:0] total;
  wire [7:0] q;

  integer i, expected, wrong_total, wrong_q;
  reg [7:0] one_ago, two_ago;

  accumulator acc(clk, reset, enable, value, total);
  delay2 line(clk, value, q);

  always #5 clk = ~clk;

  initial begin
    expected = 0;
    wrong_total = 0;
    wrong_q = 0;
    one_ago = 0;
    @(negedge clk);
    reset = 0;
    for (i = 0; i < 784; i = i + 1) begin
      value = (i * 37) % 251;          // made-up numbers
      enable = (i % 5 != 4);           // every fifth tick, don't add
      @(posedge clk);
      #1;
      if (enable) expected = expected + value;
      two_ago = one_ago;
      one_ago = value;
      if (total !== expected) begin
        wrong_total = wrong_total + 1;
        if (wrong_total <= 3)
          $display("accumulator, tick %0d: total should be %0d, got %0d", i + 1, expected, total);
      end
      if (i > 0 && q !== two_ago) begin
        wrong_q = wrong_q + 1;
        if (wrong_q <= 3)
          $display("delay2, tick %0d: q should be %0d, got %0d", i + 1, two_ago, q);
      end
      @(negedge clk);
    end
    reset = 1;
    @(negedge clk);
    if (total !== 0) begin
      wrong_total = wrong_total + 1;
      $display("accumulator: reset should bring total back to 0, got %0d", total);
    end

    if (wrong_total == 0) $display("PASS: accumulator");
    else $display("FAIL: accumulator, %0d wrong checks", wrong_total);
    if (wrong_q == 0) $display("PASS: delay2");
    else $display("FAIL: delay2, %0d wrong checks", wrong_q);
    $finish;
  end
endmodule
