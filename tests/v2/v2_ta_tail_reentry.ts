export {};

// A second store may miss after the first succeeds. On the final turn
// the call can still mutate the input or throw before the counter update.
class Recorder {
  calls = 0;
  fail = 0;
  record(i: number, x: number, data: Uint32Array) {
    this.calls++;
    console.log("record", this.calls, 1 / i, x, data.join());
    data[2] += 3;
    if (this.calls === this.fail) throw new Error("stop");
  }
}

function update(bases: Uint32Array, data: Uint32Array, out: Uint32Array, tags: Uint32Array, log: Recorder) {
  const shifts = [0, 1, 2, 3];
  for (let t = 0; t < bases.length; t++) {
    const base = bases[t];
    for (let i = 0; i < 4; i++) {
      const k = base + shifts[i];
      if (!data[k]) continue;
      const x = data[base] + data[k];
      if (x < 1) continue;
      out[k] = x;
      tags[k] = base;
      log.record(k, x, data);
    }
  }
}

for (const n of [0, 2, 4, 8]) {
  const log = new Recorder();
  log.fail = n;
  const data = new Uint32Array([11, 12, 13, 14, 15, 16]);
  const out = n === 8 ? data : new Uint32Array(6);
  const tags = new Uint32Array(n === 8 ? 2 : 6);
  try {
    update(new Uint32Array([1, 0]), data, out, tags, log);
  } catch (e: any) {
    console.log(e.message);
  } finally {
    console.log(log.calls, data.join(), out.join(), tags.join());
  }
}

// A call's argument conversion can replace a view and change a captured
// index to negative zero. Re-enter with the new bindings, even on a miss.
function change(fail: number) {
  let base = 1;
  let data = new Uint32Array([3, 5, 7, 9, 11, 13, 15]);
  let count = 0;
  const out = new Uint32Array(8);
  const shifts = [-1, 0, -2, -3];
  const log = new Recorder();
  const addend: any = {
    valueOf() {
      count++;
      if (count === 1) {
        base = -0;
        data = new Uint32Array([21, 22, 23]);
      }
      if (count === fail) throw new Error("coerce");
      return 10;
    }
  };
  try {
    for (let i = 0; i < 4; i++) {
      const k = base - shifts[i];
      if (!data[k]) continue;
      const x = data[base] + data[k];
      if (x < 1) continue;
      out[k] = x;
      log.record(k, x + addend, data);
    }
  } catch (e: any) {
    console.log(e.message);
  } finally {
    console.log("convert", count, 1 / base, data.join(), out.join());
  }
}
change(0);
change(2);

// The call path and the continue path share a latch. The call path
// alone updates base. Reusing the entry shadow would lose -0 or 0.5.
function merge(base: number, next: number) {
  const src = new Uint32Array([11, 22, 0, 44, 55, 66, 77, 88]);
  const dst = new Uint32Array(8);
  const offsets = [0, -1, -2, -3];
  const log = new Recorder();
  for (let i = 0; i < 4; i++) {
    const k = base - offsets[i];
    if (!src[k]) continue;
    const x = src[k] + src[base];
    if (x < 1) continue;
    dst[k] = x;
    log.record(k, x, src);
    base = next;
  }
  console.log("merge", 1 / base, dst.join());
}
merge(1, -0);
merge(1, 0.5);
merge(1, 3);
merge(2, 0);
