// docs/bugs.md (w-rtperf): a replace callback whose parameters have no written type (lib types them any): the index is stored
// as a number by position, and the body's concatenation must read it as that number (was invalid C: tsn_dyn_as_num on a double)
const s = "héllo";
console.log(s.replace(/./g, (c, i) => "[" + c + i + "]"));
console.log("a-b-c".replace(/-/g, (m, off) => `<${m}@${off}>`));
console.log("x1y22".replace(/(\d+)/g, (m, g1, off) => "(" + g1 + ":" + off + ":" + m.length + ")"));
