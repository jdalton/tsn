// Tests using a URL object as input and as a base: new URL(another URL) is a copy; new URL(relative, URL object) is the same as passing a string.
const origin = new URL("https://example.com/app/index.html?v=1#main");

const copy = new URL(origin);
copy.pathname = "/changed";
copy.searchParams.set("v", "2");
console.log(origin.href);
console.log(copy.href);
console.log(copy === origin, copy.host === origin.host);

const rel1 = new URL("assets/logo.svg", origin);
const rel2 = new URL("assets/logo.svg", origin.href);
console.log(rel1.href, rel1.href === rel2.href);

// Walk up level by level.
let cur = new URL("https://example.com/a/b/c/d/e.txt");
const trail: string[] = [];
for (let i = 0; i < 7; i++) {
  trail.push(cur.pathname);
  cur = new URL(i === 0 ? "." : "..", cur);
}
console.log(trail.join(" <- "));

// Site map: resolve a batch of paths against the home page.
const home = new URL("https://www.example.org/zh/");
const paths = ["", "about", "products/", "products/widget?color=blue", "/en/", "../fr/contact#form", "//static.example.org/app.css"];
for (const p of paths) console.log(new URL(p, home).href);

// canParse and parse also accept URL objects.
console.log(URL.canParse(origin), URL.canParse("x", origin), URL.canParse("x", "nope"));
const parsed = URL.parse("next.html", origin);
console.log(parsed === null ? "null" : parsed.href);

// When the base changes scheme, the relative URL follows.
const ftp = new URL("ftp://files.example.com/pub/readme.txt");
console.log(new URL("../incoming/", ftp).href, new URL("//mirror.example.com/x", ftp).href);
