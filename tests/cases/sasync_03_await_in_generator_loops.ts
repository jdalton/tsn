// yield inside for-of over a string and a Map in a generator
function* chars(s: string): Generator<string> {
  for (const c of s) {
    yield c + "!";
  }
}
function* pairs(m: Map<string, number>): Generator<string> {
  for (const [k, v] of m) {
    yield `${k}=${v}`;
  }
}
console.log([...chars("ab😀")].join(","));
console.log([...pairs(new Map([["x", 1], ["y", 2]]))].join(","));
