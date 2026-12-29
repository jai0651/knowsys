module my_not(input a, output y);
  nand_gate g1(a, a, y);
endmodule

module my_and(input a, input b, output y);
  wire m;
  nand_gate g1(a, b, m);
  nand_gate g2(m, m, y);
endmodule

module my_or(input a, input b, output y);
  wire na, nb;
  nand_gate g1(a, a, na);
  nand_gate g2(b, b, nb);
  nand_gate g3(na, nb, y);
endmodule

module my_xor(input a, input b, output y);
  wire m, p, q;
  nand_gate g1(a, b, m);
  nand_gate g2(a, m, p);
  nand_gate g3(b, m, q);
  nand_gate g4(p, q, y);
endmodule
