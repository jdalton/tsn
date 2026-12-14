function attempt(label, f) {
  try { f(); } catch (e) { console.log(label, e.name); }
}

class Base {
  constructor(type, options) {
    console.log("base", type, options.tag, new.target.name, arguments.length);
    this.type = type;
    if (options.target) console.log("new.target", options.target === new.target);
  }
}
function extra(obj) { console.log("extra", obj.type, obj.ready); }
const fast = Symbol();
class EventLike extends Base {
  ready = this.type + "!";
  constructor(type, options = {}) {
    var callBase = (...xs) => { super(...xs); extra(this); return this; };
    if (type === fast) {
      callBase(arguments[1], arguments[2]);
      return;
    }
    console.log("same", callBase(type, options) === this);
  }
}
class Sub extends EventLike {}
console.log(new EventLike("normal").type, new Sub(fast, "fast", { tag: 42 }) instanceof Sub);

// A throwing parent leaves this unbound. A second successful parent invocation
// still runs the constructor, then fails at BindThisValue before any fields.
class Replace {
  constructor(mode, read) {
    console.log("parent", mode);
    attempt("callback", () => console.log("saw", read().mode));
    if (mode === "fail") throw new Error("retry");
    return { mode };
  }
}
function derived(key, offset) {
  return class extends Replace {
    constructor() {
      const read = () => this;
      const make = () => mode => super(mode, read);
      const init = make();
      attempt("first", () => init("fail"));
      attempt("before", read);
      const result = init("ok");
      console.log("bound", read() === result, result instanceof Replace, this.value());
      attempt("again", () => init("duplicate"));
      console.log("after", this.mode);
    }
    #method() { return offset; }
    #n = this.#method() + 1;
    [key] = (console.log("field", this.mode), this.#n + 1);
    value = () => this[key];
  };
}
const Derived = derived("count", 40);
new Derived();

// No explicit this in the arrow. The binding and new.target outlive the constructor.
class Late extends Base {
  constructor(type, tag) {
    return () => super(arguments[0], { tag, target: new.target });
  }
}
class Later extends Late {}
const build = new Later("deferred", 7);
console.log("late", build() instanceof Later);
attempt("twice", build);

// Argument evaluation can replace the parent. In Node 24 a single trailing
// spread evaluates the operand before looking up the parent and iterates it after.
class First { constructor(x) { console.log("first", x); } }
class Second { constructor(x) { console.log("second", x); } }
function change(cls) {
  Object.setPrototypeOf(cls, Second);
  return 42;
}
class ChangeEarly extends First {
  constructor() { (() => super(...[change(ChangeEarly)]))(); }
}
class ChangeLate extends First {
  constructor() {
    const values = { *[Symbol.iterator]() { yield change(ChangeLate); } };
    (() => super(...values))();
  }
}
new ChangeEarly();
new ChangeLate();
