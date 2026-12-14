// `x === a || x === b || ...` on a number is a chain of tests whose results flow to the join: the C switch of the chain
// (src/emit_c_switch.rs) must not skip a test whose result an edge passes on (it read the 2nd..nth tests' results
// uncomputed: forbiddenHost(32) false, URL hosts with a space accepted).
export {};
function forbiddenHost(c: number): boolean {
  return c === 0 || c === 9 || c === 10 || c === 13 || c === 32 || c === 35 || c === 47 || c === 58 || c === 60 || c === 62 || c === 63 || c === 64 || c === 91 || c === 92 || c === 93 || c === 94 || c === 124;
}
function forbiddenDomain(c: number): boolean {
  return forbiddenHost(c) || c <= 31 || c === 37 || c === 127;
}
function small(c: number): boolean {
  return c === 1 || c === 2 || c === 3 || c === 4 || c === 5;
}
function check(domain: string): string | null {
  for (let i = 0; i < domain.length; i++) if (forbiddenDomain(domain.charCodeAt(i))) return null;
  return domain;
}
const xs = [0, 9, 13, 32, 35, 47, 58, 64, 91, 94, 124, 65, 37, 127, 5, 3, 6, -1];
console.log(xs.map((c) => (forbiddenHost(c) ? 1 : 0)).join(""));
console.log(xs.map((c) => (forbiddenDomain(c) ? 1 : 0)).join(""));
console.log(xs.map((c) => (small(c) ? 1 : 0)).join(""));
console.log(check("a b"), check("ab"), check("a%b"), check("a|b"));
for (const s of ["http://a b/", "http://ab c.com/", "http://ok.example/"]) {
  try {
    console.log(new URL(s).href);
  } catch (e: any) {
    console.log("throw", e.code);
  }
}
