function size<T extends string | number | Date | any[] | Map<any, any> | Set<any>>(value: T, min: number, max: number = min): string {
  if (typeof value === 'number' || value instanceof Date) {
    const v = value as number
    return (min <= v && v <= max) + ` num ${value}`
  } else if (value instanceof Map || value instanceof Set) {
    const { size } = value
    return (min <= size && size <= max) + ` size ${size}`
  } else {
    const { length } = value as string | any[]
    return (min <= length && length <= max) + ` len ${length}`
  }
}
console.log(size('abc', 2, 4), size(3, 1, 2), size([1, 2], 1))
console.log(size(new Map([['a', 1]]), 1), size(new Set([1, 2, 3]), 1, 3))
function fb(fallback: any): unknown { return typeof fallback === 'function' ? fallback() : fallback }
console.log(fb(5), fb('x'))
type R = { message?: string; refinement?: string }
function fail(r: R, d: string) { const { message = d } = r; return { type: 't', ...r, message } }
