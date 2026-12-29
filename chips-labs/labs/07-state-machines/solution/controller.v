module controller(input clk, input reset, input start, input last,
                  output clear, output add, output done);
  localparam IDLE = 2'b00, CLEAR = 2'b01, ADD = 2'b10, DONE = 2'b11;
  reg [1:0] state, next;

  // the state register
  always @(posedge clk)
    if (reset) state <= IDLE;
    else       state <= next;

  // where to go on the next tick
  always @(*) begin
    next = state;
    case (state)
      IDLE:  if (start) next = CLEAR;
      CLEAR:            next = ADD;
      ADD:   if (last)  next = DONE;
      DONE:  if (start) next = CLEAR;
    endcase
  end

  // what to tell the datapath
  assign clear = (state == CLEAR);
  assign add   = (state == ADD);
  assign done  = (state == DONE);
endmodule
