// expect-error: error[TSN2031]: the second argument of new ArrayBuffer (resizable buffer) is not supported yet
const r = new ArrayBuffer(8, { maxByteLength: 16 });
console.log(r.byteLength);
