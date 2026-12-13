// An object literal used as an interface has an extra member not in the interface (@noble/curves' hash in the ecdsa return): the property is still there
interface Signer {
  sign(m: number): number;
  name: string;
}
function make(k: number): Signer {
  const hash = (x: number) => x * 31;
  return Object.freeze({
    sign(m: number) {
      return m + k;
    },
    name: 'ecdsa',
    hash,
    extra: [k, k + 1],
  });
}
const s = make(2);
console.log(s.sign(3), s.name);
console.log(make(5).sign(1), make(7).name.length);
