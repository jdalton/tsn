// UMD wrappers in CommonJS files: the environment tests are decided statically (module / exports are objects, an AMD `define`
// declared nowhere is undefined), the factory runs where the wrapper calls it, with its dependencies required there.
import greet from "./pkg/greet.js";
import counter from "./pkg/counter.js";
import tools from "./pkg/tools.js";
console.log("main");
console.log(greet("umd"));
console.log(counter.next(), counter.next(), counter.label);
console.log(tools.twice(21), tools.version);
