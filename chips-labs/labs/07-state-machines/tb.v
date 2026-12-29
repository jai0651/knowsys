// Runs your controller on two pictures, one after the other, and checks each total.
module tb;
  reg clk = 0, reset = 1, start = 0;
  wire clear, add, done, last;
  wire [31:0] total;
  integer wrong = 0;

  controller c(clk, reset, start, last, clear, add, done);
  datapath   d(clk, clear, add, last, total);

  always #5 clk = ~clk;   // one tick every 10 time units

  task run_picture(input integer number, input integer step, input integer size);
    integer p, expected, ticks;
    begin
      expected = 0;
      for (p = 0; p < 1024; p = p + 1) begin
        if (p < 784) begin
          d.value[p] = (p * step) % size;   // made-up numbers to add
          expected = expected + d.value[p];
        end else
          d.value[p] = 99;                  // not part of the picture
      end

      @(negedge clk) start = 1;             // press start for one tick
      @(negedge clk) start = 0;
      ticks = 1;
      while (done !== 1 && ticks < 2000) begin
        @(negedge clk) ticks = ticks + 1;
      end

      if (done !== 1) begin
        $display("picture %0d: FAIL, done never came (waited 2000 ticks)", number);
        wrong = wrong + 1;
      end else begin
        repeat (5) @(negedge clk);          // the answer has to stay put
        if (done !== 1 || total !== expected) begin
          $display("picture %0d: FAIL, total is %0d, should be %0d", number, total, expected);
          wrong = wrong + 1;
        end else
          $display("picture %0d: total %0d is right, done after %0d ticks", number, total, ticks);
      end
    end
  endtask

  initial begin
    repeat (2) @(negedge clk);
    reset = 0;
    run_picture(1, 7, 5);
    run_picture(2, 3, 4);
    if (wrong == 0) $display("PASS");
    else $display("FAIL");
    $finish;
  end
endmodule
