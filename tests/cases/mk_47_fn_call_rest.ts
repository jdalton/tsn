// f.call(thisArg, a) where f's type is (...args: unknown[]) => unknown: a is packed into the rest array (marked's hooks wrapper)
type UnknownFunction = (...args: unknown[]) => unknown;
class H { tag = "h"; }
function pre(...args: unknown[]): unknown { return args.length + ":" + String(args[0]); }
const f = pre as UnknownFunction;
const h = new H();
console.log(f.call(h, "x"), f.call(h, 1, 2), f.call(h), h.tag);
