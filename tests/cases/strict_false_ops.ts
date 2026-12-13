// tsn-config: strict-false
// Common patterns in libraries written with strict:false (fflate): nullable values directly participate in operations and are directly dereferenced for members.
interface St { r?: number; l?: number; out?: Uint8Array; dictionary?: Uint8Array }
const shift = (st: St) => (st.r >> 3) + ':' + ((st.r || 0) & 7) + ':' + (st.l + 1) + ':' + (st.l < 1);
console.log(shift({}), shift({ r: 77, l: 2 }));
const hdr = (o: St) => (2 << 6) | (o.dictionary && 32);
console.log(hdr({}), hdr({ dictionary: new Uint8Array(1) }));
const pick = (opts?: St) => opts && opts.out;
const a = pick(), b = pick({}), c = pick({ out: new Uint8Array(3) });
console.log(a === undefined, b === undefined, c.length);
function grow(buf?: Uint8Array) {
  const cb = (l: number) => {
    let bl = buf.length;
    if (l > bl) { const nb = new Uint8Array(Math.max(bl * 2, l)); nb.set(buf); buf = nb; }
  };
  if (!buf) buf = new Uint8Array(2);
  cb(5);
  return buf.subarray(0, 3).length + buf.length;
}
console.log(grow(), grow(new Uint8Array(10)));
try {
  const s: St = {};
  console.log(s.out.length);
} catch (e) {
  console.log('caught', (e as Error).name, (e as Error).message);
}
