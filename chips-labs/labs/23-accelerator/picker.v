// Finds which of the ten totals is the largest. You do not need to change this.
module picker(input [319:0] totals, output reg [3:0] winner);
  integer k;
  reg signed [31:0] best;

  always @(totals) begin
    winner = 0;
    best = totals[31:0];
    for (k = 1; k < 10; k = k + 1)
      if ($signed(totals[32*k +: 32]) > best) begin
        best = totals[32*k +: 32];
        winner = k;
      end
  end
endmodule
