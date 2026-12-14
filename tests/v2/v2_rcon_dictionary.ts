// A method can keep the same receiver while its field changes position.
// A successful receiver check before deleting min must not survive the edit.
function makeScore(min: number) {
  return {
    kind: "score",
    min,
    hits: 0,
    score(xs: number[]): number {
      let sum = 0;
      for (let i = 0; i < xs.length; i++) {
        if (xs[i] >= this.min) {
          sum += xs[i];
          this.hits++;
        }
      }
      return sum;
    },
  };
}

const row = makeScore(2);
const input = [1, 2, 3, 4, 5, 6];
for (let i = 0; i < 32; i++) Reflect.set(row, "extra" + i, i);
Reflect.deleteProperty(row, "extra11");
for (let call = 0; call < 4; call++) {
  if (call === 2) {
    Reflect.deleteProperty(row, "min");
    row.min = 5;
  }
  console.log(row.score(input), row.hits);
}
