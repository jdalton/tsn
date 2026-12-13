export {};
// long parts of strings with units above 0xFF
let t = "";
for (let i = 0; i < 900; i++) t += i % 100 === 7 ? "文" + i : i % 130 === 9 ? "😀" : "k" + i + "é";
t += "x".repeat(1500);
const copy = (s: string, a: number, b: number) => { let r = ""; for (let i = a; i < b; i++) r += String.fromCharCode(s.charCodeAt(i)); return r; };
const wide = (s: string) => /[^\u0000-ÿ]/.test(s);
for (const [a, b] of [[0, 700], [33, 1200], [34, 1201], [40, 4000], [500, t.length], [t.length - 1600, t.length], [t.length - 1400, t.length], [1, t.length]] as const) {
  const p = t.slice(a, b), q = copy(t, a, b), r = p.substring(3), v = q.substring(3), m = new Map([[q, 1]]);
  console.log(p.length, p.charCodeAt(100) === q.charCodeAt(100), p[p.length - 1] === q[q.length - 1], p.indexOf("文"), q.indexOf("文"), p.indexOf("k3"), q.indexOf("k3"), p.indexOf("文207"), q.indexOf("文207"), p.includes("😀"), p.startsWith(q.slice(0, 5)), p.endsWith(q.slice(-5)), p.codePointAt(60) === q.codePointAt(60));
  console.log(/文(\d+)/.exec(p)?.[1], /文(\d+)/.exec(q)?.[1], p.search(/\ud83d/), /./u.exec(r)![0] === /./u.exec(v)![0], (p.match(/k\d+/) ?? [])[0], /x+$/.exec(p)?.[0].length, /^[^]*$/.exec(p)![0] === q, wide(p), wide(q), p.lastIndexOf("k"), q.lastIndexOf("k"));
  console.log(m.get(p), p === q, r === v, p + "!" === q + "!", ("!" + r + "文").length, [...r].length === [...v].length, r.slice(600) === v.slice(600), r.toUpperCase() === v.toUpperCase(), p < r, q < v, ({ [q]: 5 } as any)[p], JSON.stringify(p) === JSON.stringify(q), encodeURIComponent(r.replace(/[\ud800-\udfff]/g, "")).length);
}
let rest = t, n = 0;
for (let m; (m = /^(?:k\d+é|文\d+|😀|x+)/.exec(rest)); n++) rest = rest.substring(m[0].length);
console.log(n, rest.length);
