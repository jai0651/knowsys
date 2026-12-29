// Delays row 0 by 0 ticks, row 1 by 1, row 2 by 2 and row 3 by 3.
module skew(
  input        clk,
  input        reset,
  input  [7:0] in0, in1, in2, in3,
  output [7:0] out0, out1, out2, out3
);
  // YOUR JOB (part 2): right now nothing is delayed.
  // Put registers between in1 and out1 (one), in2 and out2 (two),
  // and in3 and out3 (three).
  assign out0 = in0;
  assign out1 = in1;
  assign out2 = in2;
  assign out3 = in3;
endmodule
