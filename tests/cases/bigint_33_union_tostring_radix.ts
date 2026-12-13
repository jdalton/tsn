// toString(radix) on a number | bigint value (@noble/curves' numberToHexUnpadded: abignumber(num).toString(16)).
function abignumber<T extends number | bigint>(n: T): T {
  if (typeof n === 'bigint') {
    if (n < 0n) throw new RangeError('positive bigint expected, got ' + n);
  } else if (!Number.isSafeInteger(n)) throw new TypeError('bad number');
  return n;
}
function hexUnpadded(num: number | bigint): string {
  const hex = abignumber(num).toString(16);
  return hex.length & 1 ? '0' + hex : hex;
}
function toB(n: number | bigint, len: number): string {
  n = abignumber(n);
  const hex = n.toString(16);
  return hex.padStart(len * 2, '0') + '/' + n.toString();
}
console.log(hexUnpadded(255), hexUnpadded(4096n), hexUnpadded(2n ** 70n + 1n));
console.log(toB(10, 2), toB(123456789012345678901234567890n, 16));
const pick = (b: boolean): number | bigint => (b ? 5n : 1);
const v = pick(true);
try {
  console.log(v.toString(1));
} catch (e) {
  console.log((e as Error).name, (e as Error).message);
}
