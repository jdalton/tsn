function id<T = string>(x: T): T { return x; }
const f: (x: string) => string = id;
console.log(f("a"));
const g = id<number>;
console.log(g(3));
