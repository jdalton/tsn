// Use .call to exercise the method bodies even at small call sites.
// A successful first read does not prove a second view or its bounds.
// Read y after updating x. Overlapping views can observe that write.
class Channels {
  x = new Uint32Array(5);
  y: Uint32Array = new Uint32Array(5);
  shift(n: number) {
    const a = this.x[0];
    const b = this.y[0];
    let i = 0;
    while (i < n) {
      this.x[i] = this.x[i + 1];
      this.y[i] = this.y[i + 1];
      i++;
    }
    this.x[i] = a;
    this.y[i] = b;
  }

  // Missing the second write may not repeat the preceding increment.
  bump(n: number) {
    const a = this.x[0];
    const b = this.y[0];
    for (let i = 0; i < n; i++) {
      this.x[0] = this.x[0] + 1;
      this.y[i] = this.x[0];
    }
    return [a, b, this.x[0]].join();
  }

  move(i: number) {
    const saved = this.x[i];
    while (i > 0) {
      const prev = (i - 1) >>> 0;
      this.x[i] = this.x[prev];
      i = prev;
    }
    this.x[i] = saved;
    return 1 / i;
  }
}
const pair = new Channels();
const memory = new WebAssembly.Memory({initial: 1, maximum: 3});
for (const offset of [0, 4]) {
  pair.x = new Uint32Array(memory.buffer, offset, 5);
  pair.y = new Uint32Array(memory.buffer, 0, 5);
  pair.x.set([0xffffffff, 7, 0x80000000, 13, 19]);
  for (const n of [0, 1, 4, 5, 6]) {
    pair.shift.call(pair, n);
    console.log(offset, n, pair.x.join(), pair.y.join());
  }
}
memory.grow(1);
pair.shift.call(pair, 2);
console.log(pair.x.length, pair.y.length);
pair.x = new Uint32Array([0x80000001, 7, 13, 0xffffffff, 19]);
for (const n of [3, 0, -0, -1, 0.5, 1.5, NaN, 5]) {
  console.log(pair.move.call(pair, n), pair.x.join());
}
for (const n of [0, 1, 2, 4]) {
  pair.y = new Uint32Array(n);
  pair.shift.call(pair, 3);
  console.log(n, pair.x.join(), pair.y.join(), pair.bump.call(pair, 4), pair.y.join());
}
pair.y = new Uint32Array(new SharedArrayBuffer(20));
pair.shift.call(pair, 2);
console.log(pair.x.join(), pair.y.join());

// A coercion can re-enter and detach the buffer after the initial read.
// The outer loop must see the replacement, its final store the saved value.
class Replace {
  words = new Uint32Array(memory.buffer, 0, 4);
  limit: any = 0;
  run() {
    const saved = this.words[0];
    const end = this.limit >>> 0;
    let i = 0;
    while (i < end) {
      this.words[i] = this.words[i + 1];
      i++;
    }
    this.words[i] = saved;
  }
}
const obj = new Replace();
obj.words.set([0xffffffff, 2, 3, 4]);
let calls = 0;
obj.limit = {
  valueOf() {
    calls++;
    obj.limit = 1;
    obj.run.call(obj);
    memory.grow(1);
    obj.words = new Uint32Array([8, 9, 10, 11]);
    return 2;
  }
};
obj.run.call(obj);
console.log(calls, obj.words.join());
obj.limit = { valueOf() { calls++; throw new Error("stop"); } };
try { obj.run.call(obj); } catch (e: any) { console.log(e.message, calls, obj.words.join()); }
for (const n of [0, -0, 1.75, NaN, 3]) {
  obj.limit = n;
  obj.run.call(obj);
  console.log(1 / n, obj.words.join());
}
