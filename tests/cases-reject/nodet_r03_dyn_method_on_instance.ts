// 期望运行时报错：动态值里的类的实例上按名字调方法 .equals()
// tsn-types: node
// 退出码：70
// A method called by name on a class instance held in a dynamic value (Node's test-fs-read-stream-encoding: `chunk.equals(expected)`
// in an untyped write callback). The runtime lookup sees the instance's fields, not its methods, so it used to throw a TypeError
// "chunk.equals is not a function" that Node would never throw; it now stops as not supported. (It was also invalid C before:
// tsn_dyn_get undeclared, when nothing else in the program pulled in tsn_map.h.)
function check(chunk: any): boolean {
  return chunk.equals(Buffer.from("xyz"));
}
console.log("before");
console.log(check(Buffer.from("xyz")));
