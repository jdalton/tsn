// Hex dump: 8 bytes per line, offset on the left, printable characters on the right.
function hex2(n: number): string {
  return n.toString(16).padStart(2, "0");
}
function printable(b: number): string {
  const chars = " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~";
  return b >= 0x20 && b < 0x7f ? chars[b - 0x20] : ".";
}
function hexdump(data: Uint8Array, width: number): string[] {
  const lines: string[] = [];
  for (let off = 0; off < data.length; off += width) {
    const row = data.subarray(off, off + width);
    let hex = "";
    let text = "";
    for (let i = 0; i < width; i++) {
      if (i < row.length) {
        hex += hex2(row[i]) + " ";
        text += printable(row[i]);
      } else {
        hex += "   ";
      }
    }
    lines.push(off.toString(16).padStart(6, "0") + "  " + hex + " |" + text + "|");
  }
  return lines;
}
const message = new TextEncoder().encode("Hello, typed arrays!\n\tBinary\x00data \x7f end");
for (const line of hexdump(message, 8)) console.log(line);
console.log(hexdump(new Uint8Array(0), 8).length);
const ramp = new Uint8Array(20);
for (let i = 0; i < ramp.length; i++) ramp[i] = i * 13;
for (const line of hexdump(ramp, 16)) console.log(line);
// The reverse: turn a hex string back into bytes.
function fromHex(s: string): Uint8Array {
  const out = new Uint8Array(s.length >> 1);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(s.slice(i * 2, i * 2 + 2), 16);
  return out;
}
function toHex(data: Uint8Array): string {
  let s = "";
  for (const b of data) s += hex2(b);
  return s;
}
const round = fromHex("00ff10a5deadbeef");
console.log(round.join(","), toHex(round), toHex(fromHex(toHex(ramp))) === toHex(ramp));
