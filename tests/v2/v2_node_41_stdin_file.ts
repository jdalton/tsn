export {};
// process.stdin on a file (v2-try runs the program with stdin from /dev/null or a file): Node's fs.ReadStream on fd 0
const s = process.stdin as any;
console.log(s.fd, s.isTTY, typeof s.on, s.readable);
let n = 0;
s.on("data", (d: Buffer) => { n += d.length; });
s.on("end", () => console.log("end", n));
