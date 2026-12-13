// The global isNaN / isFinite receiving a Date (valibot's date: `!isNaN(input)`): first converted to a timestamp via Number(x)
function valid(x: unknown): boolean {
  // @ts-expect-error
  return x instanceof Date && !isNaN(x);
}
console.log(valid(new Date("2020-01-02T03:04:05Z")), valid(new Date("nope")), valid(3));
const d = new Date(0);
// @ts-expect-error
console.log(isFinite(d), isNaN("12"), isNaN("x"), isFinite(true));
