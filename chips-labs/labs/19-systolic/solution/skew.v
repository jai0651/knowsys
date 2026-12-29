// Delays row 0 by 0 ticks, row 1 by 1, row 2 by 2 and row 3 by 3.
module skew(
  input        clk,
  input        reset,
  input  [7:0] in0, in1, in2, in3,
  output [7:0] out0, out1, out2, out3
);
  reg [7:0] a1;
  reg [7:0] b1, b2;
  reg [7:0] c1, c2, c3;

  always @(posedge clk) begin
    if (reset) begin
      a1 <= 0;
      b1 <= 0; b2 <= 0;
      c1 <= 0; c2 <= 0; c3 <= 0;
    end else begin
      a1 <= in1;
      b1 <= in2; b2 <= b1;
      c1 <= in3; c2 <= c1; c3 <= c2;
    end
  end

  assign out0 = in0;
  assign out1 = a1;
  assign out2 = b2;
  assign out3 = c3;
endmodule
