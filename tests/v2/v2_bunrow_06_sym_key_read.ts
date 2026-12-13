// reads keyed by a module-level symbol (`node[NODE_TYPE] === SCALAR`, yaml's identity tests): entry 0 of the site's cache
// inline (rt/tsn2_elem.h tsn2p_get_elem_si) — own data properties of several shapes, a symbol on the prototype, a
// getter, a key that changes at the site, non-objects, a property deleted and redefined, and a frozen object.
const NODE_TYPE = Symbol.for("t.node.type");
const OTHER = Symbol("other");
const SCALAR = Symbol.for("t.scalar"), PAIR = Symbol.for("t.pair");
class Base { constructor(t: symbol) { (this as any)[NODE_TYPE] = t; } }
class Scalar extends Base { value: unknown; constructor(v: unknown) { super(SCALAR); this.value = v; } }
class Pair extends Base { key: unknown; constructor(k: unknown) { super(PAIR); this.key = k; } }
const isScalar = (n: any) => !!n && typeof n === "object" && n[NODE_TYPE] === SCALAR;
const kindOf = (n: any) => (n && typeof n === "object" ? String(n[NODE_TYPE]) : "-");
function readBy(n: any, k: symbol): string { return String(n[k]); }
const proto = { [NODE_TYPE]: SCALAR };
const viaProto = Object.create(proto);
const getter = { get [NODE_TYPE]() { return PAIR; } };
const frozen = Object.freeze(new Scalar(7));
const redefined: any = new Scalar(1);
const items: any[] = [];
for (let i = 0; i < 40; i++) items.push(i % 3 === 0 ? new Pair(new Scalar(i)) : new Scalar(i % 5));
let hits = 0;
for (let r = 0; r < 3; r++) for (const a of items) for (const b of items) if (isScalar(a) && isScalar(b) && a.value === b.value) hits++;
console.log("hits", hits);
const odd: any[] = [new Scalar(1), viaProto, getter, frozen, { [NODE_TYPE]: 5 }, null, 3, "s", [1], new Pair(0)];
for (let r = 0; r < 2; r++) console.log(odd.map(kindOf).join(","), odd.map(isScalar).join(","));
console.log(readBy(new Scalar(1), NODE_TYPE), readBy({ [OTHER]: "o" }, OTHER), readBy(new Scalar(1), OTHER), readBy(new Scalar(2), NODE_TYPE));
console.log(isScalar(redefined));
delete redefined[NODE_TYPE];
console.log(isScalar(redefined), kindOf(redefined));
redefined[NODE_TYPE] = SCALAR;
console.log(isScalar(redefined));
Object.defineProperty(redefined, NODE_TYPE, { get() { return PAIR; } });
console.log(isScalar(redefined), kindOf(redefined));
(proto as any)[NODE_TYPE] = PAIR;
console.log(isScalar(viaProto), kindOf(viaProto));
