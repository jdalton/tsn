// Packages that ship declarations next to their JavaScript: the JavaScript runs (its load-time output shows it), the importer is
// typed by the .d.ts (an interface imported from it, declared parameter and return types). A CommonJS `export =` package, an ES
// package with named and default exports, a tsc-compiled CommonJS package.
import dur from "dur";
import hello, { greet, VERSION, type GreetOptions } from "greeter";
import { add, PI } from "calc";
console.log("main");
const opts: GreetOptions = { loud: true };
const n: number = dur("2h");
console.log(n, dur("15m") + 1);
console.log(greet("tsn", opts), greet("node", { loud: false }), VERSION, hello());
console.log(add(2, 3) * 2, PI.toFixed(2));
