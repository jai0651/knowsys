// Sends 784 jobs into your pipeline, one per tick, and checks each answer.
module tb;
  reg clk;
  reg [7:0] a, b, c, d;
  wire [7:0] y;
  integer i, wrong;

  pipe3 dut(clk, a, b, c, d, y);

  always #5 clk = ~clk;

  // The right answer for job number n.
  function [7:0] answer(input integer n);
    reg [7:0] p, q, r, s, t;
    begin
      p = n * 37 + 11;
      q = n * 5 + 3;
      r = n * 91 + 7;
      s = n * 13 + 1;
      t = p + q;
      answer = (t ^ r) + s;
    end
  endfunction

  initial begin
    clk = 0; wrong = 0;
    // 784 jobs, plus 2 extra ticks so the last ones can get out
    for (i = 0; i < 786; i = i + 1) begin
      a = i * 37 + 11;
      b = i * 5 + 3;
      c = i * 91 + 7;
      d = i * 13 + 1;
      @(negedge clk);   // one rising edge has passed
      if (i >= 2 && y !== answer(i - 2)) begin
        wrong = wrong + 1;
        if (wrong <= 3)
          $display("job %0d: got %0d, expected %0d", i - 1, y, answer(i - 2));
      end
    end
    if (wrong == 0) $display("PASS: 784 jobs in 786 ticks");
    else $display("FAIL: %0d of 784 jobs are wrong", wrong);
    $finish(0);
  end
endmodule
