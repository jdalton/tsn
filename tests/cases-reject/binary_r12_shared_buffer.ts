// expect-error: error[TSN2003]: new SharedArrayBuffer is not supported yet
const s = new SharedArrayBuffer(8);
console.log(s.byteLength);
