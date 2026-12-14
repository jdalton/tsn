// Same view and overlapping views. A store can affect the next read, even
// when the two fields are different. Include both sides of the unsigned range.
class Views {
  left: Uint32Array;
  right: Uint32Array;

  constructor(buffer: ArrayBufferLike, offset: number) {
    this.left = new Uint32Array(buffer, 0, 5);
    this.right = new Uint32Array(buffer, offset, 4);
  }

  propagate(n: number) {
    for (let i = 0; i < n; i++) {
      this.right[i] = this.left[i] + 1;
      this.left[i] = this.right[i];
    }
  }

  // On the second store's out-of-bounds exit the increment must not run twice.
  bump(n: number) {
    for (let i = 0; i < n; i++) {
      this.left[0] = this.left[0] + 1;
      this.right[i] = this.left[0];
    }
  }

  pick(n: number) {
    for (let i = 0; i < n; i++) {
      let x = this.left[i];
      if (this.right[i] > x) x = this.right[i];
      this.left[i] = x;
    }
  }
}

for (const offset of [0, 4]) {
  const x = new Views(new ArrayBuffer(24), offset);
  x.left.set([0x7fffffff, 0xffffffff, 7, 0x80000000, 13]);
  x.propagate(0);
  console.log(x.left.join());
  x.propagate(4);
  console.log(x.left.join());
  x.right = new Uint32Array([0xffffffff, 4, 0x80000000, 0]);
  x.pick(4);
  console.log(x.left.join());
  x.right = new Uint32Array(2);
  x.bump(7);
  console.log(x.left[0], x.right.join());
  x.right = new Uint32Array(5);
  x.bump(3);
  console.log(x.left[0], x.right.join());
}

const shared = new Views(new SharedArrayBuffer(24), 4);
shared.left[0] = 17;
shared.propagate(4);
console.log(shared.left.join());

const memory = new WebAssembly.Memory({initial: 1, maximum: 2});
const before = new Views(memory.buffer, 4);
before.left[0] = 31;
before.propagate(4);
memory.grow(1);
before.propagate(0);
before.bump(3);
console.log(before.left.length, before.left[0], before.right[1]);
const after = new Views(memory.buffer, 4);
after.bump(2);
console.log(after.left.join());

// A failed number guard must run valueOf exactly once, at the assignment.
// Re-enter the method, then change both the value and the field for the next turn.
class Writer {
  sink = new Int32Array(4);
  steps = new Int32Array(4);
  write(value: any, n: number) {
    for (let i = 0; i < n; i++) {
      this.steps[i] = this.steps[i] + 1;
      this.sink[i] = value;
    }
  }
}
const writer = new Writer();
const oldSink = writer.sink;
let conversions = 0;
writer.write({
  valueOf() {
    conversions++;
    if (conversions === 1) {
      writer.sink = new Int32Array(4);
      writer.write(90, 1);
    }
    return conversions + 12;
  }
}, 3);
console.log(conversions, oldSink.join(), writer.sink.join(), writer.steps.join());

// A store on a middle iteration invokes user code *after* the first store.
// The assignment still targets the old view. The next iteration must see
// the new field and the grown memory, and must not repeat the increment.
const backing = new WebAssembly.Memory({initial: 1, maximum: 2});
let calls = 0;
class Reenter {
  out = new Uint16Array(4);
  state = new Uint16Array(backing.buffer, 8, 4);
  update(n: number) {
    for (let i = 0; i < n; i++) {
      const view = this.state;
      this.state[i] = view[i] + 1;
      if (i === 1) this.out[i] = view as any;
      else this.out[i] = this.state[i];
    }
  }
  grow() {
    calls++;
    this.out = new Uint16Array(4);
    backing.grow(1);
    this.state = new Uint16Array(backing.buffer, 8, 4);
    this.state[2] = 100;
    this.update(1);
    return 42;
  }
}
const reenter = new Reenter();
const oldOut = reenter.out;
const oldState = reenter.state;
(oldState as any).valueOf = () => reenter.grow();
reenter.update(4);
console.log(calls, oldOut.join(), oldState.length, reenter.state.join(), reenter.out.join());

// Different widths over the same bytes. Each clamped store can change a
// later signed read. Include high, negative and in-range values.
class Narrow {
  source: Int16Array;
  dest: Uint8ClampedArray;
  constructor(bytes: ArrayBuffer) {
    this.source = new Int16Array(bytes, 0, 6);
    this.dest = new Uint8ClampedArray(bytes, 4, 6);
  }
  narrow(n: number) {
    for (let i = 0; i < n; i++) this.dest[i] = this.source[i];
  }
}
const overlap = new Narrow(new ArrayBuffer(16));
overlap.source.set([300, -1, 23, -10, 0, 42]);
overlap.narrow(6);
console.log(overlap.dest.join(), overlap.source.join());
