// Testing Math.clz32 and Math.imul: 0, 1, negatives, 32-bit boundary values, fractions, NaN, and infinity are all handled by the ToUint32 rules.
console.log(Math.clz32(0), Math.clz32(-0), Math.clz32(1), Math.clz32(-1), Math.clz32(2));
console.log(Math.clz32(3), Math.clz32(255), Math.clz32(256), Math.clz32(65536), Math.clz32(2147483647));
console.log(Math.clz32(2147483648), Math.clz32(4294967295), Math.clz32(4294967296), Math.clz32(-2147483648));
console.log(Math.clz32(0.9), Math.clz32(-0.9), Math.clz32(3.7), Math.clz32(NaN), Math.clz32(Infinity));
console.log(Math.clz32(1e21), Math.clz32(-1e21), Math.clz32(1024), Math.clz32(1023));

console.log(Math.imul(3, 4), Math.imul(-3, 4), Math.imul(3, -4), Math.imul(-3, -4), Math.imul(0, 5));
console.log(Math.imul(2147483647, 2), Math.imul(2147483647, 2147483647), Math.imul(-2147483648, -1));
console.log(Math.imul(4294967295, 1), Math.imul(65536, 65536), Math.imul(123456789, 987654321));
console.log(Math.imul(0.5, 3), Math.imul(-0.5, 3), Math.imul(NaN, 3), Math.imul(Infinity, 3));
console.log(Math.imul(1e10, 1e10), Math.imul(-7, 6), Math.imul(2, 2));
let isum = 0;
for (let i = -50; i <= 50; i++) isum += Math.imul(i, i * 3 + 1);
console.log(isum);
let csum = 0;
for (let i = -30; i <= 30; i++) csum += Math.clz32(Math.imul(i, 1000));
console.log(csum);
