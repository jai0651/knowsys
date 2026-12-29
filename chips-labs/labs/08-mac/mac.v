// Multiply-accumulate unit: a multiplier, an adder and a register.
module mac(input clk, input clear, input add,
           input [7:0] pixel, input [7:0] weight,
           output reg [31:0] total);
  wire [15:0] product;
  mult8 m(pixel, weight, product);

  always @(posedge clk) begin
    if (clear) total <= 0;
    else if (add) total <= product;   // TODO: this forgets the old total
  end
endmodule
