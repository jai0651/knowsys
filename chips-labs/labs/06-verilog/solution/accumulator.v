module accumulator(input clk, input reset, input enable, input [7:0] value,
                   output reg [31:0] total);

  always @(posedge clk) begin
    if (reset)
      total <= 0;
    else if (enable)
      total <= total + value;
  end
endmodule
