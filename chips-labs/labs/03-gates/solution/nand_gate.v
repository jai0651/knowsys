// The one part you are given.
module nand_gate(input a, input b, output y);
  assign y = ~(a & b);
endmodule
