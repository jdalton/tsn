// Fields keyed by symbol constants (yaml's node type markers).
const NODE_TYPE = Symbol.for("yaml.node.type");
const MAP = Symbol.for("yaml.map");
const SCALAR = Symbol.for("yaml.scalar");
abstract class NodeBase {
  declare readonly [NODE_TYPE]: symbol;
  constructor(type: symbol) { Object.defineProperty(this, NODE_TYPE, { value: type }); }
}
class Scalar extends NodeBase { value: number; constructor(v: number) { super(SCALAR); this.value = v; } }
class YMap extends NodeBase { items: Scalar[] = []; constructor() { super(MAP); } }
const isScalar = (n: any): n is Scalar => !!n && typeof n === "object" && n[NODE_TYPE] === SCALAR;
const isMap = (n: any): n is YMap => !!n && typeof n === "object" && n[NODE_TYPE] === MAP;
const m = new YMap();
m.items.push(new Scalar(3), new Scalar(4));
const things: unknown[] = [m, m.items[0], 5, "x", null];
console.log(things.map((t) => (isMap(t) ? "map" : isScalar(t) ? "scalar:" + t.value : "other")).join(","));
console.log(m[NODE_TYPE] === MAP, m.items[1][NODE_TYPE] === SCALAR, JSON.stringify(m.items[0]));
