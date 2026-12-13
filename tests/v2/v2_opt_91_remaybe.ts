export {};
// IPred::StrMaybe for charCodeAt and RegExp exec / test (src/predict_natives.rs str_direct_maybe, re_direct_maybe): a receiver
// the solve does not know calls the native behind a run-time test (a string and a number index; a RegExp of RegExp.prototype
// with no own key but lastIndex), anything else through the cache as before.
const vals: any[] = JSON.parse('["héllo", "", "x"]');
vals.push(new String("wrap"), { charCodeAt: (i: number) => 1000 + i }, 12345);
function code(o: any, i: any): any {
  return o.charCodeAt(i);
}
for (const v of vals) {
  const out: any[] = [];
  for (const i of [0, 1, 4, -1, 1.5, "2", undefined, NaN, 99]) {
    try { out.push(code(v, i)); } catch (e) { out.push((e as Error).constructor.name); }
  }
  console.log(typeof v, JSON.stringify(out));
}
// a rope / a substring receiver
let r: any = "ab";
for (let i = 0; i < 5; i++) r = r + String.fromCharCode(99 + i);
console.log(code(r, 3), code(r.slice(1, 4), 1), code(r, r.length));

class MyRe extends RegExp {
  exec(s: string): RegExpExecArray | null {
    console.log("MyRe.exec", s);
    return super.exec(s);
  }
}
const res: any[] = [/a(b)?/, /o/g, /x/y, new RegExp("l+", "g"), new MyRe("b"), { exec: (s: string) => ["fake " + s], test: (s: string) => s.length > 3 }];
const own: any = /e/g;
own.extra = 1;
res.push(own);
const withExec: any = /q/;
withExec.exec = () => ["own exec"];
res.push(withExec);
function ex(o: any, s: any): any {
  return o.exec(s);
}
function te(o: any, s: any): any {
  return o.test(s);
}
for (const re of res) {
  const a: any[] = [];
  for (const s of ["abc", "hello world", "lol", 42, "yyxx", "eee"]) {
    a.push(JSON.stringify(ex(re, s)), te(re, s), re.lastIndex);
  }
  console.log(String(re), JSON.stringify(a));
}
try { ex(null, "a"); } catch (e) { console.log("null:", (e as Error).constructor.name); }
try { te("str", "a"); } catch (e) { console.log("str:", (e as Error).constructor.name); }
const g: any = /(\d+)/g;
let m: any, n = 0;
while ((m = ex(g, "a1 b22 c333")) !== null) n += m[1].length + m.index;
console.log(n, g.lastIndex);
// String.prototype.match / search on a maybe-string receiver (the native behind the string test)
function mt(o: any, r: any): any { return o.match(r); }
function se(o: any, r: any): any { return o.search(r); }
for (const o of ["a1b22", "xyz", { match: (r: any) => "own:" + r, search: () => -7 }, "c333d"]) {
  console.log(JSON.stringify(mt(o, /\d+/)), JSON.stringify(mt(o, /\d/g)), se(o, /\d/), JSON.stringify(mt(o, "b")));
}
