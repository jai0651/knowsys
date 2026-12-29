module adder4(input [3:0] a, input [3:0] b, input cin, output [3:0] sum, output cout);
  wire c1, c2, c3;
  full_adder col0(a[0], b[0], cin, sum[0], c1);
  full_adder col1(a[1], b[1], c1,  sum[1], c2);
  full_adder col2(a[2], b[2], c2,  sum[2], c3);
  full_adder col3(a[3], b[3], c3,  sum[3], cout);
endmodule
