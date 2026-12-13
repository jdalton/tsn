// Building a view with a misaligned or out-of-range offset: throws RangeError.
function attempt(label: string, f: () => number): void {
  try {
    console.log(label, f());
  } catch (e) {
    if (e instanceof RangeError) console.log(label, "RangeError:", e.message);
    else console.log(label, "other error");
  }
}
const buf = new ArrayBuffer(10);
attempt("u8 whole", () => new Uint8Array(buf).length);
attempt("u16 whole", () => new Uint16Array(buf).length);
attempt("u32 whole", () => new Uint32Array(buf).length);
attempt("u16 off 1", () => new Uint16Array(buf, 1).length);
attempt("u16 off 2", () => new Uint16Array(buf, 2).length);
attempt("u32 off 4", () => new Uint32Array(buf, 4).length);
attempt("u32 off 4 len 1", () => new Uint32Array(buf, 4, 1).length);
attempt("u32 off 4 len 2", () => new Uint32Array(buf, 4, 2).length);
attempt("u32 off 2 len 1", () => new Uint32Array(buf, 2, 1).length);
attempt("f64 off 3", () => new Float64Array(buf, 3).length);
attempt("f64 off 8", () => new Float64Array(buf, 8).length);
attempt("u8 off 10", () => new Uint8Array(buf, 10).length);
attempt("u8 off 11", () => new Uint8Array(buf, 11).length);
attempt("u8 off -1", () => new Uint8Array(buf, -1).length);
attempt("u8 off 2 len 8", () => new Uint8Array(buf, 2, 8).length);
attempt("u8 off 2 len 9", () => new Uint8Array(buf, 2, 9).length);
attempt("u8 off 2 len -1", () => new Uint8Array(buf, 2, -1).length);
attempt("u8 off 1.5 len 2.5", () => new Uint8Array(buf, 1.5, 2.5).length);
attempt("u8 len -1", () => new Uint8Array(-1).length);
attempt("u8 len 2.7", () => new Uint8Array(2.7).length);
attempt("u8 len NaN", () => new Uint8Array(NaN).length);
attempt("i16 len -3", () => new Int16Array(-3).length);
attempt("ab -1", () => new ArrayBuffer(-1).byteLength);
attempt("ab 3.9", () => new ArrayBuffer(3.9).byteLength);
attempt("ab 0", () => new ArrayBuffer(0).byteLength);
attempt("set too long", () => { const u = new Uint8Array(2); u.set([1, 2, 3]); return u.length; });
attempt("set offset", () => { const u = new Uint8Array(4); u.set([1, 2, 3], 2); return u.length; });
attempt("set negative", () => { const u = new Uint8Array(4); u.set([1], -1); return u.length; });
attempt("set fits", () => { const u = new Uint8Array(4); u.set([1, 2, 3], 1); return u[3]; });
// The wrong name and message.
try {
  new Uint16Array(buf, 3);
} catch (e) {
  const err = e as Error;
  console.log(err.name, "|", err.message, "|", err instanceof Error);
}
