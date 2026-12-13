// Properties attached to a top-level function declaration (marked.use = ..., marked.parse = marked): when used as a value it is the same callable object
class Inst { n = 0; parse(s: string): string { this.n++; return "<" + s + ">"; } }
const inst = new Inst();
export function marked(src: string): string {
  return inst.parse(src);
}
marked.use = function(k: number) {
  inst.n += k;
  return marked;
};
marked.parseInline = inst.parse.bind(inst);
marked.parse = marked;
marked.count = 0;
export const use = marked.use;
export const parse = marked;
console.log(marked("a"), marked.parse("b"), parse("c"), marked.parseInline("d"));
use(5).use(1);
console.log(inst.n, marked.count);
