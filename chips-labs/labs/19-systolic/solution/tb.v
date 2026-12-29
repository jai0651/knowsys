// Loads the weights, streams four pictures in, and checks every score.
module tb;
  reg clk = 0;
  reg reset = 1, load = 0;
  reg [1:0] load_row, load_col;
  reg [7:0] w_in;
  reg [7:0] in0 = 0, in1 = 0, in2 = 0, in3 = 0;
  wire [7:0] x0, x1, x2, x3;
  wire [31:0] y0, y1, y2, y3;

  skew   sk(clk, reset, in0, in1, in2, in3, x0, x1, x2, x3);
  array4 ar(clk, reset, load, load_row, load_col, w_in, x0, x1, x2, x3, y0, y1, y2, y3);

  always #5 clk = ~clk;

  integer weight [0:15];   // row by row: 4 pixels x 4 digits
  integer pixel  [0:15];   // picture by picture: 4 pictures x 4 pixels
  integer i, t, p, c, r, want, wrong;
  reg [31:0] y [0:3];

  initial begin
    weight[0]=2;  weight[1]=0;  weight[2]=1;  weight[3]=1;
    weight[4]=0;  weight[5]=1;  weight[6]=2;  weight[7]=0;
    weight[8]=1;  weight[9]=3;  weight[10]=0; weight[11]=1;
    weight[12]=1; weight[13]=0; weight[14]=1; weight[15]=2;
    pixel[0]=1;  pixel[1]=2;  pixel[2]=0;  pixel[3]=1;    // picture A
    pixel[4]=0;  pixel[5]=1;  pixel[6]=3;  pixel[7]=1;    // picture B
    pixel[8]=2;  pixel[9]=0;  pixel[10]=1; pixel[11]=1;   // picture C
    pixel[12]=1; pixel[13]=1; pixel[14]=1; pixel[15]=0;   // picture D

    // load one weight per tick, with reset held on
    for (i = 0; i < 16; i = i + 1) begin
      @(negedge clk);
      load = 1; load_row = i / 4; load_col = i % 4; w_in = weight[i];
    end
    @(negedge clk);
    load = 0;
    reset = 0;

    wrong = 0;
    $display("tick | bottom of columns 0 to 3");
    for (t = 0; t < 10; t = t + 1) begin
      // all four pixels of picture t arrive together; zeros after the last one
      in0 = (t < 4) ? pixel[4*t + 0] : 0;
      in1 = (t < 4) ? pixel[4*t + 1] : 0;
      in2 = (t < 4) ? pixel[4*t + 2] : 0;
      in3 = (t < 4) ? pixel[4*t + 3] : 0;
      @(posedge clk);
      #1;
      $display("%4d | %4d %4d %4d %4d", t, y0, y1, y2, y3);
      y[0] = y0; y[1] = y1; y[2] = y2; y[3] = y3;
      for (c = 0; c < 4; c = c + 1) begin
        p = t - 3 - c;   // the picture whose score is due out of column c
        if (p >= 0 && p < 4) begin
          want = 0;
          for (r = 0; r < 4; r = r + 1)
            want = want + pixel[4*p + r] * weight[4*r + c];
          if (y[c] !== want) begin
            wrong = wrong + 1;
            if (wrong <= 4)
              $display("     wrong: picture %0d, column %0d: got %0d, want %0d", p, c, y[c], want);
          end
        end
      end
      @(negedge clk);
    end

    if (wrong == 0) $display("PASS: all 16 scores are correct");
    else            $display("FAIL: %0d of 16 scores are wrong", wrong);
    $finish;
  end
endmodule
