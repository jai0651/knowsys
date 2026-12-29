// One lane: 16 registers of its own, plus its own adder and multiplier.
module lane #(parameter ID = 0, parameter LANES = 4) (
  input         clk,
  input  [31:0] instr,    // the same instruction every lane gets
  input         my_turn,  // 1 when the memory is serving this lane
  input  [31:0] rdata,    // the word coming back from memory
  output [31:0] addr,     // the address this lane wants
  output [31:0] wdata,    // the word this lane wants to store
  output        less      // is register ra smaller than register rb?
);
  wire [3:0]  op  = instr[31:28];
  wire [3:0]  rd  = instr[27:24];
  wire [3:0]  ra  = instr[23:20];
  wire [3:0]  rb  = instr[19:16];
  wire [15:0] imm = instr[15:0];

  reg [31:0] r [0:15];

  assign addr  = r[ra] + imm;
  assign wdata = r[rb];
  assign less  = r[ra] < r[rb];

  always @(posedge clk) begin
    case (op)
      // TASK 1a: add TID (op 1), my thread number
      // TASK 1b: add NTH (op 2), the number of threads
      4'h3: r[rd] <= imm;                     // LI    a constant
      4'h4: r[rd] <= r[ra] + r[rb];           // ADD
      // TASK 1c: add MUL (op 5)
      4'h6: if (my_turn) r[rd] <= rdata;      // LW    load
      default: ;                              // SW, BLT, HALT write no register
    endcase
  end
endmodule
