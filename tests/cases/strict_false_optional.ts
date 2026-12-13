// tsn-config: strict-false
// Libraries written upstream with strict:false (fflate): optional fields and optional parameters do not carry undefined in their types, but at runtime they may still be absent.
interface Opts { level?: number; mem?: number; name?: string; dict?: Uint8Array }
function describe(o: Opts) {
  let s = 'level=' + (o.level == null ? 'def' : o.level);
  if (o.mem !== undefined) s += ' mem=' + o.mem;
  if (o.name) s += ' name=' + o.name;
  s += ' dict=' + (o.dict ? o.dict.length : 'none');
  return s;
}
console.log(describe({}));
console.log(describe({ level: 3 }));
console.log(describe({ mem: 0, name: 'x', dict: new Uint8Array(4) }));
function opt(a: number, b?: number) { return b === undefined ? a : a + b; }
console.log(opt(1), opt(1, 2));
let buf: Uint8Array = null;
const get = (n: number) => { if (!buf || buf.length < n) buf = new Uint8Array(n); return buf.length; };
console.log(get(3), get(2), get(5));
