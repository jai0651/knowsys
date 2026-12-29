module accumulator(input clk, input reset, input [7:0] pixel,
                   output reg [19:0] total);
  wire [19:0] next;

  assign next = total + pixel;

  always @(posedge clk)
    if (reset) total <= 0;
    else       total <= next;
endmodule
