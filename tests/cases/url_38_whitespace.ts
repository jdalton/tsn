// Tests whitespace handling: leading/trailing spaces and control characters are removed, inner tabs and newlines are removed, and inner spaces are encoded according to the part they are in.
function href(s: string): string {
  return new URL(s).href;
}

console.log(href("   http://example.com/a   "));
console.log(href("\t\nhttp://example.com/a\r\n"));
console.log(href("http://exam\tple.com/pa\nth?que\rry#fra\tg"));
console.log(href("ht\ttp://example.com/"));
console.log(href("http://example.com/a b?c d#e f"));
console.log(href("http://example.com/  two  spaces  "));
console.log(href("\u0000\u001fhttp://example.com/\u0001"));
console.log(href("http://example.com/tab\there"));

// One address per line in multiline text: split by line and parse.
const text = `
  https://one.example/a
	https://two.example/b?x=1

  https://three.example/c#top  
`;
const lines = text.split("\n");
let count = 0;
for (const line of lines) {
  if (line.trim() === "") continue;
  const u = new URL(line);
  count++;
  console.log(count, u.host, u.pathname + u.search + u.hash);
}

// A long address that was line-wrapped: removing the newline makes it complete.
const folded = "https://example.com/very/long/\n      path/that/was/\n      wrapped?and=\n      continued";
console.log(href(folded));

// Leading/trailing whitespace of a relative URL is also removed.
console.log(new URL("  /trimmed  ", "http://example.com/x/y").href);
console.log(new URL("\n", "http://example.com/x/y?q#h").href);

// When setting, leading/trailing spaces are not removed (only tabs and newlines are).
const u = new URL("http://example.com/");
u.pathname = "  spaced  ";
console.log(u.href);
u.hash = " h\ta\nsh ";
console.log(u.href);
