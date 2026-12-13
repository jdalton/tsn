// `Object.freeze(x)` is called as the runtime's native when the binding and the key are the built-in ones
// (src/predict_natives.rs GOBJ_DIRECT); a program that replaces Object.freeze gets its own function every time.
export {};
const out: string[] = [];
class V {
  readonly a: number;
  constructor(a: number) { this.a = a; Object.freeze(this); }
}
const orig = Object.freeze;
let n = 0;
for (let i = 0; i < 3; i++) out.push(String(Object.isFrozen(new V(i))));
if (out.length === 3) {
  (Object as { freeze: unknown }).freeze = function <T>(o: T): T { n++; return o; };
}
for (let i = 0; i < 3; i++) out.push(String(Object.isFrozen(new V(i))));
Object.freeze = orig;
out.push(String(Object.isFrozen(new V(9))), String(n));
console.log(out.join(' '));
