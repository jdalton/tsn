// (A test case formerly rejected as expected: now fatal is supported, compare output against Node)
const d = new TextDecoder("utf-8", { ignoreBOM: true, fatal: true });
console.log(d.decode(new Uint8Array(0)));
