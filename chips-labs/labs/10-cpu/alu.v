// op: 00 add, 01 subtract, 10 AND, 11 OR
module alu(input [31:0] a, input [31:0] b, input [1:0] op,
           output reg [31:0] y, output zero);
  always @(*) begin
    case (op)
      2'b00: y = a + b;
      // TODO (step 1): the other three operations
      default: y = 0;
    endcase
  end

  assign zero = (y == 0);
endmodule
