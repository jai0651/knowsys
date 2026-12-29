// An 8-bit by 8-bit array multiplier: one row for each bit of b.
module mult8(input [7:0] a, input [7:0] b, output [15:0] p);
  wire [15:0] wa = a;   // a, padded with 0s to 16 bits

  wire [15:0] row0 = b[0] ? (wa << 0) : 16'd0;
  // TODO: write row1 to row7 in the same way

  assign p = row0;      // TODO: add up all eight rows
endmodule
