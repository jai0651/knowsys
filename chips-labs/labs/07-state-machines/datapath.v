// The part that does the work. It never decides anything: it obeys clear and add.
// You don't need to change this file.
module datapath(input clk, input clear, input add,
                output last, output reg [31:0] total);
  reg [9:0] i;               // which position we're at: 10 bits, so 0 to 1023
  reg [7:0] value [0:1023];  // 1,024 numbers of 8 bits each, filled by tb.v

  assign last = (i == 783);  // 1 while we're at the final position, 783

  always @(posedge clk) begin
    if (clear) begin
      i     <= 0;
      total <= 0;
    end else if (add) begin
      total <= total + value[i];
      i     <= i + 1;
    end
  end
endmodule
