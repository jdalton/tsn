// Tests URL.canParse and URL.parse: check first then parse, without try/catch; filter valid links out of a batch of inputs.
const inputs = ["https://example.com/a", "example.com/a", "/a/b", "mailto:x@y.z", "http://", "tel:+1-555-0100", "javascript:void(0)", "  https://padded.example/  ", "ht tp://bad"];

const valid: string[] = [];
for (const s of inputs) {
  if (URL.canParse(s)) valid.push(new URL(s).href);
}
console.log(valid.length, "个有效:");
for (const v of valid) console.log("  " + v);

// Checking with a base URL.
const base = "https://example.com/dir/";
for (const s of inputs) console.log(URL.canParse(s), URL.canParse(s, base));
console.log(URL.canParse("/x", "not a base"), URL.canParse("https://ok.example/", "not a base"));

// URL.parse: returns null on failure instead of throwing.
const a = URL.parse("https://example.com/found?x=1");
const b = URL.parse("no scheme here");
const c = URL.parse("../up", "https://example.com/a/b/c");
console.log(a === null ? "null" : a.pathname + a.search);
console.log(b === null ? "null" : b.href);
console.log(c === null ? "null" : c.href);

// Keep only http/https links.
function webLinks(list: string[]): string[] {
  const out: string[] = [];
  for (const s of list) {
    const u = URL.parse(s);
    if (u !== null && (u.protocol === "http:" || u.protocol === "https:")) out.push(u.host);
  }
  return out;
}
console.log(webLinks(inputs).join(", "));
