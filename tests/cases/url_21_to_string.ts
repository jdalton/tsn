// Tests using a URL as a string: toString(), toJSON(), template literals, string concatenation, String() are all href.
const u = new URL("https://Example.com:443/a b?q=1#x");

console.log(u.toString());
console.log(u.toJSON());
console.log(`${u}`);
console.log("链接: " + u);
console.log(String(u));
console.log(u.toString() === u.href, u.toJSON() === u.href, `${u}` === u.href);

// Convert again after modification.
u.hash = "";
u.searchParams.set("q", "2");
console.log(`改后 ${u} 长度 ${u.href.length}`);

// Stored in unknown it behaves the same.
const boxed: unknown = u;
console.log(String(boxed));
console.log(`${boxed}`);

// Build log lines.
function logLine(method: string, target: URL, status: number): string {
  return method + " " + target + " -> " + status;
}
console.log(logLine("GET", new URL("/health", "http://localhost:3000"), 200));
console.log(logLine("POST", new URL("http://localhost:3000/items?dry=1"), 201));

// Parsing the built string back gives the same result.
const again = new URL("" + u);
console.log(again.href === u.href, again.search);

// URLSearchParams can also be used as a string.
const p = new URLSearchParams("b=2&a=1");
console.log(`?${p}`, "" + p, String(p), p.toString().length);
