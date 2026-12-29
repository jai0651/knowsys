module adder4(input [3:0] a, input [3:0] b, input cin, output [3:0] sum, output cout);
  // a[0] is the rightmost bit of a, a[3] the leftmost.
  wire c1, c2, c3;

  // This places the rightmost column:
  //   full_adder col0(a[0], b[0], cin, sum[0], c1);
  // Add it, then three more, passing each carry along. The last one drives cout.

endmodule
