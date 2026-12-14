// A hot mutating method can share the receiver contract with a helper.
// Keep the element conversions, missing-element result, and store order
// when the method call stays out of line.
class WindowedSum {
  values: Uint32Array;
  total = 0;
  count = 0;
  constructor(width: number, View = Uint32Array) {
    this.values = new View(width);
  }

  private adjust(index: number, previous: number) {
    const current = this.values[index];
    if (current !== undefined) {
      this.total = this.total + current - previous;
    }
  }

  replace(index: number, value: number) {
    const previous = this.values[index];
    this.values[index] = value;
    this.count++;
    this.adjust(index, previous);
    return previous;
  }
}

const windowed = new WindowedSum(4);
for (let i = 0; i < 50; i++) {
  windowed.replace(i % 4, i * 0x80000001);
}
console.log(windowed.total, windowed.count, windowed.values.join(","));
for (const index of [-1, -0, 0.5, 3, 4, NaN, Infinity]) {
  const prior = windowed.replace(index, -1.5);
  console.log(prior, windowed.count, windowed.total);
}
// On failure the element store is visible before the frozen counter throws.
const readOnly = Object.freeze(new WindowedSum(2));
try {
  readOnly.replace(1, 42);
} catch (error) {
  console.log(error instanceof TypeError, readOnly.values[1], readOnly.count, readOnly.total);
}
