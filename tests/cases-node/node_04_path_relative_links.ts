// Tests path.relative: compute relative links between pages in a documentation site.
import * as path from "node:path";

interface Link {
  from: string;
  to: string;
}

const links: Link[] = [
  { from: "/docs/guide", to: "/docs/guide/intro.md" },
  { from: "/docs/guide", to: "/docs/api/index.md" },
  { from: "/docs/guide/deep/er", to: "/docs" },
  { from: "/docs", to: "/docs" },
  { from: "/", to: "/docs/a" },
  { from: "/docs/a", to: "/" },
  { from: "/docs/ab", to: "/docs/abc" },
  { from: "/docs/abc", to: "/docs/ab" },
  { from: "/a/b/c", to: "/x/y/z" },
  { from: "/a/b/", to: "/a/b/c/" },
  { from: "/a//b", to: "/a/b/../c" },
  { from: "/foo/bar/baz-quux", to: "/foo/bar/baz" },
  { from: "/foo/bar/baz", to: "/foo/bar/baz-quux" },
  { from: "/page1.html/index.html", to: "/page2.html/index.html" },
];
let up = 0;
for (const l of links) {
  const r = path.relative(l.from, l.to);
  if (r.startsWith("..")) up++;
  console.log(l.from + " => " + l.to + " : [" + r + "]");
}
console.log("links going up: " + up);
// Between two relative paths (both resolved against the current directory; the result does not contain the current directory itself).
console.log(path.relative("a/b", "a/c/d"));
console.log(path.relative("a", "a"));
console.log(path.relative("", "x/y"));
console.log(path.relative("x/y", ""));
