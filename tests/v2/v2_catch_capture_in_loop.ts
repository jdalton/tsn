export {};
// v2 bug (found by w-v2node 2026-12-07): a catch binding captured by a closure, inside a loop, emits C that does not
// compile (`*v12 = v36` where v12 is a TsnV loop variable, not the box).
const fns: (() => void)[] = [() => { throw new Error("a"); }, () => {}];
const later: (() => void)[] = [];
for (let i = 0; i < fns.length; i++) {
  try {
    fns[i]();
  } catch (err) {
    later.push(() => console.log("caught", (err as Error).message));
  }
}
for (const f of later) f();
