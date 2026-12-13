type Schema = Record<string, number>
function keysOf(): string[]
function keysOf<S extends Schema>(schema: S): (keyof S)[]
function keysOf<S extends Schema>(schema?: S): any {
  return schema ? Object.keys(schema) : []
}
console.log(JSON.stringify(keysOf({ a: 1, b: 2 })), JSON.stringify(keysOf()))
function arr<T>(e: T): T[]
function arr(): unknown[]
function arr<T>(e?: T): any { return e === undefined ? [] : [e, e] }
console.log(JSON.stringify(arr(3)), JSON.stringify(arr("x")), JSON.stringify(arr()))
