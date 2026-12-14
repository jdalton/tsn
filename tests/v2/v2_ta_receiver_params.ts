// Accesses with the same class and slot still need the actual receiver.
// Distinguish a fixed parameter, a loop-carried one and an aliasing store.
class Rows {
  src = new Uint8Array([1, 2, 3, 4]);
  dst = new Uint8Array(4);

  fixed(other: Rows, n: number) {
    for (let i = 0; i < n; i++) this.dst[i] = other.src[i];
  }

  alternating(other: Rows, n: number) {
    let row: Rows = this;
    for (let i = 0; i < n; i++) {
      this.dst[i] = row.src[i];
      row = row === this ? other : this;
    }
  }

  replace(alias: Rows, n: number) {
    for (let i = 0; i < n; i++) {
      this.dst[i] = this.src[i];
      if (i === 1) alias.src = new Uint8Array([11, 12, 13, 14]);
    }
  }

  callback(n: number, mutate: () => void) {
    for (let i = 0; i < n; i++) {
      this.dst[i] = this.src[i];
      if (i === 1) mutate();
    }
  }

  advance(n: number) {
    for (let i = 1; i < n; i++) this.dst[i] = this.src[i - 1] + 1;
  }
}
const first = new Rows();
const second = new Rows();
second.src.set([5, 8, 2, 9]);
first.fixed(second, 4);
console.log(first.dst.join());
first.alternating(second, 4);
console.log(first.dst.join());
first.replace(first, 4);
console.log(first.dst.join());
first.callback(4, () => { first.src = second.src; });
console.log(first.dst.join());
first.callback(4, () => { first.src[2] = 33; });
console.log(first.dst.join());
first.dst = first.src;
first.advance(4);
console.log(first.dst.join(), second.src.join());
