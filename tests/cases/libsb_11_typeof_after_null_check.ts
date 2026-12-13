// @msgpack/msgpack Encoder.doEncode in a generic class instance: `object: unknown`, after `object == null` it narrows to `{}`,
// which still holds booleans / numbers / strings (the typeof branches must stay reachable)
class Enc<C = undefined> {
  out: string[] = [];
  ctx: C | undefined = undefined;
  doEncode(object: unknown): void {
    if (object == null) {
      this.out.push("nil");
    } else if (typeof object === "boolean") {
      this.out.push("bool:" + object);
    } else if (typeof object === "number") {
      this.out.push("num:" + object);
    } else if (typeof object === "string") {
      this.out.push("str:" + object);
    } else if (typeof object === "bigint") {
      this.out.push("big:" + object);
    } else {
      this.out.push("obj");
    }
  }
}
const e = new Enc();
for (const v of [null, true, 3, "s", 5n, {}, [1]]) e.doEncode(v);
const e2 = new Enc<number>();
e2.doEncode(false);
console.log(e.out.join(" "), e2.out.join(" "));
