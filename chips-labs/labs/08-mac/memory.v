// 1024 slots of 8 bits each. You do not need to change this file.
module weight_memory(input clk, input write, input [9:0] addr,
                     input [7:0] din, output reg [7:0] dout);
  reg [7:0] cells [0:1023];

  always @(posedge clk) begin
    if (write) cells[addr] <= din;
    dout <= cells[addr];   // the number comes out one tick after the address
  end
endmodule
