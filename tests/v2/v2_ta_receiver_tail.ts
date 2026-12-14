// Reuse is valid only on the guarded loop edges, including zero trips.
// Plain stores after an early return must still be skipped.
class Pair {
  left: Uint32Array = new Uint32Array(5);
  right: Uint32Array = new Uint32Array(4);

  write(n: number, x: any, y: any) {
    const end = n >>> 0;
    let i = 0;
    while (i < end) {
      if (this.right[i] > 999) return -1;
      if (this.left[i] > 99) break;
      this.left[i] = this.right[i] + 1;
      this.right[i] = this.left[i] + 1;
      i++;
    }
    this.left[end] = x;
    this.right[end] = y;
    return i;
  }

  save(n: number, x: any) {
    const end = n >>> 0;
    const limit = this.right[0];
    let i = 0;
    while (i < end) {
      if (this.left[i] > limit) break;
      this.left[i] = this.right[i];
      i++;
    }
    this.left[end] = x;
    this.right[end] = limit;
  }

  change(n: number, x: any, y: any, update: () => void) {
    const end = n >>> 0;
    let i = 0;
    while (i < end) {
      this.left[i] = this.right[i] + 1;
      this.right[i] = this.left[i] + 1;
      i++;
    }
    this.left[end] = x;
    update();
    this.right[end] = y;
  }
}
const p = new Pair();
for (const n of [0, 1, 4, 5, 6, 3]) {
  p.left.fill(0);
  p.right.fill(0);
  console.log(p.write(n, -1.5, 0x80000001), p.left.join(), p.right.join());
}
p.left.fill(0);
p.right.fill(0);
p.left[1] = 100;
console.log(p.write(4, 27, 99), p.left.join(), p.right.join());
p.right[1] = 1000;
console.log(p.write(4, 17, 7), p.left.join(), p.right.join());

// A slow loop read can reach the same break as a fast one.
p.left.fill(0);
p.right.fill(0);
p.left[4] = 100;
console.log(p.write(5, 33, 35), p.left.join(), p.right.join());
p.right[0] = 0xffffffff;
p.save(2, 0x80000000);
console.log("saved", p.left.join(), p.right.join());
p.right[0] = 0;
p.save(1, { valueOf() { return 21; } });
console.log("break", p.left.join(), p.right.join());

let calls = 0;
const old = p.right;
p.write(0, 37, {
  valueOf() {
    calls++;
    console.log("before", p.left[0], calls);
    p.right = new Uint32Array(4);
    p.write(0, 51, 52);
    return 53;
  }
});
console.log("after", calls, p.left[0], old[0], p.right[0]);
p.write(0, {
  valueOf() {
    calls++;
    p.right = new Uint32Array(4);
    return 60;
  }
}, 61);
console.log("first", calls, p.left[0], p.right[0]);
try {
  p.write(0, 77, {valueOf() { calls++; throw new Error("stop"); }});
} catch (error: any) {
  console.log(error.message, calls, p.left[0], p.right[0]);
}
p.change(1, 80, 81, () => { p.right = new Uint32Array(4); });
console.log("between", p.left.join(), p.right.join());
p.change(0, { valueOf() { return 82; } }, 83, () => { p.right[1] = 77; });
console.log("between zero", p.left.join(), p.right.join());

const short = new Pair();
short.left = new Uint32Array(1);
console.log("short", short.write(1, 5, 6), short.left[0], short.right[1]);
short.left = new Uint32Array(0);
console.log("empty", short.write(0, 7, 9), short.right[0]);
short.left = new Uint32Array(new SharedArrayBuffer(16));
console.log("shared", short.write(0, 11, 12), short.left[0], short.right[0]);

const memory = new WebAssembly.Memory({initial: 1, maximum: 2});
p.right = new Uint32Array(memory.buffer, 4, 4);
p.left = new Uint32Array(memory.buffer, 0, 5);
p.write(1, -3, 83);
console.log("shared bytes", p.left.join());
p.write(0, {valueOf() {
  memory.grow(1);
  p.right = new Uint32Array(memory.buffer, 4, 4);
  return 90;
}}, 91);
console.log("grown", p.left.length, p.right[0]);
p.write(0, 92, 93);
console.log("detached", p.left.length, p.right[0]);

// The inner loop can exit directly to the outer header. After edge
// copies, the store must use the new x (22), even for a boxed value.
function pos(n: number) { return n | 0; }
class Probe {
  buf = new Uint32Array([11, 22, 33, 44]);
  outerAlias(slot: number) {
    const idx = pos(slot) >>> 0;
    let x = this.buf[0];
    let count = 0;
    const again = slot > 0;
    do {
      this.buf[idx] = x;
      console.log("alias", this.buf[idx], x);
      if (++count === 2) return;
      const old = x;
      x = this.buf[1];
      for (let i = 0; i < 2; i++) {
        if (this.buf[i] > old) return;
        if (again) break;
      }
    } while (again);
  }
  outerAfter(slot: number) {
    const idx = slot >>> 0;
    let x = this.buf[0];
    let count = 0;
    const again = slot > 0;
    do {
      this.buf[idx] = x;
      console.log("after", this.buf[idx], x);
      if (++count === 2) return;
      const next = this.buf[1];
      for (let i = 0; i < 2; i++) {
        if (this.buf[i] > x) return;
        if (again) break;
      }
      x = next;
    } while (again);
  }
  outerInline(slot: number) {
    const idx = pos(slot) >>> 0;
    let x = this.buf[0];
    let count = 0;
    const again = slot > 0;
    do {
      this.buf[idx] = x;
      console.log("inline", this.buf[idx], x);
      if (++count === 2) return;
      const next = this.buf[1];
      for (let i = 0; i < 2; i++) {
        if (this.buf[i] > x) return;
        if (again) break;
      }
      x = next;
    } while (again);
  }
  outerNum(slot: number) {
    const idx = pos(slot) >>> 0;
    let x = 11;
    let count = 0;
    const again = slot > 0;
    do {
      this.buf[idx] = x;
      console.log("num", this.buf[idx], x);
      if (++count === 2) return;
      const next = x + 11;
      for (let i = 0; i < 2; i++) {
        if (this.buf[i] > x) return;
        if (again) break;
      }
      x = next;
    } while (again);
  }
}
const probe = new Probe();
probe.outerAlias(3);
probe.outerAfter(3);
probe.outerInline(3);
probe.outerNum(3);
