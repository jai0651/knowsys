// One lane: multiply a pixel by a weight and add it to this lane's total.
// Weights can be negative. Pixels are 0 to 127.
module lane(input clk, input clear, input add,
            input [7:0] pixel, input [7:0] weight,
            output reg signed [31:0] total);
  wire [15:0] product = pixel * weight;   // TODO 1: this reads -1 as 255

  always @(posedge clk) begin
    if (clear) total <= 0;
    else if (add) total <= product;       // TODO 2: this forgets the old total
  end
endmodule
