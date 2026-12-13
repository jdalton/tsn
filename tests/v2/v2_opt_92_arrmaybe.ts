export {};
// IPred::StrMaybe with Array.prototype's C methods (src/predict_natives.rs arr_direct_maybe): on a receiver that may be an
// array the native runs behind the test "an array of Array.prototype with no own named key"; anything else (subclasses, arrays
// with an own method or key, frozen arrays, strings, objects) as before. (Array-likes: the C methods do not take them yet.)
class MyArr extends Array<number> {
  push(...xs: number[]): number {
    console.log("MyArr.push", xs.length);
    return super.push(...xs);
  }
}
const own: any = [1, 2];
own.push = (x: any) => "own push " + x;
const tagged: any = [5, 6];
tagged.tag = "t";
const frozen = Object.freeze([7, 8]);
const recv: any[] = JSON.parse("[[1, 2, 3], []]");
const holes: any = [1, , 3];
recv.push(new MyArr(), own, tagged, frozen, holes, "str", { push: () => "obj push", join: () => "obj join" });
function go(o: any): any[] {
  const out: any[] = [];
  const t = (f: () => any) => { try { out.push(f()); } catch (e) { out.push((e as Error).constructor.name); } };
  t(() => o.push(9));
  t(() => o.indexOf(9));
  t(() => o.includes(2));
  t(() => o.lastIndexOf(9));
  t(() => o.join("-"));
  t(() => o.at(-1));
  t(() => JSON.stringify(o.slice(1)));
  t(() => o.unshift(0, 1));
  t(() => o.shift());
  t(() => o.pop());
  t(() => o.length);
  return out;
}
for (const o of recv) console.log(JSON.stringify(go(o)));
console.log(own.length, tagged.length, frozen.length);
// proven arrays: indexOf's fromIndex, a method the arguments give the array as an own key (JS got the built-in first)
const pa = [4, 1, 4, 2];
console.log(pa.indexOf(4), pa.indexOf(4, 1), pa.indexOf(4, -1), pa.lastIndexOf(4, 1), pa.includes(1, 2), pa.at(-1), pa.slice(1, -1).join("|"));
const pb: any = [1];
console.log(pb.indexOf((pb.indexOf = () => "own", 1)), pb.indexOf(1), pb.join((pb.join = () => "own2", "-")), pb.join());
const dm: any = new Date(0);
console.log(dm.getTime((dm.getTime = () => "ownt", 0)), dm.getTime());
const mm: any = new Map([[1, 2]]);
console.log(mm.get((mm.get = () => "ownm", 1)), mm.get(1));
// the method load before arguments that run code: the class test there, the native at the call
function pushAll(a: any, n: number): number { let t = 0; for (let i = 0; i < n; i++) t += a.push(sq(i)); return t; }
function sq(i: number): number { return i * i; }
const ma: any = new Map<number, number>(), sa: any = new Set<number>();
function fill(m: any, s: any, n: number): number { let t = 0; for (let i = 0; i < n; i++) { m.set(sq(i), sq(i + 1)); s.add(sq(i)); t += m.get(sq(i)) + (s.has(sq(i)) ? 1 : 0) + (m.has(sq(i + 7)) ? 1 : 0); } return t + (m.delete(sq(2)) ? 1 : 0) + (s.delete(sq(3)) ? 1 : 0); }
const ownp: any = [1]; ownp.push = function (x: any) { return "own" + x; };
console.log(pushAll([], 10), pushAll(ownp, 2), pushAll({ push: (x: any) => x }, 3), fill(ma, sa, 50), ma.size, sa.size);
let bad: any = [5];
console.log(bad.push((bad = { push: () => "obj" }, 6)), bad.push(7));
