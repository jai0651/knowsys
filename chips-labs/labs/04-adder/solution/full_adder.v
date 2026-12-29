module full_adder(input a, input b, input cin, output sum, output cout);
  wire s1, c1, c2;
  half_adder first(a, b, s1, c1);
  half_adder second(s1, cin, sum, c2);
  assign cout = c1 | c2;
endmodule
