// The fast path of DataView.getUint32 / getInt32 (tsn_dv_get in rt/tsn_bytes.h): all offset boundaries must match Node.
const buf = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 0xff, 0xfe, 0xfd, 0xfc]);
const dv = new DataView(buf.buffer);
const offs = [0, 1, 4, 8, -0, 1.0, 2.5, -1, -4, 9, 12, 1e20, NaN, Infinity, -Infinity, 2 ** 53, -(2 ** 63)];
for (const o of offs) {
  for (const le of [false, true]) {
    let r: string;
    try {
      r = dv.getUint32(o, le) + "/" + dv.getInt32(o, le);
    } catch (e) {
      r = "err " + (e as Error).name;
    }
    console.log(String(o), le, r);
  }
}
// Very short views (length < 4)
const small = new DataView(new ArrayBuffer(3));
try {
  console.log(small.getUint32(0));
} catch (e) {
  console.log("small err", (e as Error).name);
}
// Subviews: the offset is measured from the start of the view
const sub = new DataView(buf.buffer, 4, 6);
console.log(sub.getUint32(0), sub.getUint32(2, true));
try {
  console.log(sub.getUint32(3));
} catch (e) {
  console.log("sub err", (e as Error).name);
}
