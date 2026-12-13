export {};
// new Number / String / Boolean and Object(primitive): typeof, valueOf / toString, equality, inspect, JSON,
// Object.prototype.toString, String's index properties and length, subclassing
const log = (...a: unknown[]) => console.log(...a);
const n = new Number(42);
const s = new String("héllo");
const b = new Boolean(false);
log(typeof n, typeof s, typeof b, n instanceof Number, s instanceof String, b instanceof Boolean);
log(n.valueOf(), s.valueOf(), b.valueOf(), n.toString(), s.toString(), b.toString(), n.toFixed(2));
log(n, s, b, [n, s, b], { n });
log(+n + 1, s + "!", `${s}`, b ? "truthy" : "falsy", (n as any) == 42, (n as any) === 42, s.length, s[1], s.toUpperCase());
log(JSON.stringify({ n, s, b, a: [new Number(1), new String("x")] }));
log(Object.prototype.toString.call(n), Object.prototype.toString.call(s), Object.prototype.toString.call(b));
log(Object.keys(s), Object.getOwnPropertyNames(s), Object.getOwnPropertyDescriptor(s, "0"), Object.getOwnPropertyDescriptor(s, "length"));
log(new Number(), new String(), new Boolean(), new Number("0x10"), new String(12), new Boolean("x"));
const o1 = Object(5), o2 = Object("ab"), o3 = Object(true), o4 = Object(Symbol("q")), o5 = Object(7n);
log(o1, o2, o3, o4, o5, typeof o4, typeof o5);
log(o4.toString(), o4.description, o5 + 1n, Object.prototype.toString.call(o4), Object.prototype.toString.call(o5));
(s as any).extra = 1;
log(s, Object.keys(s));
class MyNum extends Number {
  double() { return (this.valueOf() as number) * 2; }
}
const m = new MyNum(21);
log(m, m.double(), m instanceof MyNum, m instanceof Number);
try { new String(Symbol("x") as any); } catch (e) { log((e as Error).message); }
try { Number.prototype.valueOf.call({}); } catch (e) { log((e as Error).message); }
try { (s as any)[0] = "x"; log(s[0]); } catch (e) { log((e as Error).message); }
log([new Number(3), new Number(1), new Number(2)].sort((x: any, y: any) => x - y).map(Number));
log(new Number(-0), new Number(NaN), new String("it's"));
