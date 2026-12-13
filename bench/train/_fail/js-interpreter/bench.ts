// FAILS on v2: run: "v2: vm.runInNewContext (run-time JavaScript compilation) not supported yet" — js-interpreter runs every RegExp of the sandboxed program through `vm.runInNewContext(code, sandbox, { timeout })` (REGEXP_MODE 2, lib/js-interpreter.js vmCall) and reports "RegExp Timeout" when that throws. Run-time code generation: unsupported by design. (Its earlier TypeError in `new Interpreter` is gone.)
// js-interpreter: a sandboxed JavaScript interpreter (ES5, on its own acorn) running generated programs step by step:
// loops, closures, recursion, objects, arrays and string methods, with native functions exposed to the sandbox.
import InterpreterNs from "js-interpreter/lib/js-interpreter.js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const Interpreter: any = (InterpreterNs as any).default ?? (InterpreterNs as any).Interpreter ?? InterpreterNs;
const progs = [
  (n: number) => "function fib(n) { return n < 2 ? n : fib(n - 1) + fib(n - 2); } var r = fib(" + (12 + n % 6) + "); report('fib', r); r;",
  (n: number) => "var a = []; for (var i = 0; i < " + (300 + n * 7) + "; i++) a.push((i * 7919) % 1009); a.sort(function (x, y) { return x - y; }); var s = 0; for (var j = 0; j < a.length; j += 3) s += a[j]; report('sort', s); s;",
  (n: number) => "var o = {}; var ks = ['" + words.slice(0, 8).join("','") + "']; for (var i = 0; i < " + (400 + n * 5) + "; i++) { var k = ks[i % ks.length] + (i % 13); o[k] = (o[k] || 0) + i; } var t = 0; for (var k2 in o) t += o[k2] % 97; report('obj', t); t;",
  (n: number) => "function mk(k) { var c = 0; return function (d) { c += d * k; return c; }; } var fs = []; for (var i = 1; i < 12; i++) fs.push(mk(i)); var z = 0; for (var r = 0; r < " + (60 + n) + "; r++) for (var j = 0; j < fs.length; j++) z = (z + fs[j](r)) % 1000003; report('closure', z); z;",
  (n: number) => "var s = ''; for (var i = 0; i < " + (120 + n) + "; i++) s += String.fromCharCode(97 + (i * 5) % 26); var u = s.toUpperCase().split('').reverse().join(''); var c = 0; for (var i = 0; i < u.length; i++) if (u.charAt(i) > 'M') c += u.charCodeAt(i); report('str', c + u.indexOf('ZE') + s.replace(/a/g, '-').length); c;",
  (n: number) => "function P(x, y) { this.x = x; this.y = y; } P.prototype.add = function (o) { return new P(this.x + o.x, this.y + o.y); }; P.prototype.len2 = function () { return this.x * this.x + this.y * this.y; }; var p = new P(1, 2); var m = 0; try { for (var i = 0; i < " + (200 + n * 3) + "; i++) { p = p.add(new P(i % 5 - 2, i % 3 - 1)); if (p.len2() > m) m = p.len2(); if (i == 150) throw new Error('stop' + i); } } catch (e) { m += e.message.length; } report('proto', m); JSON.stringify({ m: m, p: p });",
];
let h = 205, steps = 0, reports = 0, acc = 0;
for (let i = 0; i < 6; i++) {
  const src = progs[i % progs.length](i);
  const interp = new Interpreter(src, (it: any, glob: any) => { it.setProperty(glob, "report", it.createNativeFunction((name: string, v: number) => { reports++; acc = (acc + String(name).length + (Number(v) | 0)) | 0; })); it.setProperty(glob, "limit", 1000); });
  if (i % 2 == 0) interp.run(); else { let n = 0; while (interp.step()) n++; steps += n; }
  h = hash(h, i + ":" + String(interp.value) + ":" + reports);
}
console.log("steps", steps, "reports", reports, "acc", acc, "hash", h);
