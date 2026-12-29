// The same unit with a register between the multiplier and the adder (chapter 11's idea).
module mac(input clk, input clear,
           input [7:0] pixel, input [7:0] weight,
           output reg [31:0] total);
  reg [15:0] product;
  always @(posedge clk) begin
    if (clear) product <= 0;
    else product <= pixel * weight;

    if (clear) total <= 0;
    else total <= total + product;
  end
endmodule
