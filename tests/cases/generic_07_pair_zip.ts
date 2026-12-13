// Testing multiple type parameters: the Pair<A, B> generic container with zip/unzip to compute associations over two columns of data.
class Pair<A, B> {
  first: A;
  second: B;

  constructor(first: A, second: B) {
    this.first = first;
    this.second = second;
  }

  mapFirst<C>(fn: (value: A) => C): Pair<C, B> {
    return new Pair(fn(this.first), this.second);
  }

  mapSecond<C>(fn: (value: B) => C): Pair<A, C> {
    return new Pair(this.first, fn(this.second));
  }

  swap(): Pair<B, A> {
    return new Pair(this.second, this.first);
  }

  label(): string {
    return `${this.first}_${this.second}`;
  }
}

function zip<A, B>(left: A[], right: B[]): Pair<A, B>[] {
  const out: Pair<A, B>[] = [];
  const limit = left.length < right.length ? left.length : right.length;
  for (let i = 0; i < limit; i++) {
    out.push(new Pair(left[i], right[i]));
  }
  return out;
}

function unzip<A, B>(pairs: Pair<A, B>[]): Pair<A[], B[]> {
  const left: A[] = [];
  const right: B[] = [];
  for (const pair of pairs) {
    left.push(pair.first);
    right.push(pair.second);
  }
  return new Pair(left, right);
}

const ids: number[] = [];
const costs: number[] = [];
for (let i = 0; i < 36; i++) {
  ids.push(200 + i);
  costs.push((i * 19) % 120);
}

const pairs = zip(ids, costs);
const doubled = pairs.map((pair) => pair.mapSecond((cost) => cost * 2));
const swapped = doubled.map((pair) => pair.swap());
const columns = unzip(swapped);

let sum = 0;
let maxCost = 0;
let maxId = 0;
for (const pair of doubled) {
  sum += pair.second;
  if (pair.second > maxCost) {
    maxCost = pair.second;
    maxId = pair.first;
  }
}
const labels: string[] = [];
for (let i = 0; i < 4; i++) {
  labels.push(pairs[i].label());
}
console.log("pairs", pairs.length, "sum", sum, "maxCost", maxCost, "maxId", maxId);
console.log("columns", columns.first.length, columns.second.length, columns.first[0], columns.second[0]);
console.log("labels", labels[0], labels[1], labels[2], labels[3]);
