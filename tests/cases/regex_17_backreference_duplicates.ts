// Test backreferences: find repeated words, paired quotes, and palindrome-style fragments.
const text = "this is is a test of the the regex engine; it it works, no no doubt";
const dup = /\b(\w+)\s+\1\b/g;
const found: string[] = [];
for (const m of text.matchAll(dup)) {
  found.push(`${m[1]}@${m.index}`);
}
console.log(found.join(" "));
console.log(text.replace(dup, "$1"));

// Quotes must be paired: whichever kind is used at the start must be used at the end.
const quoted = /(["'])(.*?)\1/g;
const src = `say "hello", then 'it"s fine' but not "mixed'`;
for (const m of src.matchAll(quoted)) {
  console.log(m[1] === '"' ? "double" : "single", "[" + m[2] + "]");
}

// Named backreferences.
const tag = /<(?<name>[a-z]+)>[^<]*<\/\k<name>>/g;
const html = "<b>bold</b> <i>bad</b> <em>ok</em> <p>open";
console.log((html.match(tag) ?? []).join(" | "));

// Repeated characters.
console.log("aabbbcdddd".replace(/(.)\1+/g, (run: string, ch: string) => ch + run.length));
console.log(/^(.)(.).?\2\1$/.test("abba"), /^(.)(.).?\2\1$/.test("abcba"), /^(.)(.).?\2\1$/.test("abcd"));
console.log(/(a)|\1b/.test("b"), "aXbXc".split(/(X)/).length);
// Backreferences also ignore case when case is ignored.
console.log(/(\w)\1/i.test("aA"), /(\w)\1/.test("aA"));
