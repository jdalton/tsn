// 期望运行时报错：在类型不定的值上读 Buffer 的 .toString
// tsn-types: node
// 退出码：70
// A method called by name through a dynamic value in a program where nothing else pulls in the hash-table runtime: the call reads the
// member with tsn_dyn_get, whose header (tsn_map.h) was not included (gcc: implicit declaration of tsn_dyn_get). It now compiles and,
// the member read on a Buffer held in a dynamic value stops as not supported.
console.log("start");
const u: unknown = Buffer.from("ab");
console.log((u as any).toString("hex"));
