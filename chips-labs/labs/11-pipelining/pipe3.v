// Three stages that work out  y = ((a + b) ^ c) + d
// Stage 1 adds, stage 2 does the XOR, stage 3 adds again.
module pipe3(input clk,
             input [7:0] a, input [7:0] b, input [7:0] c, input [7:0] d,
             output reg [7:0] y);
  reg [7:0] s1, s2;   // pipeline registers for the partial answers

  // Something is missing: c and d have to wait for their turn too.

  always @(posedge clk) begin
    s1 <= a + b;      // stage 1
    s2 <= s1 ^ c;     // stage 2
    y  <= s2 + d;     // stage 3
  end
endmodule
