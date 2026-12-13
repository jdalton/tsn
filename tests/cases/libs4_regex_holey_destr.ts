// A regex optional group that did not participate in the match (undefined), with the result going into an array destructuring where each element has a default (ufo's parsePath)
function parsePath(input: string) {
  const [pathname = "", search = "", hash = ""] = (input.match(/([^#?]*)(\?[^#]*)?(#.*)?/) || []).splice(1);
  return { pathname, search, hash };
}
console.log(JSON.stringify(parsePath("/path/to")));
console.log(JSON.stringify(parsePath("/p?q=1")));
console.log(JSON.stringify(parsePath("/p#h")));
console.log(JSON.stringify(parsePath("?a#b")));
function two(s: string) {
  const [, a = "A", b = "B"] = s.match(/^(x)?(y)?/) || [];
  const [c = "C", d = "D"] = (s.match(/(x)?(y)?/) || []).slice(1);
  return [a, b, c, d].join(",");
}
console.log(two("xy"), two("y"), two("x"), two("z"));
function noMatch(s: string) {
  const [p = "none"] = (s.match(/^(\d+)$/) || []).splice(1);
  return p;
}
console.log(noMatch("12"), noMatch("ab"));
