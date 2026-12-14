// OrdinaryToPrimitive must stop on a throwing getter, for both hints.
const bytes = new Uint8Array([9]);
let late = 0;
const badValue = {
  get valueOf() { throw new RangeError("first"); },
  get toString() { late++; throw new Error("late"); }
};
try { Reflect.defineProperty(bytes, "0", { value: badValue }); }
catch (e: any) { console.log(e.name, e.message, late, bytes[0]); }
try { Reflect.set(bytes, "2", badValue); }
catch (e: any) { console.log(e.name, e.message, late, bytes[0]); }
const badKey = {
  get toString() { throw new RangeError("key"); },
  get valueOf() { late++; throw new Error("late"); }
};
try { Reflect.set(bytes, badKey as any, 3); }
catch (e: any) { console.log(e.name, e.message, late, bytes[0]); }

// A callable proxy works for both ordinary and exotic conversion methods.
const ordinary = { valueOf: new Proxy(() => 23, {}) };
const exotic = { [Symbol.toPrimitive]: new Proxy((hint: string) => hint === "number" ? 37 : 0, {}) };
console.log(Reflect.defineProperty(bytes, "0", { value: ordinary }), bytes[0]);
console.log(Reflect.set(bytes, "0", exotic), bytes[0]);
