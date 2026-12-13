// process.stdout.write takes bytes; build output out of bytes
const enc = new TextEncoder();
process.stdout.write(Buffer.from("from buffer\n"));
process.stdout.write(enc.encode("from encoder: héllo ✓\n"));
process.stdout.write(new Uint8Array([0x62, 0x79, 0x74, 0x65, 0x73, 0x0a]));
const line = Buffer.alloc(20, 0x2d);
line.write("[ok]", 8);
process.stdout.write(line);
process.stdout.write("\n");
// Progress bar
function bar(done: number, total: number, width: number): Uint8Array {
  const out = new Uint8Array(width + 2);
  out[0] = 0x5b;
  out[width + 1] = 0x5d;
  const filled = Math.round((done / total) * width);
  out.fill(0x23, 1, 1 + filled);
  out.fill(0x2e, 1 + filled, 1 + width);
  return out;
}
for (const d of [0, 3, 7, 10]) {
  process.stdout.write(bar(d, 10, 20));
  process.stdout.write(" " + d * 10 + "%\n");
}
// A subview writes only the slice it sees
const big = Buffer.from("xxxHELLOxxx\n");
process.stdout.write(big.subarray(3, 8));
process.stdout.write(big.subarray(11));
console.log(Buffer.from("mixed with console.log").toString("base64"));
