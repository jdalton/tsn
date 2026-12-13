// expect-error: error[TSN2099]: using a whole enum as a value (passing it around, Object.keys and the like) is not supported yet
// tsn-node-flags: --experimental-transform-types
enum E { A, B }
console.log(Object.keys(E).join(","));
