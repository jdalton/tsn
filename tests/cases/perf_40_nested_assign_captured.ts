// Assignment expressions used as values (`m += n += d[i]`, `li = lc = eb = 0`) feeding integer inference; variables captured by a closure are read as K2's Int (fflate's crc: `let cr = c`)
const crct = new Int32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) c = (c & 1 ? -306674912 : 0) ^ (c >>> 1);
  crct[i] = c;
}
const crc = () => {
  let c = -1;
  return {
    p(d: Uint8Array) {
      let cr = c;
      for (let i = 0; i < d.length; ++i) cr = crct[(cr & 255) ^ d[i]] ^ (cr >>> 8);
      c = cr;
    },
    d() { return ~c; },
  };
};
const data = new Uint8Array(5000);
for (let i = 0; i < data.length; i++) data[i] = (i * 31 + 7) & 255;
const h = crc();
h.p(data);
h.p(data.subarray(100, 900));
console.log(h.d() >>> 0);
let n = 1, m = 0, t = 0, u = 0;
for (let i = 0; i < data.length; i++) {
  m += n += data[i];
  if ((i & 1023) === 0) t = u = m - n;
}
console.log(n, m, t, u);
let big = 2 ** 52;
let acc = 0;
for (let i = 0; i < 3; i++) acc += big += 2 ** 51;
console.log(big, acc);
