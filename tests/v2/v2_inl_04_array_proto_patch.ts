// Array.prototype.map replaced through an alias: later calls (also of a callback that took numbers before) see the new one.
export {};
const nums = [1, 2, 3];
const twice = (x: any) => x + x;
console.log(JSON.stringify(nums.map(twice)));
const AP: any = Array.prototype;
const orig = AP.map;
AP.map = function (this: any[], cb: (v: any, i: number) => any) {
  const out: any[] = [];
  for (let i = 0; i < this.length; i++) out.push(cb("s" + this[i], i));
  return out;
};
console.log(JSON.stringify(nums.map(twice)));
let total = 0;
for (let r = 0; r < 3; r++) total += nums.map(twice).length;
console.log(total);
AP.map = orig;
console.log(JSON.stringify(nums.map(twice)), nums.map.name);
