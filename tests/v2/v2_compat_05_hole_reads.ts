export {};
// Reads of an index that is no element (a hole, past the end of an array or a string) come from the prototype chain:
// undefined as long as no prototype has an index key or an element (the fast answer of tsn2_get_elem), and the
// prototype's value as soon as one has.
const A: any[] = new Array(8);
A[2] = "two";
const out: any[] = [];
for (let i = 0; i < 10; i++) out.push(A[i]);
console.log(out.map(String).join(), A[100], A[-1], A[1.5], A[4294967295], A[4294967294]);
const s = "abc";
let n = 0; for (let i = 0; s[i] !== undefined; i++) n++;
console.log(n, s[3], s[99], (s as any)[-1], [1, 2, 3][3], [][0]);
class Sub extends Array<number> {}
const sub = new Sub(3); sub[1] = 5;
console.log(sub[0], sub[1], sub[7]);
// a prototype gets an index key: holes and out-of-range reads see it, elements do not
(Array.prototype as any)[5] = "proto5";
console.log(A[5], A[2], A[6], [1][5], sub[5], s[5]);
delete (Array.prototype as any)[5];
console.log(A[5], [1][5]);
(Object.prototype as any)[6] = "obj6";
console.log(A[6], A[5], [0][6], s[6], sub[6], ({} as any)[6]);
delete (Object.prototype as any)[6];
(String.prototype as any)[4] = "str4";
console.log(s[4], s[3], A[4]);
delete (String.prototype as any)[4];
(Sub.prototype as any)[2] = "sub2";
console.log(sub[2], sub[0], A[0], new Sub(4)[2]);
// an accessor on a prototype under an index key
Object.defineProperty(Array.prototype, "7", { get() { return "getter7:" + this.length; }, configurable: true });
console.log(A[7], [1, 2][7], A[2]);
delete (Array.prototype as any)[7];
console.log(A[7], A[9]);
// a dictionary-mode object as a prototype of an array
const dp: any = {}; for (let i = 0; i < 12; i++) dp["k" + i] = i; delete dp.k3;
const arr2: any = [1, , 3]; Object.setPrototypeOf(arr2, dp);
console.log(arr2[1], arr2[5], arr2.k4); dp[1] = "fromdict"; dp[5] = "five"; console.log(arr2[1], arr2[5], arr2[0]); delete dp[1]; console.log(arr2[1]);
// a sparse table filled late (mnemonist's FibonacciHeap consolidate)
function consolidate(size: number): number { const T: any[] = new Array(size); let c = 0; for (let i = 0; i < size; i += 7) T[i] = i; for (let i = 0; i < size; i++) if (T[i]) c += T[i]; return c; }
console.log(consolidate(1000), consolidate(10));
