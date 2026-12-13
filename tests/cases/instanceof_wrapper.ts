// instanceof String / Number / Boolean: the program can't produce wrapper objects, so primitives are always false (yaml's createNode)
function unwrap(value: unknown): unknown {
  if (value instanceof String || value instanceof Number || value instanceof Boolean || value instanceof BigInt) return 'wrapped'
  return value
}
console.log(unwrap('a'), unwrap(1), unwrap(true), unwrap(null), JSON.stringify(unwrap([1])))
