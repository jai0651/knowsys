// A very small GPU: one front end, LANES lanes, one memory port.
module gpu #(parameter LANES = 4) (
  input  clk,
  input  reset,
  output done
);
  reg [31:0] imem [0:63];     // the program
  reg [31:0] dmem [0:2047];   // the data

  reg [5:0] pc;               // which instruction we're on
  reg [7:0] turn;             // which lane the memory is serving

  wire [31:0] instr  = imem[pc];
  wire [3:0]  op     = instr[31:28];
  wire        is_mem = (op == 4'h6) || (op == 4'h7);   // LW or SW

  wire [31:0] addr  [0:LANES-1];
  wire [31:0] wdata [0:LANES-1];
  wire        less  [0:LANES-1];

  // The one memory port: it looks at one lane's address at a time.
  wire [31:0] rdata = dmem[addr[turn]];

  genvar i;
  generate
    for (i = 0; i < LANES; i = i + 1) begin : lanes
      lane #(.ID(i), .LANES(LANES)) u (
        .clk(clk), .instr(instr), .my_turn(turn == i), .rdata(rdata),
        .addr(addr[i]), .wdata(wdata[i]), .less(less[i])
      );
    end
  endgenerate

  assign done = (op == 4'h0);                          // HALT

  always @(posedge clk) begin
    if (reset) begin
      pc   <= 0;
      turn <= 0;
    end else if (is_mem) begin
      if (op == 4'h7) dmem[addr[turn]] <= wdata[turn]; // SW
      if (turn == LANES - 1) begin                     // everyone served
        turn <= 0;
        pc   <= pc + 1;
      end else begin
        turn <= turn + 1;
      end
    end else if (op == 4'h8) begin                     // BLT: lane 0 decides
      pc <= less[0] ? instr[5:0] : pc + 1;
    end else if (!done) begin
      pc <= pc + 1;
    end
  end
endmodule
