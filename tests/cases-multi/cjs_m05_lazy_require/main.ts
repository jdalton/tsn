// require runs its module where the call is, as in Node: the required module's top level runs at the require, interleaved with
// the requiring module's output; a require inside a function runs it at the first call (once); a require in a branch not
// taken never runs it; mutual requires inside functions (no load-time cycle).
import api from "./pkg/index.js";
console.log("main: start");
console.log(api.getB().hello());
console.log(api.getB() === api.getB(), api.getB().count);
console.log(api.e.peer(), api.e.name);
