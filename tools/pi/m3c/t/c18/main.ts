// Object.defineProperty(instance, 'k', { value, enumerable: false }) through a generic helper (the shape of openai's addRequestID):
// the new property is invisible to key enumeration (JSON, spread) and readable by name / found by `in`.
class Box {
  x = 1;
  y = "two";
}

function tag<T>(value: T, id: string): T {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }
  return Object.defineProperty(value, "_id", { value: id, enumerable: false }) as T;
}

const b = tag(new Box(), "r1");
const any: any = b;
console.log(JSON.stringify(b), JSON.stringify({ ...b }));
console.log(any._id, "_id" in any, "x" in any, "_id" in b);
