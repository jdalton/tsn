// tsn-node-flags: --experimental-transform-types
// Object.keys / Object.values of a string enum (all members known at compile time): @google/genai _transformers.ts
// `Object.values(types.Type).includes(t.toUpperCase() as types.Type)`
enum Type { TYPE_UNSPECIFIED = 'TYPE_UNSPECIFIED', STRING = 'STRING', NUMBER = 'NUMBER', OBJECT = 'OBJECT' }
function norm(t: string): string {
  return Object.values(Type).includes(t.toUpperCase() as Type) ? t.toUpperCase() : Type.TYPE_UNSPECIFIED;
}
console.log(norm('string'), norm('object'), norm('null'));
console.log(Object.keys(Type).join(','), Object.values(Type).length);
