export {};
// valtio: array methods on a Proxy of an array go through its traps; older packages push onto array-likes.
let sets = 0, dels = 0;
const p: number[] = new Proxy([1, 2, 3], {
  set(t, k, v, r) { sets++; return Reflect.set(t, k, v, r); },
  deleteProperty(t, k) { dels++; return Reflect.deleteProperty(t, k); },
});
p.push(4); p.splice(0, 1);
console.log(p.length, p.join(), Array.isArray(p), sets, dels);
console.log(p.pop(), p.shift(), p.unshift(7, 8), p.join(), p.length, sets, dels);
console.log(JSON.stringify(p.splice(1, 1, 9, 10, 11)), p.join(), JSON.stringify(p.splice(-2)), p.join(), JSON.stringify(p.splice(0)), p.length);
const like: any = { length: 2, 0: "a", 1: "b" };
console.log(Array.prototype.push.call(like, "c", "d"), JSON.stringify(like));
console.log(Array.prototype.pop.call(like), Array.prototype.shift.call(like), JSON.stringify(like));
console.log(Array.prototype.unshift.call(like, "z"), JSON.stringify(Array.prototype.splice.call(like, 1, 1, "m", "n")), JSON.stringify(like));
const empty: any = {};
console.log(Array.prototype.pop.call(empty), Array.prototype.shift.call(empty), JSON.stringify(empty), Array.prototype.push.call(empty), Array.prototype.push.call(empty, 1), JSON.stringify(empty));
const sparse: any = { length: 4, 0: "a", 3: "d" };
console.log(Array.prototype.shift.call(sparse), JSON.stringify(sparse), Array.prototype.unshift.call(sparse, "x"), JSON.stringify(sparse));
try { Array.prototype.push.call(Object.freeze({ length: 0 }), 1); } catch (e: any) { console.log(e.name); }
try { Array.prototype.push.call(undefined as any, 1); } catch (e: any) { console.log(e.name); }
// sort / reverse / fill on a Proxy of an array (vue's reactive arrays) and on an array-like
{
  const log: string[] = [];
  const target = [5, 1, 4, 2, 3];
  const px: number[] = new Proxy(target, { set(t, k, v, r) { log.push("set " + String(k)); return Reflect.set(t, k, v, r); } });
  console.log(px.sort((a, b) => a - b) === px, target.join(), log.join(" ")); log.length = 0;
  console.log(px.reverse() === px, target.join(), log.length);
  px.fill(0, 1, 3); console.log(target.join());
  px.sort(); console.log(target.join());
  const holey: any[] = new Proxy([3, , 1, undefined, 2], {});
  holey.sort(); console.log(JSON.stringify(holey), 4 in holey, holey.length);
  const like: any = { length: 4, 0: "d", 1: "a", 3: "c" };
  Array.prototype.sort.call(like); console.log(JSON.stringify(like));
  Array.prototype.reverse.call(like); console.log(JSON.stringify(like));
  Array.prototype.fill.call(like, "z", -2); console.log(JSON.stringify(like));
  try { (px as any).sort(1); } catch (e: any) { console.log(e.constructor.name); }
}
