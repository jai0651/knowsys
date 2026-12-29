// Three stages that work out  y = ((a + b) ^ c) + d
// Stage 1 adds, stage 2 does the XOR, stage 3 adds again.
module pipe3(input clk,
             input [7:0] a, input [7:0] b, input [7:0] c, input [7:0] d,
             output reg [7:0] y);
  reg [7:0] s1, s2;   // pipeline registers for the partial answers

  reg [7:0] c1;       // c, held for stage 2
  reg [7:0] d1, d2;   // d, held for stage 2 and then stage 3

  always @(posedge clk) begin
    s1 <= a + b;      // stage 1
    c1 <= c;
    d1 <= d;
    s2 <= s1 ^ c1;    // stage 2
    d2 <= d1;
    y  <= s2 + d2;    // stage 3
  end
endmodule
