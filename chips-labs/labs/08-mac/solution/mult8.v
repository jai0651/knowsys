// An 8-bit by 8-bit array multiplier: one row for each bit of b.
module mult8(input [7:0] a, input [7:0] b, output [15:0] p);
  wire [15:0] wa = a;   // a, padded with 0s to 16 bits

  wire [15:0] row0 = b[0] ? (wa << 0) : 16'd0;
  wire [15:0] row1 = b[1] ? (wa << 1) : 16'd0;
  wire [15:0] row2 = b[2] ? (wa << 2) : 16'd0;
  wire [15:0] row3 = b[3] ? (wa << 3) : 16'd0;
  wire [15:0] row4 = b[4] ? (wa << 4) : 16'd0;
  wire [15:0] row5 = b[5] ? (wa << 5) : 16'd0;
  wire [15:0] row6 = b[6] ? (wa << 6) : 16'd0;
  wire [15:0] row7 = b[7] ? (wa << 7) : 16'd0;

  assign p = row0 + row1 + row2 + row3 + row4 + row5 + row6 + row7;
endmodule
