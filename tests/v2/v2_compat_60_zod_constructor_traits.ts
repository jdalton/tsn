// whose prototype is assigned, a non-enumerable `_zod` internals object installed with Object.defineProperty, trait initializers
// composed per instance, members installed once per prototype (WeakSet of prototypes), Symbol.hasInstance over traits, and lazy
// accessors that redefine themselves into data properties on first read (util.defineLazy).
type Def = { type: string; shape?: Record<string, unknown> };
interface Inst {
  _zod: { def: Def; traits: Set<string>; constr: Function };
  [k: string]: unknown;
}

function defineLazy<T>(object: object, key: string, getter: () => T): void {
  let value: T | undefined;
  let done = false;
  Object.defineProperty(object, key, {
    get() {
      if (!done) {
        value = getter();
        done = true;
        console.log(`lazy ${key} computed`);
      }
      return value;
    },
    set(v: T) {
      Object.defineProperty(object, key, { value: v, writable: true, enumerable: true, configurable: true });
    },
    configurable: true,
  });
}

function $constructor(name: string, initializer: (inst: Inst, def: Def) => void, parent?: Function): any {
  const installed = new WeakSet<object>();
  function init(inst: Inst, def: Def) {
    if (!inst._zod) Object.defineProperty(inst, "_zod", { value: { def, traits: new Set<string>(), constr: _ }, enumerable: false });
    if (inst._zod.traits.has(name)) return;
    inst._zod.traits.add(name);
    if (parent) (parent as any).init(inst, def);
    initializer(inst, def);
    const proto = Object.getPrototypeOf(inst);
    if (!installed.has(proto)) {
      installed.add(proto);
      proto[`is${name}`] = function (this: Inst) {
        return this._zod.traits.has(name);
      };
    }
  }
  function _(this: any, def: Def) {
    init(this, def);
    return this;
  }
  (_ as any).init = init;
  Object.defineProperty(_, "name", { value: name });
  Object.defineProperty(_, Symbol.hasInstance, { value: (inst: any) => !!inst?._zod?.traits?.has(name) });
  return _;
}

const ZodType = $constructor("ZodType", (inst, def) => {
  inst.type = def.type;
});
const ZodObject = $constructor(
  "ZodObject",
  (inst, def) => {
    defineLazy(inst, "keys", () => Object.keys(def.shape ?? {}));
  },
  ZodType,
);

const o = new ZodObject({ type: "object", shape: { a: 1, b: 2 } });
console.log(Object.keys(o).join(","), JSON.stringify(o));
console.log(o.type, o.keys.join("+"), o.keys.length);
console.log(o instanceof ZodObject, o instanceof ZodType, ({}) instanceof ZodType, ZodObject.name);
console.log(typeof o.isZodObject, o.isZodType === undefined ? "no ZodType member on this proto" : o.isZodType());
o.keys = ["z"];
console.log(o.keys.join(","), Object.keys(o).join(","));
console.log(Object.getOwnPropertyNames(o).join(","), o._zod.traits.size);
