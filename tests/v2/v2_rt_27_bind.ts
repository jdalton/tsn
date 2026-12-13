// Function.prototype.bind (rt/tsn2_lib.h): the bound arguments and the call's arguments in a frame buffer up to 16
// values (more: allocated), the name "bound <name>" interned. Names (ASCII, non-ASCII, empty, a name
// property redefined), length, calls with many arguments, new on a bound class / function, binds of binds.
const out: string[] = [];
function sum(...a: number[]): number { let s = 0; for (const x of a) s += x; return s; }
function three(this: { k: number } | null, a: number, b: number, c: number) { return (this ? this.k : 0) + a * 100 + b * 10 + c; }
const b1 = three.bind({ k: 1000 }, 1);
out.push(`${b1.name} ${b1.length} ${b1(2, 3)} ${(b1 as any)(4, 5, 6, 7)}`);
const b2 = b1.bind(null, 9);
out.push(`${b2.name} ${b2.length} ${b2(8)}`);
const many = sum.bind(null, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18);
out.push(`${many.name} ${many(19, 20)} ${many()}`);
const args: number[] = [];
for (let i = 0; i < 40; i++) args.push(i);
out.push(`${sum.bind(null)(...args)} ${sum.bind(null, ...args)(...args)}`);
const café = function () { return "c"; };
out.push(`${café.bind(null).name} ${(() => 1).bind(null).name === "bound "} ${function () {}.bind(null).name}`);
function renamed() { return 2; }
Object.defineProperty(renamed, "name", { value: "other" });
out.push(`${renamed.bind(null).name}`);
Object.defineProperty(renamed, "name", { value: 42 });
out.push(`${JSON.stringify(renamed.bind(null).name)}`);
class P { x: number; y: number; constructor(x: number, y: number) { this.x = x; this.y = y; } }
const BP = P.bind(null, 7);
const p = new (BP as any)(8);
out.push(`${BP.name} ${p.x} ${p.y} ${p instanceof P}`);
function Old(this: any, a: number, b: number) { this.s = a + b; }
const BO = Old.bind({ ignored: true }, 1);
out.push(`${new (BO as any)(2).s}`);
let acc = 0;
for (let i = 0; i < 20000; i++) acc += three.bind({ k: i % 2 ? 0 : i }, i % 10)(1, 2) % 997;
out.push(`loop ${acc}`);
console.log(out.join("\n"));
