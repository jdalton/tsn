export {};
// built-in constructors through `new` (the Construct op)

const E: any = Error;
E.stackTraceLimit = 0;

const e1 = new Error("bad thing");
console.log(e1.message, e1.name, String(e1), e1 instanceof Error);
const e2: any = new Error("wrapped", { cause: e1 });
console.log(e2.cause === e1);
function Pt(this: any, x: number, y: number) { this.x = x; this.y = y; }
const p: any = new (Pt as any)(3, 4);
console.log(p, Object.keys(p), JSON.stringify(p));

const m = new Map([[1, "one"], [2, "two"]]);
const s = new Set("hello");
console.log(m, s);
console.log(new Array(0).length, new Array(1, 2));
console.log(new TypeError("tt").name, new RangeError("rr") instanceof Error);
