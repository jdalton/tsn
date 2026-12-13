export {};
// ToPrimitive through [Symbol.toPrimitive]
const money = {
  [Symbol.toPrimitive](hint: string) {
    console.log("hint", hint);
    return hint === "string" ? "12 EUR" : 12;
  },
};
console.log(+money, `${money}`, (money as any) + 1, (money as any) * 2);
const bad = { [Symbol.toPrimitive]: () => ({}) };
try {
  console.log(+(bad as any));
} catch (e) {
  console.log(String(e));
}
