export {};
// `new.target` in an unnamed class expression bound to a captured variable
const make = ((exports: any) => {
  exports.make = () => new Derived("made");
  var Base = class extends Error {
    constructor(message: string) {
      super(message);
      Object.setPrototypeOf(this, new.target.prototype);
    }
  };
  var Derived = class extends Base {};
  exports.Base = Base;
  exports.Derived = Derived;
  return exports;
})({});
const e = make.make();
console.log(e instanceof make.Derived, e instanceof make.Base, e.message, e.constructor.name, make.Base.name);
const Top = class {
  t: string;
  constructor() { this.t = new.target === Top ? "top" : new.target.name; }
};
const Sub = class extends Top {};
console.log(new Top().t, new Sub().t);
const F: any = function () { return new.target === undefined ? "call" : { nt: new.target === F }; };
console.log(F(), new F());
