// Number.prototype.toString / toFixed on receivers that may be numbers: the native behind the number test
function ts(x: any, r?: any): any { return r === undefined ? x.toString() : x.toString(r); }
function tf(x: any, d: any): any { return x.toFixed(d); }
const o: any[] = [];
for (const x of [0, -0, 255, -255.5, 1e21, 1 / 3, NaN, Infinity, "str", [1, 2], { toString: () => "obj" }, true, 12345678901234567890]) {
  o.push(ts(x), ts(x, 16), ts(x, 2));
}
for (const x of [1.005, 0, -1.5, 1e21, 123.456, "7", NaN]) {
  try { o.push(tf(x, 2), tf(x, 0)); } catch (e) { o.push((e as Error).constructor.name); }
}
try { ts(5, 1); } catch (e) { o.push((e as Error).constructor.name); }
try { ts(null); } catch (e) { o.push((e as Error).constructor.name); }
let s = 0;
for (let i = 0; i < 2000; i++) s += ts(i * 7, 36).length + tf(i / 3, 3).length;
o.push(s);
console.log(JSON.stringify(o));
