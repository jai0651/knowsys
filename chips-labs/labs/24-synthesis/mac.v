// The multiply-accumulate unit: 8-bit pixel times 8-bit weight, added to a 32-bit total.
module mac(input clk, input clear,
           input [7:0] pixel, input [7:0] weight,
           output reg [31:0] total);
  always @(posedge clk) begin
    if (clear) total <= 0;
    else total <= total + pixel * weight;
  end
endmodule
