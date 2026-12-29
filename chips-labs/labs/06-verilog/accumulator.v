// Task 1. On each rising edge of clk:
//   if reset is 1, total becomes 0
//   otherwise, if enable is 1, total grows by value
//   otherwise, total stays as it is
module accumulator(input clk, input reset, input enable, input [7:0] value,
                   output reg [31:0] total);

  // your always block goes here

endmodule
