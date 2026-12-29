module cpu(input clk, input reset);
  // fetch
  reg  [31:0] pc;
  wire [31:0] instr;
  memory imem(clk, 1'b0, pc, 32'd0, instr);

  // cut the instruction into its fields
  wire [6:0] opcode = instr[6:0];
  wire [4:0] rd     = instr[11:7];
  wire [2:0] funct3 = instr[14:12];
  wire [4:0] rs1    = instr[19:15];
  wire [4:0] rs2    = instr[24:20];

  // the three immediate layouts, each stretched to 32 bits
  wire [31:0] imm_i = {{20{instr[31]}}, instr[31:20]};
  wire [31:0] imm_s = {{20{instr[31]}}, instr[31:25], instr[11:7]};
  wire [31:0] imm_b = {{20{instr[31]}}, instr[7], instr[30:25], instr[11:8], 1'b0};

  // control unit
  reg reg_write, use_imm, mem_write, from_mem, branch;
  reg [1:0] alu_op;

  always @(*) begin
    reg_write = 0; use_imm = 0; mem_write = 0;
    from_mem = 0;  branch = 0;  alu_op = 2'b00;
    case (opcode)
      7'b0110011: begin                 // add, sub, and, or
        reg_write = 1;
        case (funct3)
          3'b000: alu_op = instr[30] ? 2'b01 : 2'b00;
          3'b111: alu_op = 2'b10;
          3'b110: alu_op = 2'b11;
        endcase
      end
      7'b0010011: begin reg_write = 1; use_imm = 1; end               // addi
      7'b0000011: begin reg_write = 1; use_imm = 1; from_mem = 1; end // lw
      7'b0100011: begin mem_write = 1; use_imm = 1; end               // sw
      7'b1100011: begin branch = 1; alu_op = 2'b01; end               // beq
    endcase
  end

  // datapath
  wire [31:0] rd1, rd2, alu_y, mem_rd;
  wire zero;

  wire [31:0] imm    = mem_write ? imm_s : imm_i;
  wire [31:0] b      = use_imm ? imm : rd2;
  wire [31:0] result = from_mem ? mem_rd : alu_y;

  regfile regs(clk, reg_write & ~reset, rs1, rs2, rd, result, rd1, rd2);
  alu     math(rd1, b, alu_op, alu_y, zero);
  memory  dmem(clk, mem_write & ~reset, alu_y, rd2, mem_rd);

  wire [31:0] next_pc = (branch && zero) ? pc + imm_b : pc + 4;

  always @(posedge clk)
    if (reset) pc <= 0;
    else       pc <= next_pc;
endmodule
