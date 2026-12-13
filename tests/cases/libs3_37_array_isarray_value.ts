// Array.isArray read as a value (fuse.js's typeGuards: `!Array.isArray ? ... : Array.isArray(value)`), assigned to a function variable, handed to map
function getTag(v: unknown) { return Object.prototype.toString.call(v) }
export function isArray(value: unknown): value is any[] {
  return !Array.isArray ? getTag(value) === '[object Array]' : Array.isArray(value)
}
const f: (x: unknown) => boolean = Array.isArray
console.log(isArray([1]), isArray("a"), f([]), f(3), [[1], 2, []].map(Array.isArray).join(","))
