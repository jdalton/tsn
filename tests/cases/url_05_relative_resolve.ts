// Tests relative URLs: various spellings of on-site links resolve against the current page into full addresses.
const page = "https://docs.example.com/guide/install/linux.html?lang=zh#step2";
const links = [
  "windows.html",
  "./mac.html",
  "../intro.html",
  "../../index.html",
  "../../../too/far.html",
  "/absolute/path.html",
  "//cdn.example.net/lib.js",
  "?lang=en",
  "#step3",
  "",
  ".",
  "..",
  "./",
  "../",
  "images/logo.png?v=2#top",
  "http://other.example.org/x",
  "mailto:help@example.com",
  "https:relative-with-scheme.html",
  "g;x=1/../y",
];
for (const link of links) {
  const resolved = new URL(link, page);
  console.log("[" + link + "]", "->", resolved.href);
}

// A base URL ending with a slash differs from one that does not.
console.log(new URL("c", "http://h/a/b").href);
console.log(new URL("c", "http://h/a/b/").href);
console.log(new URL("c", "http://h").href);
