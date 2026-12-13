// An F-bounded generic class (class Hash<T extends Hash<T>>, noble's pattern) erased for the whole family: previously class_instance and ct recursed infinitely (stack overflow).
abstract class Hash<T extends Hash<T>> {
  abstract update(x: number): this;
  abstract digest(): number;
  twice(x: number): this {
    return this.update(x).update(x);
  }
}
class Sum extends Hash<Sum> {
  s = 0;
  update(x: number): this {
    this.s += x;
    return this;
  }
  digest(): number {
    return this.s;
  }
}
class Prod extends Hash<Prod> {
  p = 1;
  update(x: number): this {
    this.p *= x;
    return this;
  }
  digest(): number {
    return this.p;
  }
}
function run<T extends Hash<T>>(h: Hash<T>, xs: number[]): number {
  for (const x of xs) h.update(x);
  return h.twice(2).digest();
}
const hs: Hash<any>[] = [new Sum(), new Prod()];
for (const h of hs) console.log(run(h, [3, 4, 5]));
console.log(run(new Sum(), [1]), run(new Prod(), [7]));
