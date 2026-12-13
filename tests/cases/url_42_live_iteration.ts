// Tests modifying while iterating: like Node, iteration sees the "current list"; items appended in the loop will be visited, and deleted ones will not.
const p = new URLSearchParams("a=1&b=2&c=3");
let steps = 0;
for (const [k, v] of p) {
  steps++;
  console.log("看到", k, v);
  if (k === "a") p.append("d", "4");
  if (k === "b") p.delete("c");
}
console.log(steps, p.toString());

// forEach behaves the same.
const q = new URLSearchParams("x=1&y=2");
let rounds = 0;
q.forEach((value, key) => {
  rounds++;
  if (rounds < 4) q.append("n" + rounds, value);
  console.log(key, value);
});
console.log(rounds, q.toString());

// Changing a value while iterating keys() does not affect the names.
const r = new URLSearchParams("k1=a&k2=b&k3=c");
const visited: string[] = [];
for (const key of r.keys()) {
  visited.push(key);
  r.set(key, key.toUpperCase());
}
console.log(visited.join(","), r.toString());

// Snapshot first, then modify, and you are unaffected.
const s = new URLSearchParams("a=1&b=2&c=3");
for (const key of [...s.keys()]) {
  s.delete(key);
  s.append(key + key, "x");
}
console.log(s.toString());

// Deleting an earlier item mid-iteration: the later ones shift forward, so the next step skips one.
const t = new URLSearchParams("one=1&two=2&three=3&four=4");
const got: string[] = [];
for (const [k] of t) {
  got.push(k);
  if (k === "two") t.delete("one");
}
console.log(got.join(","), t.size);
