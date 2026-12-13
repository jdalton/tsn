// When the left side's type is unknown, recognize "any instance of WeakRef": compare by the generic class's family record (family_of in codegen/erase.rs).
// This was weakref_r01 in cases-reject (expected to report "instanceof on a built-in class is not supported yet"); after w-gen supported it, it was moved here.
const o = { a: 1 };
const r: unknown = new WeakRef(o);
console.log(r instanceof WeakRef);
const s: unknown = new Map()
console.log(s instanceof WeakRef, (o as unknown) instanceof WeakRef)
