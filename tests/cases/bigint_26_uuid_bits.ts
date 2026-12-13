// Splitting a timestamp and sequence into bytes like UUIDv7 (the usage in pi).
const MAX_SEQUENCE = (1n << 41n) - 1n;
let sequence: bigint | undefined;
function make(timestampMs: number, seed: number[]): string {
  const bytes: number[] = [];
  for (let i = 0; i < 16; i++) bytes.push(seed[i % seed.length]);
  if (sequence === undefined) {
    sequence = (BigInt(bytes[1]) << 32n) | (BigInt(bytes[2]) << 24n) | (BigInt(bytes[3]) << 16n) | (BigInt(bytes[4]) << 8n) | BigInt(bytes[5]);
  } else {
    if (sequence === MAX_SEQUENCE) throw new RangeError("sequence exhausted");
    sequence++;
  }
  const timestamp = BigInt(timestampMs);
  for (let index = 5; index >= 0; index--) {
    bytes[index] = Number(timestamp >> BigInt((5 - index) * 8)) & 0xff;
  }
  bytes[6] = 0x70 | Number((sequence >> 37n) & 0x0fn);
  bytes[7] = Number((sequence >> 29n) & 0xffn);
  bytes[8] = 0x80 | Number((sequence >> 23n) & 0x3fn);
  bytes[9] = Number((sequence >> 15n) & 0xffn);
  bytes[10] = Number((sequence >> 7n) & 0xffn);
  bytes[11] = Number((sequence & 0x7fn) << 1n) | (bytes[11] & 0x01);
  const hex = bytes.map((byte) => byte.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10).join("")}`;
}
console.log(MAX_SEQUENCE);
console.log(make(1733212345678, [0xab, 0x01, 0xfe, 0xdc, 0xba, 0x98, 0x76]));
console.log(sequence);
console.log(make(1733212345678, [0x11, 0x22, 0x33]));
console.log(make(0xffffffffffff, [0xff]));
console.log(sequence);
sequence = MAX_SEQUENCE - 1n;
console.log(make(1, [0]));
try {
  make(2, [0]);
} catch (e) {
  if (e instanceof RangeError) console.log(e.message);
}
// Milliseconds to nanoseconds.
const now = 1733212345678.4;
console.log(BigInt(Math.round(now)) * 1_000_000n, BigInt(41 + 1) * 1000n);
