// Previously unsupported: a method's return type written as this (chained calls).
class Builder {
  parts: string[] = [];
  add(s: string): this { this.parts.push(s); return this; }
  when(cond: boolean, s: string): this { if (cond) this.parts.push(s); return this; }
  build(): string { return this.parts.join(" "); }
}
class HtmlBuilder extends Builder {
  tag(name: string): this { this.parts.push("<" + name + ">"); return this; }
}
console.log(new Builder().add("a").when(false, "x").add("b").build());
const h = new HtmlBuilder();
console.log(h.add("x").tag("p").add("y").tag("br").build());
const same: HtmlBuilder = h.tag("i");
console.log(same === h, same.parts.length);
class AppError extends Error {
  detail: string = "";
  withDetail(d: string): this { this.detail = d; return this; }
}
try { throw new AppError("boom").withDetail("more"); } catch (e) { if (e instanceof AppError) console.log(e.message, e.detail); }
