// Tests backslashes: in special schemes a backslash is treated as a slash, in other schemes it is kept as-is; backslashes in the query and fragment are untouched.
const inputs = [
  "http:\\\\example.com\\a\\b",
  "https://example.com\\a\\..\\b",
  "http://example.com/a\\b?c\\d#e\\f",
  "ftp:\\\\files.example.com\\pub\\x.txt",
  "custom://example.com\\a\\b",
  "custom:\\a\\b",
];
for (const s of inputs) {
  // In other schemes, a backslash in the middle of the hostname is an invalid address.
  if (!URL.canParse(s)) {
    console.log(s, "无效");
    continue;
  }
  const u = new URL(s);
  console.log(u.href, "|", u.host, "|", u.pathname);
}

// Backslashes in relative URLs.
const base = "http://example.com/dir/page";
console.log(new URL("\\root", base).href);
console.log(new URL("\\\\other.example\\x", base).href);
console.log(new URL("sub\\leaf", base).href);
console.log(new URL("..\\up", base).href);

// Windows-style paths used as relative URLs.
const fileBase = "file:///C:/Users/me/docs/readme.txt";
console.log(new URL("..\\pics\\cat.png", fileBase).href);
console.log(new URL("\\Windows\\notepad.exe", fileBase).href);
