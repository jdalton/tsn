// Test array-mutating methods on arrays with an uncertain element type: push, pop, shift, unshift, splice, concat, then check the contents.
function show(xs: unknown[]): string {
  let out = "";
  for (const x of xs) out += (out === "" ? "" : ",") + (x === null ? "null" : x === undefined ? "undef" : typeof x === "object" ? "obj" : typeof x + ":" + String(x));
  return "[" + out + "]";
}
const xs: unknown[] = [];
xs.push(1);
xs.push("two", true);
xs.unshift(null);
console.log(show(xs), xs.length);
const last = xs.pop();
const first = xs.shift();
console.log(typeof last, last === true, first === null, show(xs));
xs.push({ a: 1 }, [2, 3], undefined, 4.5);
const removed = xs.splice(1, 2, "in", "place");
console.log(show(removed), show(xs));
const joined = xs.concat([9, "z"]);
console.log(show(joined), joined.length, xs.length);
const emptied: unknown[] = [];
console.log(emptied.pop() === undefined, emptied.shift() === undefined, emptied.length);
type Lit = string | number;
const lits: Lit[] = [3, "b", 1, "a"];
lits.push(2);
lits.sort((a, b) => (String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0));
console.log(lits.join("|"), lits.indexOf("a"), lits.includes(3));
