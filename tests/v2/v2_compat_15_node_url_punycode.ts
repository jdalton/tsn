export {};
// tough-cookie: URLs whose host has punycode (xn--) labels. Node keeps an ASCII xn-- label as written (lowercased), without
// validating its punycode.
const hosts = ["http://mu26.xn--p1ai/x", "https://xn--bcher-kva.example/a?b#c", "http://xn--fiqs8s/", "http://xn--eckwd4c7c.xn--zckzah/p", "http://xn--9n2bp8q.xn--3e0b707e/",
  "http://www.xn--mxahbxey0c.gr/", "http://XN--P1AI/", "http://xn--strae-oqa.de/"];
for (const h of hosts) { const u = new URL(h); console.log(u.hostname, u.href, u.origin); }
for (const bad of ["http://xn--p1ai!/", "http://xn--a.b_/", "http://xn--9999999999/", "http://a.xn--\u0001/", "http://xn--/", "http://xn--a b/"]) {
  try { console.log(new URL(bad).href); } catch (e: any) { console.log(e.name, e.code); }
}
console.log(URL.canParse("http://xn--p1ai/"), URL.canParse("http://xn--zzzzzzzzzzzzzzzzzz9999999/"));
