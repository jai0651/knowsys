// One lane: multiply a pixel by a weight and add it to this lane's total.
// Weights can be negative. Pixels are 0 to 127.
module lane(input clk, input clear, input add,
            input [7:0] pixel, input [7:0] weight,
            output reg signed [31:0] total);
  // $signed tells Verilog that the top bit means "negative".
  wire signed [15:0] product = $signed(pixel) * $signed(weight);

  always @(posedge clk) begin
    if (clear) total <= 0;
    else if (add) total <= total + product;
  end
endmodule
