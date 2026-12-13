// typeof a callable object (a function with properties, @noble/hashes's CHash): it is "function"
type H = ((m: string) => string) & { outputLen: number };
const h: H = Object.assign((m: string) => m + '!', { outputLen: 32 });
function check(x: H): string {
  if (typeof x !== 'function') throw new Error('not a hash');
  return x('a') + ' ' + x.outputLen;
}
console.log(check(h), typeof h);
