// Element reads keyed by a module variable (src/emit_c.rs: a site cache for symbol keys, tsn2p_get_elem_s): a
// registered and a local symbol, the key variable changing between symbols, strings and numbers, receivers of several
// classes, an inherited and an absent key, a prototype change, and a getter
const NODE_TYPE = Symbol.for("test.node.type");
const LOCAL = Symbol("local");
let key: any = NODE_TYPE;
const IDX = 1;
let NAME = "name";

class Base { [NODE_TYPE] = "base"; }
class Derived extends Base { extra = 1; }
const proto: any = { [LOCAL]: "inherited" };

function typeOf(n: any): any { return n[NODE_TYPE]; }
function byKey(n: any): any { return n[key]; }
function local(n: any): any { return n[LOCAL]; }
function idx(a: any): any { return a[IDX]; }
function named(o: any): any { return o[NAME]; }

const out: string[] = [];
const nodes: any[] = [new Base(), new Derived(), { [NODE_TYPE]: "lit" }, { a: 1 }, Object.create(proto), [1, 2, 3]];
for (let r = 0; r < 3; r++) for (const n of nodes) out.push(String(typeOf(n)) + "/" + String(local(n)));
key = LOCAL;
for (const n of nodes) out.push("k:" + String(byKey(n)));
key = NODE_TYPE;
for (const n of nodes) out.push("k:" + String(byKey(n)));
key = "a";
for (const n of nodes) out.push("k:" + String(byKey(n)));
key = 0;
for (const n of nodes) out.push("k:" + String(byKey(n)));
proto[LOCAL] = "changed";
out.push(String(local(nodes[4])));
Object.setPrototypeOf(nodes[3], proto);
out.push(String(local(nodes[3])));
let calls = 0;
const g = { get [NODE_TYPE]() { calls++; return "getter"; } };
out.push(typeOf(g), typeOf(g), String(calls));
out.push(String(idx([5, 6, 7])), String(idx("xyz")), String(named({ name: "n" })));
NAME = "other";
out.push(String(named({ name: "n", other: "o" })));
try { typeOf(null); } catch (e) { out.push((e as Error).constructor.name); }
out.push(String(typeOf("str")), String(typeOf(5)));
console.log(out.join(" "));
