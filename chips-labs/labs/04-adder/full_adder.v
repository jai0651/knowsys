module full_adder(input a, input b, input cin, output sum, output cout);
  // Wires that stay inside this part:
  wire s1, c1, c2;

  // This places one half adder and connects its four wires, in order:
  //   half_adder first(a, b, s1, c1);
  // Add it, add a second one, then join c1 and c2 with an OR.

endmodule
