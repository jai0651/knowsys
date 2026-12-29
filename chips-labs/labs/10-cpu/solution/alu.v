// op: 00 add, 01 subtract, 10 AND, 11 OR
module alu(input [31:0] a, input [31:0] b, input [1:0] op,
           output reg [31:0] y, output zero);
  always @(*) begin
    case (op)
      2'b00: y = a + b;
      2'b01: y = a - b;
      2'b10: y = a & b;
      2'b11: y = a | b;
    endcase
  end

  assign zero = (y == 0);
endmodule
