// RangeError / TypeError thrown at runtime: catchable by try/catch, able to propagate out through functions, finally runs as usual.
function build(kind: string, n: number): number {
  if (kind === "u8") return new Uint8Array(n).length;
  if (kind === "u32") return new Uint32Array(new ArrayBuffer(n)).length;
  if (kind === "dv") return new DataView(new ArrayBuffer(4), n).byteLength;
  return new ArrayBuffer(n).byteLength;
}
function safe(kind: string, n: number): string {
  try {
    return "ok " + build(kind, n);
  } catch (e) {
    if (e instanceof RangeError) return "RangeError: " + e.message;
    return "other";
  } finally {
    log.push(kind + n);
  }
}
const log: string[] = [];
console.log(safe("u8", 4), "|", safe("u8", -1), "|", safe("u32", 8), "|", safe("u32", 7), "|", safe("dv", 2), "|", safe("dv", 5), "|", safe("ab", -5));
console.log(log.join(","));
// Error object properties.
try {
  new Uint8Array(-1);
} catch (e) {
  const err = e as Error;
  console.log(err.name, err.message, err instanceof Error, err instanceof RangeError, err instanceof TypeError, typeof err.message);
}
// After a throw, the rest of the same statement does not run.
let reached = false;
try {
  const dv = new DataView(new ArrayBuffer(2));
  dv.setUint32(0, 1);
  reached = true;
} catch {
  console.log("caught, reached =", reached);
}
// set out of bounds: the array is unchanged.
const t = new Uint8Array([1, 2, 3]);
try {
  t.set([9, 9, 9, 9]);
} catch (e) {
  console.log((e as Error).message, t.join(","));
}
// reduce on an empty array.
try {
  console.log(new Float32Array(0).reduce((a, b) => a + b));
} catch (e) {
  console.log(e instanceof TypeError, (e as Error).name, (e as Error).message);
}
// Self-thrown errors and runtime-thrown errors take the same path.
function parse(data: Uint8Array): number {
  if (data.length < 4) throw new Error("short input: " + data.length);
  const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const len = dv.getUint32(0);
  return dv.getUint8(4 + len);
}
for (const input of [new Uint8Array(2), new Uint8Array([0, 0, 0, 1, 5, 6]), new Uint8Array([0, 0, 0, 9, 5, 6])]) {
  try {
    console.log(parse(input));
  } catch (e) {
    console.log(e instanceof RangeError ? "range" : "plain", (e as Error).message);
  }
}
// Output before the error is caught is unaffected.
console.log("done");
