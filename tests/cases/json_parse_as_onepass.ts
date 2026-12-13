// JSON.parse(s) as T: first try a decode pass (fill T's representation directly from the text, see src/codegen/jparseas.rs); if that fails, fall back to the original two steps.
// as T is not checked: the result must match Node, and also match the original two steps (output is the same when TSN_NO_PARSE_AS=1 turns off the fast path).
interface Addr { city: string; zip?: string }
interface User { id: number; name: string; admin: boolean; tags: string[]; addr: Addr; score?: number; nick: string | null }
type Shape = { kind: "circle"; r: number } | { kind: "rect"; w: number; h: number };
interface Doc { title: string; shapes: Shape[]; pair: [number, string]; dict: Record<string, number>; any: unknown }
interface Tree { v: number; kids: Tree[] }
interface WithFn { n: number; f?: () => void }
interface Cfg { name: string; port: number }

function show(label: string, f: () => string): void {
  try {
    console.log(label, f());
  } catch (e) {
    console.log(label, "抛出", e instanceof SyntaxError ? "SyntaxError" : String(e));
  }
}

const u = JSON.parse('{"id":1,"name":"ann","admin":true,"tags":["a","b"],"addr":{"city":"x","zip":"1"},"score":2.5,"nick":null}') as User;
console.log(u.id, u.name, u.admin, u.tags.join("|"), u.addr.city, u.addr.zip, u.score, u.nick);
// Missing optional fields, different key order, whitespace, escapes, duplicate keys (the last one wins), various number spellings
const u2 = JSON.parse(' { "nick" : "n\\u00e9\\n" , "addr" : { "city" : "y" } ,\n"tags" : [ ] , "admin" : false , "name" : "b\\"ob" , "id" : -1.5e2, "id": 7 } ') as User;
console.log(u2.id, JSON.stringify(u2.name), u2.admin, u2.tags.length, u2.addr.city, u2.addr.zip, u2.score, JSON.stringify(u2.nick));
// Extra keys (this type doesn't output or enumerate keys: no difference is visible)
const u3 = JSON.parse('{"id":3,"extra":{"deep":[1,2,{"x":null}]},"name":"c","admin":true,"tags":["t"],"addr":{"city":"z","more":1},"nick":"k"}') as User;
console.log(u3.id, u3.name, u3.tags[0], u3.addr.city, u3.nick);
// Arrays
const us = JSON.parse('[{"id":1,"name":"a","admin":true,"tags":[],"addr":{"city":"x"},"nick":null},{"id":2,"name":"b","admin":false,"tags":["q"],"addr":{"city":"y"},"nick":"n"}]') as User[];
console.log(us.length, us.map((x) => x.id + x.name + x.addr.city + String(x.nick)).join(","));
console.log((JSON.parse("[]") as User[]).length, (JSON.parse("[[1,2],[3]]") as number[][]).map((r) => r.join("+")).join(";"));
// Discriminated unions, tuples, dictionaries, unknown
const d = JSON.parse('{"title":"t","shapes":[{"kind":"circle","r":2},{"w":3,"kind":"rect","h":4}],"pair":[1,"one"],"dict":{"a":1,"b":2},"any":{"k":[true,null]}}') as Doc;
let area = 0;
for (const s of d.shapes) area += s.kind === "circle" ? 3 * s.r * s.r : s.w * s.h;
console.log(d.title, area, d.pair[0], d.pair[1], Object.keys(d.dict).join(","), d.dict["b"], JSON.stringify(d.any));
// Recursive types, types with function fields: reflection can't describe them / they have cycles, so still use the two steps
const t = JSON.parse('{"v":1,"kids":[{"v":2,"kids":[]},{"v":3,"kids":[{"v":4,"kids":[]}]}]}') as Tree;
const sum = (x: Tree): number => x.v + x.kids.reduce((a, k) => a + sum(k), 0);
console.log(sum(t));
const wf = JSON.parse('{"n":5}') as WithFn;
console.log(wf.n, wf.f === undefined);
// Read then written back (this type is output by JSON.stringify: extra keys and key order must be preserved)
const c = JSON.parse('{"port":80,"comment":"keep me","name":"srv"}') as Cfg;
c.port = 8080;
console.log(JSON.stringify(c));
const c2 = JSON.parse('{"name":"s2","port":1}') as Cfg;
console.log(JSON.stringify(c2), c2.name, c2.port);
// Invalid text: SyntaxError
show("坏1", () => String((JSON.parse('{"name":"x","port":1,}') as Cfg).port));
show("坏2", () => String((JSON.parse('{"name":"x","port":1} x') as Cfg).port));
show("坏3", () => String((JSON.parse("") as Cfg).port));
show("坏4", () => String((JSON.parse('[{"id":1') as User[]).length));
// Inside a function, and the text is computed
function load(port: number): Cfg {
  return JSON.parse(`{"name":"p${port}","port":${port}}`) as Cfg;
}
console.log(load(1).name, load(22).port);
