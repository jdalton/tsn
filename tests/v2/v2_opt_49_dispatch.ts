export {};
// Loops around a switch (the way to the switch is repeated at every back edge), and counters that are checked as indices
// instead of at the loop's header.
function run(prog: number[], limit: number): string {
  const st: number[] = [0, 0, 0, 0, 0, 0, 0, 0];
  let pc = 0;
  let sp = 0;
  let n = 0;
  let trace = "";
  while (pc < prog.length) {
    const op = prog[pc];
    pc = pc + 1;
    if (++n > limit) return "limit pc=" + pc + " sp=" + sp + " " + st.join(",");
    switch (op) {
      case 0:
        st[sp] = prog[pc];
        pc = pc + 1;
        sp = sp + 1;
        break;
      case 1:
        sp = sp - 1;
        st[sp - 1] = st[sp - 1] + st[sp];
        break;
      case 2:
        sp = sp - 1;
        st[sp - 1] = st[sp - 1] - st[sp];
        break;
      case 3:
        st[sp] = st[sp - 1];
        sp = sp + 1;
        break;
      case 4:
        sp = sp - 1;
        if (st[sp] !== 0) pc = prog[pc];
        else pc = pc + 1;
        continue;
      case 5:
        sp = sp - 1;
        break;
      case 6:
        pc = prog[pc];
        break;
      case 7:
        sp = sp + prog[pc];
        pc = pc + 1;
        break;
      default:
        trace += "?" + op;
        if (trace.length > 60) return trace;
    }
  }
  return trace + " pc=" + pc + " sp=" + sp + " " + st.join(",");
}

// count down from 50000, adding up
const down = [0, 0, 0, 50000, 3, 4, 11, 5, 6, 24, 0, 0, 1, 2, 0, 1, 2, 3, 4, 11, 5, 6, 24];
for (let k = 0; k < 3; k++) console.log(run(down, 1000000));
console.log(run([0, 5, 3, 1, 3, 1], 100));
console.log(run([0, 1.5, 1.5, NaN, -0, 2.25, 0, -1, 1, 8, 9, 1e300, -3], 100)); // ops that are no case
console.log(run([0, 7, 6, 0.5], 100)); // a fractional pc
console.log(run([0, 7, 6, -4, 5], 12)); // a negative pc
console.log(run([0, 1, 5, 5, 5, 5, 0, 9], 100)); // a negative sp: properties "-1" …
console.log(run([0, 1, 7, 4503599627370496, 0, 3, 7, -1, 5], 100)); // a huge sp
console.log(run([7, 9007199254740992, 7, 1, 7, 1, 7, -9007199254740000, 0, 3], 100)); // past 2^53
console.log(run([6, 9007199254740993, 0], 100));
console.log(run([6, NaN, 0], 100));

// a counter that only grows, never an index on every turn: past 2^53 it stops growing
function grow(ops: number[], by: number): string {
  let x = 0;
  let hits = 0;
  const a = [1, 2, 3, 4];
  for (let i = 0; i < ops.length; i++) {
    switch (ops[i]) {
      case 0: x = x + 1; break;
      case 1: x = x - 1; break;
      case 2: hits += a[x] === undefined ? 0 : a[x]; break;
      case 3: x = x + 4503599627370496; break;
      case 4: x = by; break;
      case 5: continue;
    }
  }
  return x + " " + hits;
}
const warm: number[] = [];
for (let i = 0; i < 3000; i++) warm.push(i % 2, 2, 5, 0, 2, 1);
console.log(grow(warm, 0), grow(warm.concat([3, 3, 3, 0, 0, 0, 2, 4, 2]), 2), grow(warm.concat([4, 2, 0, 0, 1, 1, 2]), -0));
console.log(grow([3, 3, 0, 0, 0, 1], 0), grow([4, 0, 2, 2], 0.5), grow([4, 2, 1, 2], NaN));

// a state machine over a string, one inside another loop
function words(s: string): string {
  let state = 0;
  let w = 0, d = 0, other = 0;
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      switch (state) {
        case 0: if (c > 64) { state = 1; w++; } else if (c > 47 && c < 58) state = 2; else if (c === 33) state = 4; break;
        case 1: if (c < 65) state = c === 33 ? 3 : 0; break;
        case 2: d++; if (c < 48) state = 0; break;
        case 3: other++; state = r; break;
        default: state = 0; other += 10;
      }
    }
  }
  return w + " " + d + " " + other + " " + state;
}
console.log(words("abc 123 de! f 4 !! gh"), words(""), words("!".repeat(50)));

// the switch at the header itself; elements that change kind while the loop runs
function poll(q: (number | string)[]): string {
  let i = 0;
  let out = "";
  for (;;) {
    switch (q[i]) {
      case 0: i = i + 1; out += "a"; break;
      case 1: i = i + 2; out += "b"; break;
      case 2: q[i] = "x"; i = 0; break;
      case 3: q[i] = 0; break;
      case 4: return out + " " + i;
      case "x": i = i + 1; out += "x"; break;
      case 5: q.push(0, 4); i = i + 1; break;
      default: return out + " default " + i + " " + q[i];
    }
    if (out.length > 200) return out;
  }
}
console.log(poll([0, 0, 1, 9, 3, 0, 2, 5, 4]), poll([0, 1, 0]), poll([0, 5, 0]), poll(["x", 3, 2, "y"]));
