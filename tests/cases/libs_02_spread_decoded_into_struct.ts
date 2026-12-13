// An object converted from a dynamic value (the source has keys not written in the type) is spread into another fixed-field object: only the written fields are copied.
// After the spread, no one looks at the resulting object's keys (not output as JSON, no Object.keys, no for-in), so the extra keys are invisible and it need not stop
// (marked: `{ headerIds: true, mangle: false } as unknown as MarkedOptions`, then `{ ...this.defaults, ...opt }`).
interface Options { gfm?: boolean; breaks?: boolean; silent?: boolean }
class Inst {
  defaults: Options = { gfm: true, breaks: false };
  parse(src: string, options?: Options): string {
    const origOpt = { ...options };
    const opt = { ...this.defaults, ...origOpt };
    return src + ":" + String(opt.gfm) + "," + String(opt.breaks) + "," + String(opt.silent);
  }
  setOptions(opt: Options): this {
    this.defaults = { ...this.defaults, ...opt };
    return this;
  }
}
const legacy = { headerIds: true, mangle: false } as unknown as Options;
const i = new Inst();
console.log(i.parse("a", legacy));
console.log(i.parse("b", { breaks: true }));
console.log(i.setOptions({ silent: true }).parse("c"));
console.log(i.setOptions(legacy).parse("d", JSON.parse('{"gfm":false,"extra":1}') as Options));
