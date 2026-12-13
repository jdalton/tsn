// 期望运行时报错：TsnUnsupportedError
// 编译环境：TSN_STRICT_UNSUPPORTED=0
// 退出码：1
// A generic function instantiated with T = void (the openai SDK's addRequestID<T> for a void response): its parameter takes no C
// variable; narrowed by `typeof value === "object"` to T & object it is read as a dynamic value. It was the bare constant 0 labelled
// as a dynamic value (tsn_dyn_is_array(0), tsn_dyn_as_num(0): invalid C). The object instance stops at Object.defineProperty.
function addId<T>(value: T, id: string): T {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }
  return Object.defineProperty(value, "_id", { value: id, enumerable: false }) as T;
}
function isObjArr<T>(v: T): boolean {
  return typeof v !== "object" || Array.isArray(v);
}
function pick<T>(v: T): unknown {
  return !v || typeof v !== "object" ? 0 : v;
}
function done(): void {}
console.log(addId(done(), "x") === undefined, isObjArr(done()), pick(done()));
const o = addId({ a: 1 }, "y");
console.log(o.a);
