export {};
// String.prototype.valueOf called on a non-string throws V8's "String.prototype.valueOf requires that 'this' be a String";
// v2 shared the toString native, so the message named toString.
const s: any = "s";
const n: any = 1;
console.log(String.prototype.valueOf.call(s));
try {
  String.prototype.toString.call(n);
} catch (e) {
  console.log((e as Error).message);
}
try {
  String.prototype.valueOf.call(n);
} catch (e) {
  console.log((e as Error).message);
}
console.log(String.prototype.valueOf.call(new String("w") as any) === "w");
