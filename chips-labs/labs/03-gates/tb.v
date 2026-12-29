// Tester: you don't need to read or change this.
module tb;
  reg a, b;
  wire n, d, o, x;
  integer i, bad;

  my_not t1(a, n);
  my_and t2(a, b, d);
  my_or  t3(a, b, o);
  my_xor t4(a, b, x);

  initial begin
    bad = 0;
    for (i = 0; i < 4; i = i + 1) begin
      {a, b} = i;
      #1;
      if (n !== !a)     begin $display("WRONG NOT: a=%b gave %b", a, n); bad = bad + 1; end
      if (d !== (a & b)) begin $display("WRONG AND: a=%b b=%b gave %b", a, b, d); bad = bad + 1; end
      if (o !== (a | b)) begin $display("WRONG OR:  a=%b b=%b gave %b", a, b, o); bad = bad + 1; end
      if (x !== (a ^ b)) begin $display("WRONG XOR: a=%b b=%b gave %b", a, b, x); bad = bad + 1; end
    end
    if (bad == 0) $display("PASS: NOT, AND, OR and XOR are all correct");
    else $display("FAIL: %0d wrong answers", bad);
  end
endmodule
