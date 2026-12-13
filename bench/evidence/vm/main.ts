// State machine / interpreter loop: the fetch-decode-execute loop of a small stack-based virtual machine.
// The bytecode is a fixed array; it computes the accumulation of fact*i*i (i counts down from 200 to 1), adding the result to total each round.
// The stack and memory slots are reused across rounds; what is measured is the pure interpreter loop (switch dispatch + array reads/writes), not allocation.
//
// Instructions: 0 PUSH imm, 1 ADD, 2 MUL, 3 DUP, 4 SWAP, 5 DROP, 6 LOAD addr, 7 STORE addr,
//       8 JNZ addr, 9 SUB, 10 HALT, 11 JMP addr, 12 JLT addr (pop b, pop a, jump if a<b),
//       13 JGT addr (pop b, pop a, jump if a>b)

function run(prog: number[], rounds: number): number {
  const st: number[] = [];
  for (let k = 0; k < 8; k++) st.push(0);
  const mem: number[] = [];
  for (let k = 0; k < 4; k++) mem.push(0);
  let total = 0;
  for (let r = 0; r < rounds; r++) {
    let sp = 0;
    let pc = 0;
    while (pc < prog.length) {
      const op = prog[pc];
      pc = pc + 1;
      switch (op) {
        case 0: {
          st[sp] = prog[pc];
          pc = pc + 1;
          sp = sp + 1;
          break;
        }
        case 1: {
          sp = sp - 1;
          st[sp - 1] = st[sp - 1] + st[sp];
          break;
        }
        case 2: {
          sp = sp - 1;
          st[sp - 1] = st[sp - 1] * st[sp];
          break;
        }
        case 3: {
          st[sp] = st[sp - 1];
          sp = sp + 1;
          break;
        }
        case 4: {
          const t = st[sp - 1];
          st[sp - 1] = st[sp - 2];
          st[sp - 2] = t;
          break;
        }
        case 5: {
          sp = sp - 1;
          break;
        }
        case 6: {
          st[sp] = mem[prog[pc]];
          pc = pc + 1;
          sp = sp + 1;
          break;
        }
        case 7: {
          sp = sp - 1;
          mem[prog[pc]] = st[sp];
          pc = pc + 1;
          break;
        }
        case 8: {
          sp = sp - 1;
          if (st[sp] !== 0) pc = prog[pc];
          else pc = pc + 1;
          break;
        }
        case 9: {
          sp = sp - 1;
          st[sp - 1] = st[sp - 1] - st[sp];
          break;
        }
        case 10: {
          pc = prog.length;
          break;
        }
        case 11: {
          pc = prog[pc];
          break;
        }
        case 12: {
          sp = sp - 2;
          if (st[sp] < st[sp + 1]) pc = prog[pc];
          else pc = pc + 1;
          break;
        }
        case 13: {
          sp = sp - 2;
          if (st[sp] > st[sp + 1]) pc = prog[pc];
          else pc = pc + 1;
          break;
        }
        default: {
          pc = prog.length;
          break;
        }
      }
    }
    total += mem[1];
  }
  return total;
}

// fact = 5! = 120 is placed into mem[0] first; mem[1] is the accumulator; mem[2] is the loop variable.
const prog: number[] = [
  0, 1, 0, 2, 2, 0, 3, 2, 0, 4, 2, 0, 5, 2, 7, 0,
  0, 0, 7, 1,
  0, 200, 7, 2,
  6, 0, 6, 2, 2, 6, 2, 2, 6, 1, 1, 7, 1,
  6, 2, 0, 1, 9, 7, 2,
  6, 2, 0, 0, 13, 24,
  10,
];

console.log("vm", run(prog, 30000));
