// globalThis read with a literal computed name (o["URL"], "URL" in o) must see the built-ins a lib module provides,
// as the name read directly does (those modules load only when the program uses the global)
const g: any = globalThis;
console.log(typeof g["URL"], typeof g["URLSearchParams"], typeof g["Buffer"], typeof g["TextDecoder"]);
console.log(typeof g["AbortController"], typeof g["structuredClone"], typeof g["Blob"], typeof g[`MessageChannel`]);
console.log("WebAssembly" in g, "ReadableStream" in g, "DataView" in g, "Atomics" in g);
const u = new g["URL"]("https://example.com/a?b=1#c");
console.log(u.pathname, u.search, u.hash);
console.log(new g["URLSearchParams"]("x=1&y=2").get("y"));
console.log(g["Buffer"].from("hi").toString("hex"));
const d = Object.getOwnPropertyDescriptor(globalThis, "URL")!;
console.log(typeof d.value, d.writable, d.enumerable, d.configurable);
const names = ["Map", "Set", "Promise", "JSON", "Math", "Reflect", "parseInt", "NaN", "Infinity", "undefined", "console"];
for (const n of names) console.log(n, typeof g[n], n in g);
