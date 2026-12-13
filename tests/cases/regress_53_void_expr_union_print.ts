// Previously unsupported: void expressions; console.log printing a union of several primitive types (number | string).
let n = 0;
function bump(): number { n += 1; return n; }
void bump();
void 0;
const u = void bump();
console.log(n, u === undefined, typeof void 0);
void (async (): Promise<void> => { await Promise.resolve(); console.log("async ran " + n); })();
function f(): void { return void bump(); }
f();
console.log(n);
const u1: number | string = n > 2 ? 5 : "five";
const u2: string | boolean | null = n > 100 ? "s" : null;
const u3: number | undefined = n > 100 ? 1 : undefined;
const u4: string | number | boolean = true;
console.log(u1);
console.log(u2, u3, u4);
let u5: number | string = "txt";
console.log(u5, typeof u5);
u5 = -0;
console.log(u5, [1, 2].length, u1, "end");
