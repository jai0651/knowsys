// One cell of the array. It keeps one weight.
module mac_cell(
  input             clk,
  input             reset,
  input             load,      // 1 = take a new weight
  input      [7:0]  w_in,
  input      [7:0]  x_in,      // pixel from the left
  input      [31:0] sum_in,    // running sum from above
  output reg [7:0]  x_out,     // pixel to the right
  output reg [31:0] sum_out    // running sum downwards
);
  reg [7:0] weight;

  always @(posedge clk) begin
    if (load) weight <= w_in;
  end

  // YOUR JOB (part 1): write a second clocked block.
  // If reset is 1: x_out and sum_out become 0.
  // Otherwise: x_out takes x_in, and sum_out takes sum_in plus x_in times weight.

endmodule
