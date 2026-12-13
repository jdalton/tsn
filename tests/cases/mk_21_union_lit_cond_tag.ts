interface Link { type: "link"; raw: string; href: string; title?: string | null; text: string }
interface Image { type: "image"; raw: string; href: string; title: string | null; text: string }
interface Text { type: "text"; raw: string; text: string }
function outputLink(cap: string[], raw: string): Link | Image {
  const t: Link | Image = { type: cap[0].charAt(0) === "!" ? "image" : "link", raw, href: cap[1], title: null, text: cap[2] };
  return t;
}
function reflink(src: string): Link | Image | Text | undefined {
  if (src === "") return;
  if (src === "t") {
    const text = src.charAt(0);
    return { type: "text", raw: text, text };
  }
  return outputLink([src, "/h", "tx"], src);
}
for (const s of ["", "t", "x", "!y"]) {
  const r = reflink(s);
  console.log(r ? r.type + " " + r.raw + " " + r.text : "none");
}
