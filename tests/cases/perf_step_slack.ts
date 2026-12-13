// An upper bound from the loop condition, after which there are only writes that "add a non-negative constant" (step_slack in src/codegen/inarrow.rs): the upper bound is relaxed by the sum of these constants.
// Results must match Node; places where the value crosses 32 bits are tested specifically (if the relaxation undercounts, the variable would be wrongly stored as int32_t).

// 1. Interpreter loop: pc is incremented by one in each switch branch, and the branches are mutually exclusive
function interp(prog: number[]): number {
  let pc = 0, acc = 0;
  while (pc < prog.length) {
    const op = prog[pc];
    pc = pc + 1;
    switch (op) {
      case 0:
        acc += prog[pc];
        pc = pc + 1;
        break;
      case 1:
        if (acc < 10) pc = prog[pc]; // Backward jump (the program guarantees the target is later)
        else pc = pc + 1;
        break;
      case 2:
        acc = acc * 2;
        break;
      default:
        pc = prog.length;
        break;
    }
  }
  return acc + pc;
}
console.log("interp", interp([0, 3, 1, 5, 2, 0, 4, 1, 9, 2, 0, 1, 9, 3]));

// 2. Crossing 32 bits: the condition is x < 2147483640, and the body adds 100 and 1000
function big(): number {
  let x = 2147483000, n = 0;
  while (x < 2147483640) {
    x = x + 1;
    if (n % 3 === 0) x += 100;
    else x = x + 7;
    x += 1000;
    n++;
  }
  return x * 2 + n;
}
console.log("big", big());

// 3. An inner loop where both if/else sides add: the next iteration still passes through first, so it cannot be treated as mutually exclusive
function inner(): number {
  let x = 0, t = 0;
  while (x < 2147483600) {
    for (let k = 0; k < 3; k++) {
      if (k === 1) x += 1;
      else x = x + 1000000000;
      t += x % 7;
    }
  }
  return x + t;
}
console.log("inner", inner());

// 4. A fall-through case: the previous branch has no break and falls through
function fall(sel: number): number {
  let i = 2147483000;
  while (i < 2147483640) {
    switch (sel) {
      case 0:
        i += 500;
      case 1:
        i = i + 300;
        break;
      default:
        i++;
    }
  }
  return i;
}
console.log("fall", fall(0), fall(1), fall(5));
