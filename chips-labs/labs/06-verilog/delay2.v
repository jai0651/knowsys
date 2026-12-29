// Task 2. q should show what d was two rising edges ago.
// Right now it's only one edge behind. Fix it.
module delay2(input clk, input [7:0] d, output reg [7:0] q);
  reg [7:0] mid;

  always @(posedge clk) begin
    mid = d;
    q   = mid;
  end
endmodule
