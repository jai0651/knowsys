// The whole accelerator, wired together. You do not need to change this file.
module accel(input clk, input start, output done, output [3:0] winner,
             output [319:0] totals);
  wire [9:0] addr;
  wire clear, add;
  wire [7:0] pixel;
  wire [79:0] weights;

  controller  boss(clk, start, addr, clear, add, done);
  pixel_memory  pixels(clk, addr, pixel);
  weight_memory table10(clk, addr, weights);

  // Make ten copies of the lane. Copy k gets weight k and drives total k.
  genvar k;
  generate
    for (k = 0; k < 10; k = k + 1) begin : lanes
      lane one(clk, clear, add, pixel, weights[8*k +: 8], totals[32*k +: 32]);
    end
  endgenerate

  picker pick(totals, winner);
endmodule
