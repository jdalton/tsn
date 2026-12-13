export {};
// the Symbol.iterator protocol: user iterables in for-of, spread, destructuring, yield*, and IteratorClose
const log: string[] = [];
function counter(n: number, name: string) {
  return {
    [Symbol.iterator]() {
      let i = 0;
      log.push(name + ":open");
      return {
        next() { i++; return i <= n ? { value: i, done: false } : { value: undefined, done: true }; },
        return() { log.push(name + ":return"); return { value: undefined, done: true }; },
      };
    },
  };
}
for (const x of counter(3, "a")) log.push("a" + x);
for (const x of counter(5, "b")) { if (x === 2) break; log.push("b" + x); }
function early(): number { for (const x of counter(5, "c")) { if (x === 3) return x; } return -1; }
log.push("early " + early());
outer: for (const y of [1, 2]) {
  for (const x of counter(5, "d" + y)) { if (x === 2) continue outer; log.push("d" + x); }
}
try { for (const x of counter(5, "e")) { if (x === 2) throw new Error("boom"); } } catch (e) { log.push("caught " + (e as Error).message); }
// a throwing `return` on a throw completion is ignored; on break it propagates
const bad: any = { [Symbol.iterator]() { return { next() { return { value: 1, done: false }; }, return() { throw new Error("ret"); } }; } };
try { for (const x of bad) throw new Error("body " + x); } catch (e) { log.push((e as Error).message); }
try { for (const x of bad) { log.push("x" + x); break; } } catch (e) { log.push((e as Error).message); }
// a non-object return result is a TypeError on break
const prim: any = { [Symbol.iterator]() { return { next() { return { value: 1, done: false }; }, return() { return 1; } }; } };
try { for (const _ of prim) break; } catch (e) { log.push((e as Error).constructor.name + ": " + (e as Error).message); }
console.log(log.join(" "));
console.log([...counter(4, "s")], log[log.length - 1]);
const [p, q] = counter(9, "z") as any;
console.log(p, q, log.slice(-2).join(" "));
function* g() { yield* counter(2, "y") as any; yield 99; }
console.log([...g()]);
// generator objects and array iterators are iterable (they return themselves)
function* nums() { yield 1; yield 2; yield 3; }
const it = nums();
console.log(it[Symbol.iterator]() === it, [...it]);
for (const v of nums()) { if (v === 2) break; console.log("v", v); }
const m = new Map([["k", 1]]);
const mi = m.entries();
console.log(mi[Symbol.iterator]() === mi);
// errors
try { for (const _ of {} as any) {} } catch (e) { console.log((e as Error).constructor.name); }
try { for (const _ of { [Symbol.iterator]() { return 5; } } as any) {} } catch (e) { console.log((e as Error).message); }
try { for (const _ of { [Symbol.iterator]() { return { next() { return 3; } }; } } as any) {} } catch (e) { console.log((e as Error).message); }
class Range {
  constructor(private lo: number, private hi: number) {}
  *[Symbol.iterator]() { for (let i = this.lo; i < this.hi; i++) yield i; }
}
console.log([...new Range(2, 6)], Array.from(new Range(0, 3)));
let sum = 0;
for (const v of new Range(1, 5)) sum += v;
console.log(sum);
// labeled break / continue leaving a try statement run its finally
lab: { try { break lab; } finally { console.log("fin lab"); } }
outer2: for (let i = 0; i < 2; i++) {
  for (;;) { try { if (i === 0) continue outer2; break outer2; } finally { console.log("fin", i); } }
}
