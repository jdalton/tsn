// A module whose file name contains ".test." (and, in tests/run-nodet.sh, a program under a test/ directory) is part of the program
// like any other: `tsn build` used to drop such files silently (a census filter applied to builds), leaving an empty program.
import { greet, total } from "./helpers.test.ts";

console.log(greet("tsn"));
console.log(total([1, 2, 3, 4]));
