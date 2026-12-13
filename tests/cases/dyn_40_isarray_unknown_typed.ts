// unknown narrowed via Array.isArray and returned as T[] (@noble/curves's aarray): it is an array with a fixed element type
function aarray<T>(item: unknown, title: string, inner: (elm: T, title: string) => void = () => {}): T[] {
  if (!Array.isArray(item)) throw new TypeError(`"${title}" expected array, got type=${typeof item}`);
  for (let i = 0; i < item.length; i++) inner(item[i], `${title}[${i}]`);
  return item;
}
const m: [bigint[], bigint[]] = [[1n, 2n], [3n]];
aarray<bigint[]>(m, 'map');
const back = aarray<bigint[]>(m, 'map', (e, t) => console.log(t, e.length));
back[1].push(4n);
console.log(back[0][1], back[1].length, m[1].length, back === m);
const ns = aarray<number>([1, 2, 3], 'ns');
console.log(ns.reduce((a, b) => a + b, 0));
try { aarray<number>(5, 'five'); } catch (e) { console.log((e as Error).message); }
