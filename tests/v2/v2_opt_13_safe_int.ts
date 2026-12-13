export {};
// Integer ranges at the edge of exact doubles: 2^53 + 1 is not a double (i++ stops at 2^53)
let c2 = 0;
for (let i = 9007199254740988; i <= 9007199254740992; i++) {
  c2++;
  if (c2 > 20) break;
}
let c3 = 0;
for (let i = 9007199254740988; i < 9007199254740992; i += 1) c3++;
let d = 0;
for (let i = -9007199254740988; i >= -9007199254740992; i--) {
  d++;
  if (d > 20) break;
}
const big = 9007199254740991;
console.log(c2, c3, d, big + 1, big + 2, big * 1 + 3, -big - 2);
