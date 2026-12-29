// A 4 x 4 grid of cells. This file is finished; read it, don't change it.
module array4(
  input         clk,
  input         reset,
  input         load,
  input  [1:0]  load_row, load_col,   // which cell gets w_in
  input  [7:0]  w_in,
  input  [7:0]  x0, x1, x2, x3,       // one pixel for each row
  output [31:0] y0, y1, y2, y3        // one sum out of each column
);
  // x[r][c] is the pixel wire entering row r, column c.
  // s[r][c] is the sum wire entering row r, column c.
  wire [7:0]  x [0:3][0:4];
  wire [31:0] s [0:4][0:3];

  assign x[0][0] = x0;
  assign x[1][0] = x1;
  assign x[2][0] = x2;
  assign x[3][0] = x3;

  genvar r, c;
  generate
    for (c = 0; c < 4; c = c + 1) begin : top
      assign s[0][c] = 0;              // every column starts from 0
    end
    for (r = 0; r < 4; r = r + 1) begin : rows
      for (c = 0; c < 4; c = c + 1) begin : cols
        mac_cell u(
          .clk(clk), .reset(reset),
          .load(load && load_row == r && load_col == c),
          .w_in(w_in),
          .x_in(x[r][c]),   .sum_in(s[r][c]),
          .x_out(x[r][c+1]), .sum_out(s[r+1][c])
        );
      end
    end
  endgenerate

  assign y0 = s[4][0];
  assign y1 = s[4][1];
  assign y2 = s[4][2];
  assign y3 = s[4][3];
endmodule
