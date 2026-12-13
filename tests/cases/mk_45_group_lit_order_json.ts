// The same object type in a union, with two literals whose field orders are reversed (marked's links: autolink writes text, href; outputLink writes href, title, text):
// JSON outputs in each object's own literal order (object side table)
interface Img { type: 'image'; raw: string; href: string; title: string | null; text: string }
interface Lnk { type: 'link'; raw: string; href: string; title?: string | null; text: string }
type Tok = Img | Lnk | { type: 'text'; raw: string; text: string };
function out(c: string, t: string): Lnk | Img {
  const href = "/h";
  const title = t || null;
  const tok: Lnk | Img = { type: c === '!' ? 'image' : 'link', raw: c, href, title, text: "x" };
  return tok;
}
function auto(u: string): Tok {
  const text = u;
  return { type: 'link', raw: "<" + u + ">", text, href: "mailto:" + u };
}
const all: Tok[] = [out("!", "a"), auto("q@r"), out("[", ""), { type: 'text', raw: "t", text: "t" }, out("[", "b"), auto("z")];
console.log(JSON.stringify(all));
for (const t of all) console.log(t.type, t.raw);
