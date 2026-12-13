// v8.getHeapStatistics / getHeapSpaceStatistics: Node's names and kinds of values (the numbers are the program's own).
import v8, { getHeapSpaceStatistics, getHeapStatistics } from "node:v8";
const s = getHeapStatistics();
console.log(Object.keys(s).join(" "), Object.values(s).every((v) => Number.isInteger(v) && v >= 0));
console.log(s.used_heap_size > 0, s.total_heap_size > 0, s.heap_size_limit > s.total_heap_size, v8.getHeapStatistics === getHeapStatistics);
const spaces = getHeapSpaceStatistics();
console.log(spaces.map((x) => x.space_name).join(" "), Object.keys(spaces[0]));
console.log(spaces.some((x) => x.space_name === "old_space" && x.space_used_size > 0));
