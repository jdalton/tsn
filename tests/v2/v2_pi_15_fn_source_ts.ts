export {};
// Function.prototype.toString of TypeScript functions: the text with the types erased (Node's type stripping; the
// whitespace differs between --experimental-strip-types and --experimental-transform-types, so compare without it)
interface Shape { area(): number }
type Pair<T> = [T, T];
function f<T>(this: unknown, a: number, b?: string): T { return a as unknown as T; }
abstract class A<T> implements Shape {
  private x!: number;
  protected readonly y: number = 2;
  declare z: string;
  abstract w(): void;
  area(): number { return this.y; }
  static async *g<U>(v: U): AsyncGenerator<U> { yield v!; }
  public get q(): number { return 1; }
  over(a: string): void;
  over(a: number): void;
  over(a: unknown): void { console.log(a); }
}
class B extends A<number> { w(): void {} }
const arrow = async <T,>(q: T): Promise<T> => q satisfies T;
const pair = (p: Pair<number>): number => p[0]!;
const m = new Map<string, number>();
const g = function named<K>(k: K): K { return k; };
const ws = (fn: unknown) => console.log(JSON.stringify(Function.prototype.toString.call(fn).replace(/\s+/g, "")));
for (const fn of [f, A, B, A.g, arrow, pair, g, A.prototype.area, A.prototype.over, Object.getOwnPropertyDescriptor(A.prototype, "q")!.get]) ws(fn);
console.log(m.size, new B().area());
