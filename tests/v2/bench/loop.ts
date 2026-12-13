export {};
// integer loops: counters, modulo, bit operations (int specialization)
let acc = 0;
for (let i = 0; i < 20000; i++) {
  for (let j = 0; j < 1000; j++) {
    acc = (acc + ((i * j) % 7) + (i ^ j)) | 0;
  }
}
let h = 0;
for (let k = 0; k < 30000000; k++) h = (h * 31 + (k & 255)) | 0;
let f = 0;
for (let k = 1; k < 5000000; k++) f += 1 / k;
console.log("loop", acc, h, f);
