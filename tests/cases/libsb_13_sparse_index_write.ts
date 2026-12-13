// Writing past the end of an array leaves holes (msgpack ExtensionCodec.register: this.encoders[type] = encode).
type Enc = (x: number) => number;
class Codec {
  private readonly encoders: Array<Enc | undefined | null> = [];
  private readonly names: Array<string | undefined> = [];
  register(type: number, f: Enc, name: string): void {
    this.encoders[type] = f;
    this.names[type] = name;
  }
  run(x: number): void {
    for (let i = 0; i < this.encoders.length; i++) {
      const f = this.encoders[i];
      if (f != null) console.log(i, f(x), this.names[i]);
    }
    console.log("len", this.encoders.length, this.names.length, this.names[3] === undefined);
  }
}
const c = new Codec();
c.register(5, (x) => x * 2, "five");
c.register(2, (x) => x + 1, "two");
c.run(10);
const nums: number[] = [];
nums[3] = 7;
console.log(nums.length, nums[0], nums[3], nums.join(","));
console.log(Object.keys(nums).join("|"));
