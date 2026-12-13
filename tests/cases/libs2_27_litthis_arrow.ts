// Inside a method using this in an object literal, an arrow function also uses this (valibot's objectWithRestAsync: `.filter(([key]) => ... this.entries ...)`)
export {};
interface S {
  entries: Record<string, number>;
  rest(input: Record<string, number>): string[];
  later(input: Record<string, number>): () => number;
}
function make(entries: Record<string, number>): S {
  return {
    entries,
    rest(input) {
      return Object.entries(input)
        .filter(([key]) => !Object.prototype.hasOwnProperty.call(this.entries, key))
        .map(([key, value]) => `${key}=${value + (this.entries["base"] ?? 0)}`);
    },
    later(input) {
      return () => Object.keys(input).length + Object.keys(this.entries).length;
    },
  };
}
const s = make({ a: 1, base: 10 });
console.log(s.rest({ a: 5, b: 6, c: 7 }).join(","));
const f = s.later({ x: 1 });
console.log(f());
const copy: S = { ...s };
copy.entries = { q: 1, r: 2, t: 3 };
console.log(copy.rest({ q: 1, z: 2 }).join(","), copy.later({})());
