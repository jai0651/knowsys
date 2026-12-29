module delay2(input clk, input [7:0] d, output reg [7:0] q);
  reg [7:0] mid;

  always @(posedge clk) begin
    mid <= d;
    q   <= mid;
  end
endmodule
