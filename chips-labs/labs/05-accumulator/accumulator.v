// Keeps a running total: one pixel is added at every rising edge of clk.
module accumulator(input clk, input reset, input [7:0] pixel,
                   output reg [19:0] total);
  wire [19:0] next;

  // 1. The adder: next is total plus pixel.

  // 2. The register: at every rising edge, total takes next,
  //    or 0 when reset is 1.

endmodule
