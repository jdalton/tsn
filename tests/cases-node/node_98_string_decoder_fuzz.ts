// Random comparison for StringDecoder: a fixed pseudo-random sequence makes 200 random byte chunks, fed at random lengths to decoders for five encodings,
// with random end() calls in between, and each output is concatenated and printed. The pseudo-random is linear congruential, so Node and tsn get the same inputs.
import { StringDecoder } from "node:string_decoder";

let seed = 987654321;
function nextRandom(n: number): number {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed % n;
}

function randomBytes(len: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < len; i++) out.push(nextRandom(256));
  return out;
}

const encodings: BufferEncoding[] = ["utf8", "utf16le", "base64", "latin1", "hex"];
for (const enc of encodings) {
  const decoder = new StringDecoder(enc);
  let acc = "";
  for (let round = 0; round < 40; round++) {
    const len = nextRandom(12);
    const bytes = randomBytes(len);
    const part = decoder.write(Buffer.from(bytes));
    acc += part;
    if (round % 7 === 6) {
      acc += decoder.end();
      console.log(enc + " 第 " + String(round) + " 轮 end 后累计长度 " + String(acc.length));
    }
  }
  acc += decoder.end();
  console.log(enc + " 累计长度 " + String(acc.length));
  // Print results encoded as code units to avoid terminal/encoding differences (turn them into hex strings)
  let codes = "";
  for (let i = 0; i < acc.length && i < 200; i++) {
    const c = acc.charCodeAt(i);
    codes += (c < 16 ? "000" : c < 256 ? "00" : c < 4096 ? "0" : "") + c.toString(16);
  }
  console.log(enc + " 前 200 个码元 " + codes);
}

// Specifically feed "lead byte + incomplete continuation bytes": spot-check every UTF-8 lead byte followed by 0..3 random bytes
for (let lead = 0xc0; lead <= 0xff; lead++) {
  const decoder = new StringDecoder("utf8");
  let out = "";
  out += decoder.write(Buffer.from([lead]));
  for (let k = 0; k < 3; k++) {
    const fill = nextRandom(256);
    out += decoder.write(Buffer.from([fill]));
  }
  out += decoder.end();
  let codes = "";
  for (let i = 0; i < out.length; i++) {
    const c = out.charCodeAt(i);
    codes += (c < 16 ? "000" : c < 256 ? "00" : c < 4096 ? "0" : "") + c.toString(16);
  }
  console.log("首字节 " + lead.toString(16) + " → " + String(out.length) + " " + codes);
}
