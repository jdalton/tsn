// `x.m === C.prototype.m`: whether x still uses C's implementation (openai client.ts: `this.fetchWithTimeout === OpenAI.prototype.fetchWithTimeout`).
class Base {
  fetchIt(): string {
    return "base";
  }
  other(): number {
    return 1;
  }
  run(): string {
    const custom = this.fetchIt !== Base.prototype.fetchIt;
    return (this.fetchIt === Base.prototype.fetchIt ? "default" : "custom") + " " + custom + " " + (Base.prototype.other == this.other);
  }
}
class Sub extends Base {
  override fetchIt(): string {
    return "sub";
  }
}
class Sub2 extends Base {}
class Sub3 extends Sub {}
console.log(new Base().run(), new Sub().run(), new Sub2().run(), new Sub3().run());
const s3 = new Sub3();
console.log(s3.fetchIt === Sub.prototype.fetchIt, s3.fetchIt === Base.prototype.fetchIt, new Sub2().fetchIt === Sub.prototype.fetchIt);
