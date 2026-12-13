// expect-error: error[TSN2031]: assignments like +=, -= on BigInt64Array / BigUint64Array elements are not supported yet (read the value out, compute it, then store it back with =)
const b = new BigInt64Array(2);
b[0] += 5n;
console.log(b[0]);
