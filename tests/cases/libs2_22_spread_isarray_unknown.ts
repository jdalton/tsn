// unknown narrowed by Array.isArray then spread into an array literal (valibot's _merge.ts: `const next = [...value1]`)
function merge(a: unknown, b: unknown): unknown {
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) {
    const next = [...a];
    for (let i = 0; i < a.length; i++) {
      if (b[i] !== undefined) next[i] = b[i];
    }
    return next;
  }
  return b;
}
console.log(JSON.stringify(merge([1, "x", null], [undefined, 2, 3])));
console.log(JSON.stringify(merge(JSON.parse('[{"k":1},[2]]'), [5, undefined])));
console.log(JSON.stringify(merge(1, "y")));
