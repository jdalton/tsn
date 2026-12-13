// Tests setting pathname, search, hash: the value written in is encoded and href updates; an empty string removes that part.
const u = new URL("https://example.com/old/path?old=1#old");
console.log(u.href);

u.pathname = "/new/path";
console.log(u.href);
u.pathname = "no-leading-slash";
console.log(u.href);
u.pathname = "/with space/and?question#hash";
console.log(u.href, "|", u.pathname);
u.pathname = "/a/../b/./c";
console.log(u.pathname);
u.pathname = "";
console.log(u.href, "|", u.pathname);

u.search = "?q=hello world";
console.log(u.href, "|", u.search);
u.search = "no-question-mark=1";
console.log(u.search);
u.search = "?a=1#not-a-hash";
console.log(u.search, u.hash);
u.search = "?";
console.log(u.href, "[" + u.search + "]");
u.search = "";
console.log(u.href);

u.hash = "#section 2";
console.log(u.href, "|", u.hash);
u.hash = "no-hash-mark";
console.log(u.hash);
u.hash = "#";
console.log(u.href, "[" + u.hash + "]");
u.hash = "";
console.log(u.href);

// Change all three at once: build a search link with an anchor.
function searchLink(site: string, words: string, anchor: string): string {
  const link = new URL(site);
  link.pathname = "/search";
  link.search = "q=" + words;
  link.hash = anchor;
  return link.href;
}
console.log(searchLink("https://example.org", "cats & dogs", "results"));
console.log(searchLink("https://example.org/ignored?x=1#y", "猫", "第一条"));
