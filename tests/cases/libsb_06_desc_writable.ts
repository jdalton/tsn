// es-toolkit copyProperties: `descriptor == null || descriptor.writable` in a program with no Object.freeze / seal
function copyProperties(target: any, source: any): void {
  const keys = Object.keys(source);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const descriptor = Object.getOwnPropertyDescriptor(target, key);
    if (descriptor == null || descriptor.writable) {
      target[key] = source[key];
    }
  }
}
const t: any = { a: 0, z: 9 };
copyProperties(t, { a: 1, b: [2], c: "s" });
console.log(JSON.stringify(t));
const d = Object.getOwnPropertyDescriptor(t, "a");
console.log(d?.writable, d?.enumerable, d?.value, Object.getOwnPropertyDescriptor(t, "nope") === undefined);
const f: any = Object.freeze({ k: 1 });
const fa: any = Object.freeze([1, 2]);
console.log(Object.getOwnPropertyDescriptor(f, "k")?.writable, Object.getOwnPropertyDescriptor(fa, "0")?.writable, Object.getOwnPropertyDescriptor(fa, "length")?.writable);
const g: any = { q: 1 };
Object.freeze(g);
const t2: any = { q: 5 };
copyProperties(g, t2);
console.log(g.q, Object.getOwnPropertyDescriptor(g, "q")?.writable);
