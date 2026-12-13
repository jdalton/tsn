// A get accessor in an object literal used as an interface (@noble/curves' createHasher: get defaults() returns a fresh snapshot each time)
type Defaults = { DST: string; k: number; tags: string[] };
interface Hasher {
  readonly defaults: Defaults;
  hash(msg: string): string;
}
function createHasher(d: Defaults): Hasher {
  const snapshot = (src: Defaults): Defaults => Object.freeze({ ...src, tags: src.tags.slice() });
  const safe = snapshot(d);
  let reads = 0;
  return Object.freeze({
    get defaults() {
      reads++;
      return snapshot(safe);
    },
    hash(msg: string): string {
      return safe.DST + ':' + msg + ':' + reads;
    },
  });
}
const h = createHasher({ DST: 'tag', k: 128, tags: ['a'] });
const d1 = h.defaults;
d1.tags.push('mutated');
const d2 = h.defaults;
console.log(d1.tags.join(','), d2.tags.join(','), d1 === d2, h.hash('m'), d2.DST, d2.k);
const hs: Hasher[] = [h, createHasher({ DST: 'x', k: 1, tags: [] })];
for (const x of hs) console.log(x.defaults.DST, x.hash('z'));
