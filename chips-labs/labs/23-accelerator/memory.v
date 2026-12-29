// The two on-chip memories. You do not need to change this file.
// In both, the number comes out one tick after the address goes in.
module pixel_memory(input clk, input [9:0] addr, output reg [7:0] dout);
  reg [7:0] cells [0:783];
  always @(posedge clk) dout <= cells[addr];
endmodule

// Ten weight memories side by side: one address, ten weights out.
module weight_memory(input clk, input [9:0] addr, output reg [79:0] dout);
  reg [79:0] cells [0:783];
  always @(posedge clk) dout <= cells[addr];
endmodule
