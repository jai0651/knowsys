module demo_tb;
  reg clk = 0;
  reg reset = 1;
  reg [7:0] value = 0;
  wire [31:0] total;
  integer tick = 0;

  demo dut(clk, reset, value, total);

  always #5 clk = ~clk;          // flip the clock every 5 time units

  always @(posedge clk) begin    // after each rising edge, print a row
    #1;
    tick = tick + 1;
    $display("%4d %6d %5d %6d", tick, value, dut.held, total);
  end

  initial begin                  // the script: what to feed in, and when
    $display("tick  value  held  total");
    @(negedge clk);
    reset = 0;
    value = 5;
    @(negedge clk);
    value = 3;
    @(negedge clk);
    value = 7;
    @(negedge clk);
    value = 0;
    @(negedge clk);
    $finish;
  end
endmodule
