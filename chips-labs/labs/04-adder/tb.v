// Tries every input and compares your adder with ordinary addition.
module tb;
  reg [3:0] a, b;
  reg cin;
  wire [3:0] sum;
  wire cout;
  integer i, expected, wrong;

  adder4 dut(a, b, cin, sum, cout);

  initial begin
    wrong = 0;
    for (i = 0; i < 512; i = i + 1) begin
      {cin, a, b} = i;
      #1;
      expected = a + b + cin;
      if ({cout, sum} !== expected[4:0]) begin
        wrong = wrong + 1;
        if (wrong <= 5)
          $display("wrong: %0d + %0d + %0d should be %0d, got %b", a, b, cin, expected, {cout, sum});
      end
    end
    if (wrong == 0) $display("PASS: all 512 cases are correct");
    else $display("FAIL: %0d of 512 cases are wrong", wrong);
  end
endmodule
