// switch dispatches directly on integers: non-integer values (fractions, NaN, -0) must match the === result.
function name(v: number): string {
  switch (v) {
    case 0:
      return "zero";
    case 1:
      return "one";
    case -1:
      return "minus one";
    case 2:
    case 3:
      return "two or three";
    case 1000000:
      return "million";
    case 9007199254740992:
      return "2^53";
    default:
      return "other";
  }
}
console.log(name(0), "|", name(-0), "|", name(1), "|", name(-1), "|", name(2), "|", name(3), "|", name(1000000), "|", name(9007199254740992), "|", name(9007199254740993));
console.log(name(0.5), "|", name(NaN), "|", name(Infinity), "|", name(-Infinity), "|", name(1e300), "|", name(2.0000000001), "|", name(4), "|", name(-2));

// Fallthrough, default in the middle, no default
function fall(v: number): string {
  let out = "";
  switch (v) {
    case 1:
      out += "a";
    case 2:
      out += "b";
      break;
    default:
      out += "d";
    case 3:
      out += "c";
  }
  return out;
}
function nodef(v: number): number {
  let r = -1;
  switch (v) {
    case 10:
      r = 1;
      break;
    case 20:
      r = 2;
  }
  return r;
}
console.log(fall(1), fall(2), fall(3), fall(4), fall(1.5), fall(NaN), nodef(10), nodef(20), nodef(30), nodef(10.5));

// switch on integer variables, continue / break inside loops
const N = 12;
let acc = "";
for (let i = 0; i < N; i++) {
  switch (i % 4) {
    case 0:
      acc += "z";
      continue;
    case 1:
      acc += "o";
      break;
    case 2:
      if (i > 8) break;
      acc += "t";
    default:
      acc += ".";
  }
  acc += i;
}
console.log(acc);

// case that is not a constant, is a non-integer, or is duplicated: fall back to the original one-by-one comparison
function odd(v: number, k: number): string {
  switch (v) {
    case k:
      return "k";
    case 1.5:
      return "frac";
    case 2:
      return "two";
    case 2:
      return "never";
    default:
      return "none";
  }
}
console.log(odd(7, 7), odd(1.5, 0), odd(2, 0), odd(3, 0), odd(NaN, NaN));

// Small interpreter: opcodes are read out of an array (they are double)
function run(code: number[]): number {
  let pc = 0;
  let a = 0;
  let steps = 0;
  while (pc < code.length && steps < 1000) {
    const op = code[pc];
    pc++;
    steps++;
    switch (op) {
      case 0:
        a += code[pc];
        pc++;
        break;
      case 1:
        a *= 2;
        break;
      case 2:
        if (a < 100) pc = code[pc];
        else pc++;
        break;
      case 3:
        return a;
      default:
        a -= 0.5;
    }
  }
  return a;
}
console.log(run([0, 3, 1, 2, 0, 3]), run([0, 1, 7, 1, 0.5, 3]), run([]), run([9, 9, 3]));
