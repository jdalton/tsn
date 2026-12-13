// The same interface is created in two places in different orders: JSON.stringify outputs in each object's creation order (ufo's parseURL)
interface P { a?: string; b?: string; c?: string; }
function f(): P { return { a: "1", b: "2", c: "3" }; }
function g(): P { return { c: "3", b: "2", a: "1" }; }
const j = (v: unknown) => JSON.stringify(v);
console.log(j(f()));
console.log(j(g()));

interface U { protocol?: string; host?: string; auth?: string; href?: string; pathname: string; hash: string; search: string; }
function p1(s: string): U {
  if (s.startsWith("x")) return { protocol: "x:", pathname: s, href: "x:" + s, auth: "", host: "", search: "", hash: "" };
  return { protocol: "http:", auth: "", host: s, pathname: "/", search: "?q", hash: "" };
}
function p2(s: string): U { return { pathname: s, search: "", hash: "#h" }; }
const all: U[] = [];
for (let i = 0; i < 3; i++) { all.push(p1("x" + i)); all.push(p1("h" + i)); all.push(p2("/p" + i)); }
console.log(JSON.stringify(all));
console.log(JSON.stringify(p1("abc"), null, 2));
// An optional field added later: placed last
const late = p2("/z");
late.protocol = "ftp:";
console.log(JSON.stringify(late));
// Nested inside another object
const wrap = { name: "w", url: p1("xq") };
console.log(JSON.stringify(wrap));
let n = 0;
for (let i = 0; i < 20000; i++) n += JSON.stringify(p1(i % 2 ? "x" : "h")).length;
console.log(n);
