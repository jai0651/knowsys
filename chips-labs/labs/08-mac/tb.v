// Checks mult8 on every input, then scores one made-up picture.
module tb;
  reg [7:0] a, b;
  wire [15:0] p;
  mult8 dut(a, b, p);

  reg clk = 0;
  reg write = 0, clear = 0, add = 0;
  reg [9:0] addr = 0;
  reg [7:0] din = 0, pixel = 0;
  wire [7:0] weight;
  wire [31:0] total;
  weight_memory mem(clk, write, addr, din, weight);
  mac unit(clk, clear, add, pixel, weight, total);

  integer i, wrong, expected;

  // one tick of the clock
  task tick;
    begin #5 clk = 1; #5 clk = 0; end
  endtask

  initial begin
    wrong = 0;
    for (i = 0; i < 65536; i = i + 1) begin
      {a, b} = i;
      #1;
      if (p !== a * b) begin
        wrong = wrong + 1;
        if (wrong <= 3)
          $display("wrong: %0d x %0d should be %0d, got %0d", a, b, a * b, p);
      end
    end
    if (wrong == 0) $display("PASS: multiplier, all 65536 cases");
    else $display("FAIL: multiplier, %0d of 65536 cases are wrong", wrong);

    // store 784 made-up weights
    write = 1;
    for (i = 0; i < 784; i = i + 1) begin
      addr = i;
      din = (i * 7) % 256;
      tick;
    end
    write = 0;

    clear = 1; tick; clear = 0;

    expected = 0;
    for (i = 0; i < 784; i = i + 1) begin
      addr = i;
      add = 0; tick;              // the memory fetches the weight
      pixel = (i * 13) % 256;
      add = 1; tick;              // the unit adds pixel x weight
      expected = expected + ((i * 13) % 256) * ((i * 7) % 256);
    end

    if (total === expected) $display("PASS: score is %0d", total);
    else $display("FAIL: score should be %0d, got %0d", expected, total);
  end
endmodule
