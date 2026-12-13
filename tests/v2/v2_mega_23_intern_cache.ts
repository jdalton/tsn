// Fresh strings used as keys again and again (REPORT-v2mega round 4: a fresh string's interned string remembered by its
// address until the next collection, rt/tsn2_str.h tsn2_intern_str): keys cut from a text (short copies and long
// substring nodes), built by concatenation and by String(n), many distinct keys through the cache's slots, collections
// between the uses (fresh strings die and their memory is reused by other strings), keys the program also has as
// constants, `__proto__` / `constructor` on null-prototype dictionaries, deletes, in / hasOwn / reads / writes.
export {};
const text = "alpha=1\nbeta=2\nalpha.x=3\ngamma_long_key_name_over_16=4\nbeta=5\nconstructor=6\n__proto__=7\n";
function parse(src: string): any {
  const root: any = Object.create(null);
  const seen: any = Object.create(null);
  let p = 0;
  while (p < src.length) {
    const nl = src.indexOf("\n", p);
    const line = src.slice(p, nl);
    p = nl + 1;
    const eq = line.indexOf("=");
    const key = line.slice(0, eq);
    const val = Number(line.slice(eq + 1));
    // the same fresh string as a key six times, as smol-toml's peekTable does
    const had = Object.hasOwn(root, key);
    if (!had) {
      if (key === "__proto__") Object.defineProperty(root, key, { enumerable: true, configurable: true, writable: true });
      root[key] = 0;
      seen[key] = { n: 0 };
    }
    root[key] = root[key] + val;
    seen[key].n++;
    if (key in seen && seen[key].n > 1) root[key] = -root[key];
  }
  return [root, seen];
}
let out = "";
for (let r = 0; r < 3000; r++) {
  const [root, seen] = parse(text);
  if (r === 0 || r === 2999) {
    out += JSON.stringify(Object.keys(root)) + " " + Object.keys(root).map((k) => k + ":" + root[k] + "/" + seen[k].n).join(",") + "\n";
  }
  // garbage between the rounds: collections free the keys of the previous round
  const junk: string[] = [];
  for (let i = 0; i < 200; i++) junk.push("j" + i + "_" + r);
  if (junk.length !== 200) out += "bad\n";
}
// many distinct fresh keys (more than the cache's slots), each used twice, with collections in between
const dict: any = {};
let sum = 0;
for (let i = 0; i < 20000; i++) {
  const k = "k" + (i % 1500);
  dict[k] = (dict[k] ?? 0) + 1;
  sum += dict[k];
  if (i % 997 === 0) { const g = []; for (let j = 0; j < 5000; j++) g.push({ j }); sum += g.length & 1; }
}
out += Object.keys(dict).length + " " + sum + " " + dict.k0 + " " + dict.k1499 + "\n";
// a fresh string equal to a constant name, and String(n) keys on an object and an array
const o: any = { name: 1, value: 2 };
const parts = ["na", "me", "val", "ue"];
let acc = 0;
for (let i = 0; i < 1000; i++) {
  const a = parts[0] + parts[1], b = parts[2] + parts[3];
  acc += o[a] + o[b];
  o[a] = o[a];
  const ks = String(i % 10);
  const arr: any = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
  acc += arr[ks] + (ks in arr ? 1 : 0);
}
out += acc + "\n";
// deletes: a key cached for a fresh string and then deleted and added again
const d: any = {};
for (let i = 0; i < 500; i++) {
  const k = "x".repeat(1 + (i % 3)) + "y".repeat(20);
  if (k in d) delete d[k];
  else d[k] = i;
}
out += JSON.stringify(d) + "\n";
console.log(out);
