// Comprehensive test of do-while fetch-execute, switch opcode dispatch (including case fallthrough) and default handling unknown instructions.
const program = [1, 2, 3, 1, 2, 4, 2, 3, 9, 1, 3];
let pc = 0;
let acc = 3;
let errors = 0;
let steps = 0;
let trace = "";
do {
  const op = program[pc];
  steps++;
  switch (op) {
    case 1:
      acc += 2;
    case 2:
      acc *= 3;
      break;
    case 3:
      acc -= 5;
      break;
    case 4:
      acc %= 11;
      break;
    default:
      errors++;
      acc += 100;
      break;
  }
  trace += acc + "/";
  pc++;
} while (pc < program.length);
console.log("steps", steps, "pc", pc, "acc", acc, "errors", errors);
console.log("trace", trace);

function opName(op: number): string {
  switch (op) {
    case 1:
    case 2:
      return "mul";
    case 3:
      return "sub";
    case 4:
      return "mod";
    default:
      return "unknown";
  }
}
let names = "";
for (const code of program) {
  names += opName(code) + ",";
}
console.log("names", names);
