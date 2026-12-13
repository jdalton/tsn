export {};
// zod's isPlainObject (node_modules/zod/v4/core/util.js): reached by z.object(...).extend(shape)
const o: any = { a: 1 };
const ctor = o.constructor;
console.log(ctor === Object, typeof ctor);
const prot = ctor.prototype;
console.log(typeof prot, prot === Object.prototype);
console.log(Object.prototype.hasOwnProperty.call(prot, "isPrototypeOf"));
console.log(Object.prototype.hasOwnProperty.call(prot, "hasOwnProperty"), Object.prototype.hasOwnProperty.call(prot, "toString"));
