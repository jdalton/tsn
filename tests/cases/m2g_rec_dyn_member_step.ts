// ++ / -- on a member of a dictionary of dynamic values (pi tui editor.ts `this.state.cursorLine++` once the ostruct fallback
// stores EditorState as such a dictionary): read the key, ToNumber, store the stepped number back; a missing key gives NaN and is created.
const d: Record<string, any> = { n: 1, s: "4" };
d.n++;
++d.n;
const a = d.n--;
const b = --d.n;
d.s++;
d["t"] = 7;
d["t"]--;
const c = d.missing++;
console.log(d.n, a, b, d.s, d.t, c, d.missing, JSON.stringify(d), Object.keys(d).join(","));
class Ed {
  state: Record<string, any> = { line: 0, col: 3 };
  down(): number { this.state.line++; return this.state.line; }
  up(): number { return --this.state.line; }
}
const e = new Ed();
console.log(e.down(), e.down(), e.up(), JSON.stringify(e.state));
