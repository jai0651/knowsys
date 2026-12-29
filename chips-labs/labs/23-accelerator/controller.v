// Walks the address from 0 to 783 and tells the lanes when to add.
module controller(input clk, input start,
                  output reg [9:0] addr, output clear, output add,
                  output reg done);
  initial addr = 0;
  reg running = 0;
  reg last_read = 0;

  assign clear = start && !running;
  assign add = running;   // TODO 3: the memories answer one tick late

  always @(posedge clk) begin
    if (clear) begin
      running <= 1;
      addr <= 0;
    end else if (running) begin
      if (addr == 783) begin
        running <= 0;
        addr <= 0;
      end else addr <= addr + 1;
    end

    last_read <= running && addr == 783;
    done <= last_read;    // high for one tick, after the last add
  end
endmodule
