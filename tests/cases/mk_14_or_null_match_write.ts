interface Link { href: string; title?: string | null; text: string }
function f(link: Pick<Link, "href" | "title">) {
  const title = link.title || null;
  return title;
}
console.log(f({ href: "a", title: "t" }), f({ href: "b" }), f({ href: "c", title: "" }), f({ href: "d", title: null }));
const m = /a(b)?/.exec("xab")!;
m[0] = "zz";
console.log(m[0], m.length);
