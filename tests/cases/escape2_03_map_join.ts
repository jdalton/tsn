// xs.map(f).join(sep) without the mapped array (codegen/mapjoin.rs): order of callbacks, holes, separators, exceptions,
// non-ASCII pieces, nested joins, and the forms that keep the array (non-string callback, computed separator).
const log: string[] = [];
const xs = ["a", "bb", "ccc"];
console.log(xs.map((s) => s.toUpperCase()).join(""));
console.log(xs.map((s, i) => s + i).join());
console.log(xs.map((s) => `<${s}>`).join(", "));
console.log([].map((s: string) => s + "!").join("-") === "");
console.log([1, 2, 3].map((n) => String(n * 2)).join("+"));

// callbacks run in order, all of them, before anything else observes the result
const r = xs.map((s) => { log.push(s); return s.length > 1 ? s : ""; }).join("|");
console.log(r, log.join(","));

// holes: not visited, the empty string in the result
const h: string[] = ["x", "y"];
h.length = 4;
h[3] = "z";
let visits = 0;
console.log(JSON.stringify(h.map((s) => { visits++; return s + s; }).join("/")), visits);

// a throwing callback: the partial result is never seen
function boom(xs: string[]): string {
  return xs.map((s) => { if (s === "bb") throw new Error("boom at " + s); return s; }).join("");
}
try { console.log(boom(xs)); } catch (e) { console.log("caught", (e as Error).message); }

// non-ASCII and surrogate halves joined across pieces
console.log(["\uD83D", "\uDE00", "é"].map((s) => s).join(""));
console.log(["日本", "語"].map((s) => s + "·").join("—"));

// nested: a join inside the callback of a join
const grid = [["1", "2"], ["3"], []];
console.log(grid.map((row) => row.map((c) => c + c).join(",")).join(";"));

// class field receiver, recursion (minimatch's shape)
class Node2 {
  parts: (string | Node2)[] = [];
  src(): string { return "(" + this.parts.map((p) => (typeof p === "string" ? p : p.src())).join("") + ")"; }
}
const a = new Node2(); a.parts.push("x", "y");
const b = new Node2(); b.parts.push(a, "z", a);
console.log(b.src());

// kept as before: non-string callback results, a computed separator (evaluated after the callbacks)
console.log([1, 2].map((n) => n * 3).join("-"));
console.log(["p", "q"].map((s) => (s === "p" ? undefined : s)).join("."));
let sepCalls = "";
function sep(): string { sepCalls += "S"; return "#"; }
console.log(["m", "n"].map((s) => { sepCalls += s; return s; }).join(sep()), sepCalls);
const joined = xs.map((s) => s[0]).join("") + xs.map((s) => s.slice(-1)).join("");
console.log(joined);
