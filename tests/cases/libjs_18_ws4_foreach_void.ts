// WS4: forEach callbacks returning nothing, a value (push's new length, an assignment), or a mix; array changed while walked.
const xs: number[] = [4, 7, 1];
const out: number[] = [];
xs.forEach((x) => out.push(x * 2));
xs.forEach((x, i) => {
  out.push(x + i);
});
let s = "";
["a", "b", "c"].forEach((w, i, a) => (s += w + a.length + i));
const objs = [{ n: 1 }, { n: 2 }];
objs.forEach((o) => { o.n *= 10; });
const g = [1, 2, 3, 4];
let seen = "";
g.forEach((x, i, a) => { seen += x; if (i === 0) a.pop(); });
function logIt(v: number): void { s += "<" + v + ">"; }
xs.forEach(logIt);
console.log(out.join(","), s, objs.map((o) => o.n).join(","), seen, g.length);
