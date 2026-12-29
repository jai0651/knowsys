// Finished parts. You do not need to change this file.

// 32 registers of 32 bits. x0 always reads as 0.
module regfile(input clk, input write,
               input [4:0] rs1, input [4:0] rs2, input [4:0] rd,
               input [31:0] wd, output [31:0] rd1, output [31:0] rd2);
  reg [31:0] x [0:31];

  assign rd1 = (rs1 == 0) ? 32'd0 : x[rs1];
  assign rd2 = (rs2 == 0) ? 32'd0 : x[rs2];

  always @(posedge clk)
    if (write && rd != 0) x[rd] <= wd;
endmodule

// 1024 words of 32 bits. The address counts bytes, so we drop its two
// lowest bits to get the word number. Reading needs no clock edge.
module memory(input clk, input write, input [31:0] addr,
              input [31:0] wd, output [31:0] rd);
  reg [31:0] words [0:1023];

  assign rd = words[addr[11:2]];

  always @(posedge clk)
    if (write) words[addr[11:2]] <= wd;
endmodule
