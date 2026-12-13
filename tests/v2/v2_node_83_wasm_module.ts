// WebAssembly translated ahead of time (src/wasm.rs): control flow, calls, imports, tables, memory, globals, segments,
// traps and the JavaScript API. The modules are constants of this file in base64, hex and as a byte array.
// (module
//   (import "env" "log" (func $log (param i32 i64 f32 f64)))
//   (import "env" "pick" (func $pick (param i32) (result i32)))
//   (import "env" "pair" (func $pair (param i32) (result i32 i64)))
//   (import "env" "base" (global $base i32))
//   (type $bin (func (param i32 i32) (result i32)))
//   (table (export "tab") 6 8 funcref)
//   (memory (export "mem") 1 4)
//   (global $count (export "count") (mut i32) (i32.const 0))
//   (global (export "answer") i64 (i64.const -42))
//   (global (export "half") f64 (f64.const 0.5))
//   (global (export "based") i32 (global.get $base))
//   (data (i32.const 8) "hello, wasm\00")
//   (data $passive "passive bytes")
//   (elem (i32.const 1) $add $sub $mul)
//   (elem $later func $sub $log)
//   (elem declare func $fact)
//   (func $add (type $bin) local.get 0 local.get 1 i32.add)
//   (func $sub (type $bin) local.get 0 local.get 1 i32.sub)
//   (func $mul (type $bin) local.get 0 local.get 1 i32.mul)
//   (func (export "apply") (param i32 i32 i32) (result i32)
//     local.get 1 local.get 2 local.get 0 call_indirect (type $bin))
//   (func $fact (export "fact") (param i64) (result i64)
//     local.get 0 i64.eqz if (result i64) i64.const 1 else local.get 0 local.get 0 i64.const 1 i64.sub call $fact i64.mul end)
//   (func (export "sum") (param $n i32) (result i32) (local $s i32)
//     block $out
//       loop $l
//         local.get $n i32.eqz br_if $out
//         local.get $s local.get $n i32.add local.set $s
//         local.get $n i32.const 1 i32.sub local.set $n
//         br $l
//       end
//     end
//     local.get $s)
//   (func (export "sw") (param i32) (result i32)
//     block $d block $c block $b block $a
//       local.get 0 br_table $a $b $c $d
//     end i32.const 10 return
//     end i32.const 20 return
//     end i32.const 30 return
//     end i32.const 99)
//   (func (export "blockval") (param i32) (result i32)
//     i32.const 1000
//     block (result i32)
//       i32.const 1 i32.const 2 i32.const 3
//       local.get 0 br_if 0
//       drop drop drop i32.const 7
//     end
//     i32.add)
//   (func (export "loopparam") (param i32) (result i32)
//     i32.const 1 local.get 0
//     loop (param i32 i32) (result i32)
//       local.set 0
//       i32.const 2 i32.mul
//       local.get 0 i32.const 1 i32.sub local.tee 0
//       local.get 0 br_if 0
//       drop
//     end)
//   (func (export "multi") (param i32) (result i32 i64 f64)
//     local.get 0 local.get 0 i64.extend_i32_s i64.const 3 i64.mul local.get 0 f64.convert_i32_s f64.const 0.5 f64.mul)
//   (func (export "swap") (param i32 i32) (result i32 i32) local.get 1 local.get 0)
//   (func (export "usePair") (param i32) (result i64) (local i32 i64)
//     local.get 0 call $pair local.set 2 local.set 1 local.get 1 i64.extend_i32_s local.get 2 i64.add)
//   (func (export "callLog") (param i32)
//     local.get 0 i64.const -9007199254740993 f32.const 1.1 f64.const 1.1 call $log
//     global.get $count i32.const 1 i32.add global.set $count)
//   (func (export "callPick") (param i32) (result i32) local.get 0 call $pick i32.const 1 i32.add)
//   (func (export "select") (param f32 f32 i32) (result f32) local.get 0 local.get 1 local.get 2 select)
//   (func (export "boom") unreachable)
//   (func (export "dead") (param i32) (result i32)
//     block (result i32) local.get 0 return
//       block i32.const 8 br 1 end i32.const 4 end)
//   (func (export "load8") (param i32) (result i32) local.get 0 i32.load8_s)
//   (func (export "load16u") (param i32) (result i32) local.get 0 i32.load16_u offset=1)
//   (func (export "load") (param i32) (result i32) local.get 0 i32.load offset=4)
//   (func (export "load64") (param i32) (result i64) local.get 0 i64.load32_s)
//   (func (export "store") (param i32 i32) local.get 0 local.get 1 i32.store)
//   (func (export "store8") (param i32 i64) local.get 0 local.get 1 i64.store8)
//   (func (export "storef") (param i32 f64) local.get 0 local.get 1 f64.store local.get 0 f32.const 0.1 f32.store offset=8)
//   (func (export "size") (result i32) memory.size)
//   (func (export "grow") (param i32) (result i32) local.get 0 memory.grow)
//   (func (export "fill") (param i32 i32 i32) local.get 0 local.get 1 local.get 2 memory.fill)
//   (func (export "copy") (param i32 i32 i32) local.get 0 local.get 1 local.get 2 memory.copy)
//   (func (export "init") (param i32 i32 i32) local.get 0 local.get 1 local.get 2 memory.init $passive)
//   (func (export "dropData") data.drop $passive)
//   (func (export "tinit") (param i32 i32 i32) local.get 0 local.get 1 local.get 2 table.init $later)
//   (func (export "tcopy") (param i32 i32 i32) local.get 0 local.get 1 local.get 2 table.copy)
//   (func (export "tsize") (result i32) table.size 0)
//   (func (export "tgrow") (param i32) (result i32) ref.null func local.get 0 table.grow 0)
//   (func (export "tset") (param i32) local.get 0 ref.func $fact table.set 0)
//   (func (export "tnull") (param i32) (result i32) local.get 0 table.get 0 ref.is_null)
// )
const A = new WebAssembly.Module(Buffer.from("AGFzbQEAAAABXxFgAn9/AX9gBH9+fXwAYAF/AX9gAX8Cf35gA39/fwF/YAF+AX5gAX8Df358YAJ/fwJ/f2ABfwF+YAF/AGADfX1/AX1gAABgAn9/AGACf34AYAJ/fABgAAF/YAN/f38AAi0EA2VudgNsb2cAAQNlbnYEcGljawACA2VudgRwYWlyAAMDZW52BGJhc2UDfwADJSQAAAAEBQICAgIGBwgJAgoLAgICAggMDQ4PAhAQEAsQEA8CCQIEBQFwAQYIBQQBAQEEBhwEfwFBAAt+AEJWC3wARAAAAAAAAOA/C38AIwALB7wCJwN0YWIBAANtZW0CAAVjb3VudAMBBmFuc3dlcgMCBGhhbGYDAwViYXNlZAMEBWFwcGx5AAYEZmFjdAAHA3N1bQAIAnN3AAkIYmxvY2t2YWwACglsb29wcGFyYW0ACwVtdWx0aQAMBHN3YXAADQd1c2VQYWlyAA4HY2FsbExvZwAPCGNhbGxQaWNrABAGc2VsZWN0ABEEYm9vbQASBGRlYWQAEwVsb2FkOAAUB2xvYWQxNnUAFQRsb2FkABYGbG9hZDY0ABcFc3RvcmUAGAZzdG9yZTgAGQZzdG9yZWYAGgRzaXplABsEZ3JvdwAcBGZpbGwAHQRjb3B5AB4EaW5pdAAfCGRyb3BEYXRhACAFdGluaXQAIQV0Y29weQAiBXRzaXplACMFdGdyb3cAJAR0c2V0ACUFdG51bGwAJgkSAwBBAQsDAwQFAQACBAADAAEHDAECCvIDJAcAIAAgAWoLBwAgACABawsHACAAIAFsCwsAIAEgAiAAEQAACxUAIABQBH5CAQUgACAAQgF9EAd+CwshAQF/AkADQCAARQ0BIAEgAGohASAAQQFrIQAMAAsLIAELIgACQAJAAkACQCAADgMAAQIDC0EKDwtBFA8LQR4PC0HjAAsYAEHoBwJ/QQFBAkEDIAANABoaGkEHC2oLGgBBASAAAwAhAEECbCAAQQFrIgAgAA0AGgsLFwAgACAArEIDfiAAt0QAAAAAAADgP6ILBgAgASAACxQCAX8BfiAAEAIhAiEBIAGsIAJ8CyQAIABC/////////29DzcyMP0SamZmZmZnxPxAAIwFBAWokAQsJACAAEAFBAWoLCQAgACABIAIbCwMAAAsRAAJ/IAAPAkBBCAwBC0EECwsHACAALAAACwcAIAAvAQELBwAgACgCBAsHACAANAIACwkAIAAgATYCAAsJACAAIAE8AAALEwAgACABOQMAIABDzczMPTgCCAsEAD8ACwYAIABAAAsLACAAIAEgAvwLAAsMACAAIAEgAvwKAAALDAAgACABIAL8CAEACwUA/AkBCwwAIAAgASAC/AwBAAsMACAAIAEgAvwOAAALBQD8EAALCQDQcCAA/A8ACwgAIADSByYACwcAIAAlANELCyECAEEICwxoZWxsbywgd2FzbQABDXBhc3NpdmUgYnl0ZXM=", "base64"));
// (module
//   (import "m" "mem" (memory 1 5))
//   (import "m" "tab" (table 2 4 funcref))
//   (import "m" "g" (global $g (mut i32)))
//   (import "m" "f" (func $f (param i32)))
//   (import "m" "o" (global $o i32))
//   (elem (i32.const 0) $set)
//   (data (global.get $o) "AB")
//   (func $set (param i32) local.get 0 global.set $g)
//   (func $start i32.const 5 global.set $g i32.const 77 call $f i32.const 0 i32.const 123 i32.store)
//   (start $start)
//   (export "f" (func $f))
//   (export "set" (func $set))
// )
const B = new WebAssembly.Module(new Uint8Array([
  0, 97, 115, 109, 1, 0, 0, 0, 1, 8, 2, 96, 1, 127, 0, 96, 0, 0, 2, 42, 5, 1, 109, 3,
  0x6d, 0x65, 0x6d, 0x02, 0x01, 0x01, 0x05, 0x01, 0x6d, 0x03, 0x74, 0x61, 0x62, 0x01, 0x70, 0x01, 0x02, 0x04, 0x01, 0x6d, 0x01, 0x67, 0x03, 0x7f,
  1, 1, 109, 1, 102, 0, 0, 1, 109, 1, 111, 3, 127, 0, 3, 3, 2, 0, 1, 7, 11, 2, 1, 102,
  0x00, 0x00, 0x03, 0x73, 0x65, 0x74, 0x00, 0x01, 0x08, 0x01, 0x02, 0x09, 0x07, 0x01, 0x00, 0x41, 0x00, 0x0b, 0x01, 0x01, 0x0a, 0x1c, 0x02, 0x06,
  0, 32, 0, 36, 0, 11, 19, 0, 65, 5, 36, 0, 65, 205, 0, 16, 0, 65, 0, 65, 251, 0, 54, 2,
  0x00, 0x0b, 0x0b, 0x08, 0x01, 0x00, 0x23, 0x01, 0x0b, 0x02, 0x41, 0x42,
]));
function tryIt(what: string, f: () => any): void {
  try {
    console.log(what, f());
  } catch (e: any) {
    console.log(what, "throws", e.name + ":", e.message);
  }
}
console.log(WebAssembly.Module.imports(A), WebAssembly.Module.exports(A).length, WebAssembly.Module.exports(B));
let onPick = (n: number): any => n * 2;
const env: any = {
  log: (...a: any[]) => console.log("log", ...a),
  pick: (n: number) => onPick(n),
  pair: (n: number) => [n + 0.9, BigInt(n) * 10n],
  base: 1234,
};
const a = new WebAssembly.Instance(A, { env });
const x = a.exports as any;
console.log(Object.isFrozen(x), Object.getPrototypeOf(x), x.fact.name, x.fact.length, typeof x.fact, x.fact === x.fact, a.exports === x);
console.log(x.count.value, x.answer.value, x.half.value, x.based.value);
console.log(x.sum(100), x.sum(-0.5), x.sum("10"), x.fact(20n), [0, 1, 2, 3, 4, -1].map((n) => x.sw(n)), x.blockval(0), x.blockval(5), x.loopparam(10));
console.log(x.multi(7), x.swap(1, 2), x.usePair(5), x.select(1.1, 2.2, 0), x.dead(3));
console.log(x.callLog(9), x.callLog(), x.count.value);
console.log(x.callPick(20));
onPick = () => "41.9";
console.log(x.callPick(0));
onPick = () => { throw new RangeError("from the import"); };
tryIt("callPick", () => x.callPick(1));
onPick = () => 5n;
tryIt("callPick", () => x.callPick(1));
onPick = (n) => (n > 0 ? x.callPick(n - 1) : x.boom());
tryIt("nested", () => x.callPick(3));
onPick = (n) => { try { x.boom(); } catch (e: any) { return n + e.message.length; } };
console.log(x.callPick(3));
env.pair = null;
tryIt("fact(number)", () => x.fact(3));
tryIt("sum(bigint)", () => x.sum(3n));
tryIt("sum(symbol)", () => x.sum(Symbol("s")));

// tables
console.log([1, 2, 3].map((i) => x.apply(i, 7, 5)), x.tab.length, x.tab.get(0), x.tab.get(2).name, x.tab.get(2)(9, 4));
for (const i of [0, 4, 6, -1]) tryIt("apply " + i, () => x.apply(i, 1, 2));
x.tab.set(0, x.fact);
tryIt("apply wrong type", () => x.apply(0, 1, 2));
console.log(x.tab.get(0) === x.fact);
x.tinit(4, 0, 1);
console.log(x.apply(4, 10, 4), x.tab.get(4) === x.tab.get(2));
x.tcopy(0, 1, 3);
console.log(x.apply(0, 10, 4), x.tnull(5), x.tset(5), x.tnull(5), x.tab.get(5) === x.fact, x.tsize(), x.tgrow(1), x.tsize(), x.tab.length, x.tgrow(5), x.tab.grow(1), x.tab.length);
tryIt("tinit", () => x.tinit(0, 1, 2));
tryIt("tcopy", () => x.tcopy(7, 0, 2));
tryIt("get", () => x.tab.get(8));
tryIt("set", () => x.tab.set(8, null));
tryIt("set a js function", () => x.tab.set(0, () => 1));
tryIt("grow", () => x.tab.grow(1));
x.tab.set(1, null);
console.log(x.tab.get(1), x.tnull(1));

// memory
const buf = x.mem.buffer;
const u8 = new Uint8Array(buf);
console.log(buf instanceof ArrayBuffer, buf.byteLength, x.mem.buffer === buf, Buffer.from(buf, 8, 11).toString(), x.size());
u8[100] = 0xfe;
u8.set([1, 2, 3, 0x84], 104);
console.log(x.load8(100), x.load16u(99), x.load(100), x.load64(104), x.load(65528));
x.store(200, -2);
x.store8(204, 511n);
x.storef(208, Math.PI);
console.log(u8.slice(200, 206), new DataView(buf).getFloat64(208, true), new Float32Array(buf, 216, 1)[0]);
x.fill(300, 0x141, 4);
x.copy(302, 8, 5);
x.init(310, 0, 7);
console.log(JSON.stringify(Buffer.from(buf, 300, 20).toString("latin1")));
for (const n of [65532, 65533, -1, 0x7fffffff]) tryIt("load " + n, () => x.load(n));
tryIt("store", () => x.store(65533, 1));
tryIt("fill", () => x.fill(65535, 0, 2));
tryIt("copy", () => x.copy(0, 65535, 2));
tryIt("init", () => x.init(0, 10, 4));
x.dropData();
tryIt("init dropped", () => x.init(0, 0, 1));
console.log(x.init(0, 0, 0));
console.log(x.grow(1), x.size(), buf.byteLength, (buf as any).detached, u8.length, u8[8], u8.byteOffset, x.mem.buffer.byteLength, x.mem.buffer === buf);
tryIt("view of the old buffer", () => new Uint8Array(buf));
tryIt("slice of the old buffer", () => buf.slice(0));
console.log(Buffer.from(x.mem.buffer, 8, 11).toString(), x.load(65530), x.load(131060));
const b2 = x.mem.buffer;
console.log(x.mem.grow(2), x.grow(1), b2.byteLength, x.mem.buffer.byteLength);
tryIt("grow", () => x.mem.grow(1));
const b4 = x.mem.buffer;
console.log(x.mem.grow(0), b4.byteLength, x.mem.buffer === b4, x.mem.buffer.byteLength);

// traps and globals
tryIt("boom", () => x.boom());
try {
  x.boom();
} catch (e: any) {
  console.log(e instanceof WebAssembly.RuntimeError, e instanceof Error, Object.prototype.toString.call(e), e.stack.split("\n")[0]);
}
x.count.value = 41.7;
console.log(x.callLog(0), x.count.value, x.count.valueOf());
tryIt("set constant", () => { x.answer.value = 1n; });
tryIt("set bad", () => { x.count.value = 1n; });

// imports of every kind
const mem = new WebAssembly.Memory({ initial: 1, maximum: 3 });
const tab = new WebAssembly.Table({ initial: 2, maximum: 4, element: "anyfunc" });
const g = new WebAssembly.Global({ value: "i32", mutable: true }, 1);
const b = new WebAssembly.Instance(B, { m: { mem, tab, g, f: (n: number) => console.log("start", n, g.value), o: 500 } });
const y = b.exports as any;
console.log(g.value, new Int32Array(mem.buffer)[0], Buffer.from(mem.buffer, 500, 2).toString(), tab.get(0) === y.set, tab.get(1));
y.set(88);
console.log(g.value, (tab.get(0) as any)(99), g.value);
const c = new WebAssembly.Instance(B, { m: { mem, tab, g, f: y.set, o: new WebAssembly.Global({ value: "i32" }, 600) } });
console.log((c.exports as any).f === y.set, (c.exports as any).f.name, g.value, Buffer.from(mem.buffer, 600, 2).toString());
const good = { mem, tab, g, f: () => {}, o: 0 };
const bad = (o: any) => new WebAssembly.Instance(B, { m: { ...good, ...o } });
tryIt("no imports", () => new WebAssembly.Instance(B));
tryIt("no module", () => new WebAssembly.Instance(B, {}));
tryIt("not an object", () => new WebAssembly.Instance(B, 5 as any));
tryIt("f", () => bad({ f: 1 }));
tryIt("f type", () => bad({ f: x.fact }));
tryIt("mem", () => bad({ mem: {} }));
tryIt("mem small", () => bad({ mem: new WebAssembly.Memory({ initial: 0, maximum: 3 }) }));
tryIt("mem no max", () => bad({ mem: new WebAssembly.Memory({ initial: 1 }) }));
tryIt("mem max", () => bad({ mem: new WebAssembly.Memory({ initial: 1, maximum: 9 }) }));
tryIt("tab", () => bad({ tab: null }));
tryIt("tab small", () => bad({ tab: new WebAssembly.Table({ initial: 1, element: "anyfunc" }) }));
tryIt("tab no max", () => bad({ tab: new WebAssembly.Table({ initial: 2, element: "anyfunc" }) }));
tryIt("tab max", () => bad({ tab: new WebAssembly.Table({ initial: 2, maximum: 31, element: "anyfunc" }) }));
tryIt("g", () => bad({ g: 1 }));
tryIt("g const", () => bad({ g: new WebAssembly.Global({ value: "i32" }, 1) }));
tryIt("g type", () => bad({ g: new WebAssembly.Global({ value: "f32", mutable: true }, 1) }));
tryIt("o", () => bad({ o: "x" }));
tryIt("o bigint", () => bad({ o: 1n }));
tryIt("o out of bounds", () => bad({ o: 65535 }));

// the objects
console.log(A, a, x.mem, x.tab, x.count);
console.log(Object.prototype.toString.call(WebAssembly), Object.keys(WebAssembly).slice(0, 5), Object.prototype.propertyIsEnumerable.call(WebAssembly.Memory.prototype, "buffer"));
console.log(new WebAssembly.Global({ value: "i64" }).value, new WebAssembly.Global({ value: "f32" }, 1.1).value, new WebAssembly.Global({ value: "f64", mutable: true }).value);
tryIt("Memory", () => new (WebAssembly.Memory as any)());
tryIt("Memory", () => new (WebAssembly.Memory as any)({}));
tryIt("Memory", () => new WebAssembly.Memory({ initial: 2, maximum: 1 }));
tryIt("Table", () => new WebAssembly.Table({ initial: 1, element: "x" as any }));
tryIt("Global", () => new WebAssembly.Global({ value: "x" as any }));
for (const v of [-1, "x", 1e9]) tryIt("Memory " + v, () => new WebAssembly.Memory({ initial: v as any }));
for (const v of ["x", -1, 1e12, 70000]) tryIt("grow " + v, () => new WebAssembly.Memory({ initial: 1 }).grow(v as any));
tryIt("receiver", () => WebAssembly.Table.prototype.get.call({}, 0));
tryIt("Table init", () => new WebAssembly.Table({ initial: 1, element: "anyfunc" }, () => 1));
tryIt("Table grow", () => new WebAssembly.Table({ initial: 1, element: "anyfunc" }).grow(1, () => 1));
tryIt("Module", () => new (WebAssembly.Module as any)());
tryIt("Module", () => new (WebAssembly.Module as any)("text"));
tryIt("Module", () => new WebAssembly.Module(new Uint8Array(0)));
tryIt("Module", () => new WebAssembly.Module(new Uint8Array([1, 2, 3, 4, 5])));
tryIt("Instance", () => new (WebAssembly.Instance as any)({}));
tryIt("exports", () => Object.getPrototypeOf(a).exports);
console.log(WebAssembly.validate(Buffer.from("0061736d01000000", "hex")), WebAssembly.validate(new Uint8Array([1, 2])));
const empty = new WebAssembly.Instance(new WebAssembly.Module(Buffer.from("0061736d01000000", "hex")));
console.log(empty.exports);

async function main() {
  const r = await WebAssembly.instantiate(Buffer.from("0061736d01000000", "hex"));
  console.log(r.module instanceof WebAssembly.Module, r.instance.exports, r);
  const i = await WebAssembly.instantiate(A, { env: { ...env, pair: () => [1] } });
  console.log(i instanceof WebAssembly.Instance, (i.exports as any).sum(4));
  tryIt("usePair", () => (i.exports as any).usePair(1));
  const m = await WebAssembly.compile(Buffer.from("0061736d01000000", "hex"));
  console.log(m);
  for (const p of [
    () => WebAssembly.compile(new Uint8Array([1, 2, 3, 4])),
    () => WebAssembly.compile("x" as any),
    () => WebAssembly.instantiate(new Uint8Array([0, 1]) as any),
    () => WebAssembly.instantiate(A),
    () => WebAssembly.instantiate(A, { env: {} }),
  ]) await p().then(console.log, (e) => console.log(e.name + ":", e.message));
}
main();
