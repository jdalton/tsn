export {};
// A frozen object's writes are TypeErrors in strict mode (ES modules), isFrozen reports it, frozen arrays reject push.
"use strict";
const binding = Object.freeze({ pid: 1, runtime: "pi", tags: ["a"] });
try {
  (binding as { pid: number }).pid = 2;
} catch (e) {
  console.log((e as Error).constructor.name, (e as Error).message);
}
binding.tags.push("b"); // shallow
console.log(binding.pid, binding.tags.join(","), Object.isFrozen(binding), Object.isFrozen(binding.tags));
const list = Object.freeze([1, 2, 3]);
try {
  (list as number[]).push(4);
} catch (e) {
  console.log((e as Error).constructor.name, (e as Error).message);
}
const map = new WeakMap<object, string>();
map.set(binding, "ok");
console.log(map.get(binding), Object.isFrozen({}), Object.isFrozen(Object.freeze({})));
