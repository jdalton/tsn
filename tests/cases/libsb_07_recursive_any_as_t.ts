// es-toolkit cloneDeepWithImpl: a recursive generic function returning `valueToClone as T` (valueToClone: any); the recursive calls
// claim to return T while they return a clone of one element
function cloneImpl<T>(valueToClone: any, objectToClone: T, stack = new Map<any, any>()): T {
  if (valueToClone === null || typeof valueToClone !== 'object') {
    return valueToClone as T;
  }
  if (stack.has(valueToClone)) return stack.get(valueToClone) as T;
  if (Array.isArray(valueToClone)) {
    const result: any = new Array(valueToClone.length);
    stack.set(valueToClone, result);
    for (let i = 0; i < valueToClone.length; i++) {
      result[i] = cloneImpl(valueToClone[i], objectToClone, stack);
    }
    return result as T;
  }
  const result: any = {};
  stack.set(valueToClone, result);
  for (const k of Object.keys(valueToClone)) {
    result[k] = cloneImpl(valueToClone[k], objectToClone, stack);
  }
  return result as T;
}
function cloneDeep<T>(obj: T): T {
  return cloneImpl(obj, obj, new Map());
}
const src = { a: [1, 2], b: { c: 3 }, s: "x" };
const c = cloneDeep(src);
console.log(JSON.stringify(c), c === src, c.a === src.a, c.b.c + 1, c.a.length);
console.log(JSON.stringify(cloneDeep([{ k: [true] }])), cloneDeep(5), cloneDeep("q"));
