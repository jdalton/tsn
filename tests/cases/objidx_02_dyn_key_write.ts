function enumsOf<U extends string | number>(values: readonly U[]): any {
  const schema: any = {}
  for (const key of values) schema[key] = key
  return schema
}
console.log(JSON.stringify(enumsOf(['a', 'b'])), JSON.stringify(enumsOf([1, 2, 'x'])))
function put(obj: { [key: string]: any }, k: string | number, v: unknown) {
  obj[k] = v
  return obj
}
const o: { [key: string]: any } = {}
put(o, 'x', 1); put(o, 3, 'three'); put(o, 1.5, true)
console.log(JSON.stringify(o), Object.keys(o).join(','))
