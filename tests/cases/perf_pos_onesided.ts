// Positional integer variables (stored as int64, checked against ±2^50 after each write): writes that can only move the
// value one way get a one-sided check (codegen/posdir.rs). Every direction form, plus writes whose step sign is unknown.
function walk(code: number[], rounds: number): number {
  const st: number[] = [];
  for (let k = 0; k < 16; k++) st.push(0);
  let total = 0;
  for (let r = 0; r < rounds; r++) {
    let sp = 0;
    let pc = 0;
    while (pc < code.length) {
      const op = code[pc];
      pc = pc + 1;
      if (op === 0) { st[sp] = r + pc + 0.5; sp++; }
      else if (op === 1) { sp--; total += st[sp]; }
      else if (op === 2) { sp = sp + 2; st[sp - 1] = pc; }
      else if (op === 3) { sp = sp - 2; total += st[sp]; }
      else if (op === 4) { sp = 1 + sp; st[sp - 1] = 7; }
      else if (op === 5) { sp += 1; st[sp - 1] = 3; }
      else if (op === 6) { sp -= 1; total -= st[sp]; }
      else if (op === 7) { const d = (code[pc] & 7) - 2; pc = pc + 1; sp += d; }   // sign unknown: both sides checked
      else if (op === 8) { const k = code[pc] & 3; pc = pc + 1; sp -= k; sp += k; }
      else { pc = code.length; }
    }
    total += st[0];
  }
  return total;
}
console.log(walk([0, 0, 1, 2, 3, 4, 5, 6, 6, 0, 7, 3, 7, 1, 8, 2, 1, 9], 1000));
console.log(walk([2, 2, 3, 3, 0, 1, 7, 2, 8, 3], 10));
