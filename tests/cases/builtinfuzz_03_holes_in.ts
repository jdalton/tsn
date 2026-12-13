// A hole (an index `arr.length = n` grew past, never written) is not an own property: `1 in arr` is false and for-in does not
// visit it. rt/tsn_map.h answered true for every index below length, so a program testing `i in arr` (a very common "is this
// slot set" test) went on to read undefined as if it held a value.
function makeHoles(undef: number, holes: number): any[] {
  const a: any[] = [];
  for (let i = 0; i < undef; i++) a.push(undefined);
  a.length = undef + holes;
  return a;
}
function has(o: any, k: any): boolean {
  return k in o;
}
const typed = makeHoles(1, 2);
const a: any = typed; // read through a dynamic value, like an array that comes back from a library
console.log(has(a, 0), has(a, 1), has(a, 2), a.length);
console.log(JSON.stringify(a), JSON.stringify(Object.keys(typed)));
const filled: any = [1, undefined, 3]; // an element that *is* undefined (not a hole) is an own property
console.log(has(filled, 1), JSON.stringify(filled));
const sparse: any[] = [];
sparse[2] = "x";
const sp: any = sparse;
console.log(sp.length, has(sp, 0), has(sp, 2), JSON.stringify(sp));
const seen: string[] = [];
for (const k in typed) seen.push(k); // the typed array: for-in over a dynamic array is still unsupported
console.log(seen.join(","));
