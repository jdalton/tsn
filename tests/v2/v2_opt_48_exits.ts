export {};
// fast loops left in the middle: index values that exist only as integers in the fast copy are made again at every exit
function show(x: unknown): string {
  return Object.is(x, -0) ? "-0" : String(x);
}

// a small interpreter: pc and sp live in doubles; the stack gets holes, strings, objects; jumps go anywhere
function vm(prog: any[], st: any[], steps: number): string {
  let pc = 0, sp = 0, n = 0;
  let log = "";
  try {
    while (pc < prog.length && n < steps) {
      n++;
      const op = prog[pc];
      pc = pc + 1;
      switch (op) {
        case 0: st[sp] = prog[pc]; pc = pc + 1; sp = sp + 1; break;
        case 1: sp = sp - 1; st[sp - 1] = st[sp - 1] + st[sp]; break;
        case 2: sp = sp - 1; st[sp - 1] = st[sp - 1] * st[sp]; break;
        case 3: st[sp] = st[sp - 1]; sp = sp + 1; break;
        case 4: pc = prog[pc]; break;
        case 5: sp = sp - 1; if (st[sp] > 0) pc = prog[pc]; else pc = pc + 1; break;
        case 6: st[sp] = sp; sp = sp + 1; break;
        case 7: st[sp] = pc; sp = sp + 1; break;
        default: log += "?" + show(op) + "@" + show(pc) + "," + show(sp) + " "; break;
      }
    }
  } catch (e) {
    log += (e as Error).constructor.name + "@" + show(pc) + "," + show(sp) + " ";
  }
  return log + "| " + show(pc) + " " + show(sp) + " " + st.map(show).join(",");
}
console.log(vm([0, 5, 0, 6, 1, 3, 2, 6, 7], [0, 0, 0, 0], 100));
console.log(vm([0, 5, 0, "x", 1, 3, 6, 7, 99], [0, 0, 0, 0], 100));
console.log(vm([0, 5, 1, 1, 1, 6], [], 100)); // the stack pointer goes negative
console.log(vm([6, 6, 6, 4, 1.5], [0, 0], 20)); // a jump to 1.5
console.log(vm([6, 4, -0, 6, 6], [0, 0, 0, 0], 9)); // to -0
console.log(vm([6, 4, NaN], [0, 0], 9), vm([6, 4, 4503599627370497], [0, 0], 9), vm([7, 4, undefined], [0, 0], 9), vm([4, -7], [0], 5), vm([4, "2", 6, 7], [0, 0, 0], 9));
console.log(vm([0, { valueOf: () => 3 }, 3, 2, 7], [1, 2, 3], 100), vm([0, 1n, 0, 2, 1], [0, 0], 9), vm([0, Symbol.iterator, 3, 2], [0, 0], 9).replace(/Symbol\(.*?\)/g, "S"));

// nests: a quicksort whose arrays turn out to hold something else half way
function sort(keys: any[], ids: any[], stack: any[]): string {
  let top = 0, turns = 0;
  stack[top++] = 0;
  stack[top++] = keys.length - 1;
  while (top > 0) {
    if (++turns > 2000) return "stopped " + top;
    const hi = stack[--top];
    const lo = stack[--top];
    if (lo >= hi) continue;
    let i = lo, j = hi;
    const pivot = keys[(lo + hi) >> 1];
    while (i <= j) {
      while (keys[i] < pivot) i++;
      while (keys[j] > pivot) j--;
      if (i <= j) {
        const a = keys[i]; keys[i] = keys[j]; keys[j] = a;
        const b = ids[i]; ids[i] = ids[j]; ids[j] = b;
        i++;
        j--;
      }
    }
    if (lo < j) { stack[top++] = lo; stack[top++] = j; }
    if (i < hi) { stack[top++] = i; stack[top++] = hi; }
  }
  return keys.map(show).join() + " " + ids.map(show).join() + " " + turns;
}
const base: number[] = [];
let seed = 7;
for (let i = 0; i < 40; i++) { seed = (seed * 48271) % 2147483647; base.push(seed % 50); }
const ids = () => base.map((_, i) => i);
console.log(sort(base.slice(), ids(), [0, 0]));
console.log(sort(base.map((x) => x / 2), ids().map(String), []));
console.log(sort(base.map((x, i) => (i % 7 ? x : String(x))), ids().map((x) => ({ toString: () => "#" + x })), new Array(100)));
console.log(sort(base.map((x) => (x === 3 ? -0 : x - 10)), new Array(40), [0, 0, 0, 0, 0, 0]));
{
  const same = base.slice();
  console.log(sort(same, same, [0, 0])); // keys and ids are one array
  const s2 = base.map((x) => x % 4);
  console.log(sort(s2, ids(), s2).slice(0, 80)); // the stack is the keys
  const s3: any[] = ids().map((x) => "i" + x);
  console.log(sort(base.slice(), s3, s3).slice(0, 80)); // the stack is the ids
}

// the index after the loop, for each way out of it
function last(a: any[], from: number, step: number, stop: number): string {
  let i = from, j = from, s: any = 0;
  for (let k = 0; k < stop; k++) {
    const x = a[i];
    if (x === "stop") break;
    s = s + a[j];
    j = i;
    i = i + step;
  }
  return show(i) + " " + show(j) + " " + show(s) + " " + 1 / i + " " + 1 / j;
}
for (const a of [[1, 2, 3, 4, 5, 6], [1, 2, "stop", 4], [1, , 3, 4], [1, "b", 3], [1, null, true, {}], []] as any[][])
  for (const [f, d] of [[0, 1], [-0, 1], [5, -1], [0, 2], [2, -2], [0, 0], [-0, 0], [-0, -0], [0.5, 0.5], [2, -1], [4294967290, 1], [2251799813685246, 1], [9007199254740990, 1]])
    console.log(last(a, f, d, 8));
