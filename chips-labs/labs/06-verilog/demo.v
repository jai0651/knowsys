module demo(input clk, input reset, input [7:0] value, output reg [31:0] total);
  reg [7:0] held;

  always @(posedge clk) begin
    if (reset) begin
      held  <= 0;
      total <= 0;
    end else begin
      held  <= value;
      total <= total + held;
    end
  end
endmodule
