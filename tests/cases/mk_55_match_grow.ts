// A match result (groups allocated together with the result), then adding elements, changing elements, and joining it: copy out when it needs to grow
const m = /a(b)(z)/.exec("xabz");
if (m) {
  m.push("p1");
  for (let i = 0; i < 20; i++) m.push("q" + i);
  m[1] = "B";
  console.log(m.length, m[0], m[1], m[2], m[3], m[22], m.index);
}
const all: string[][] = [];
for (const r of "a1b2c3".matchAll(/([a-z])(\d)/g)) { const g: string[] = []; for (let i = 0; i < r.length; i++) g.push(r[i]); g.push("!"); all.push(g); }
console.log(JSON.stringify(all));
const parts = "k=v;x=y".split(";").map(p => /(\w)=(\w)/.exec(p)).filter(x => x !== null);
console.log(parts.map(p => p![1] + p![2]).join(","));
