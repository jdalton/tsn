export {};
// NO_COLOR turns console's automatic colors off on a terminal (explicit {colors: true} still colors)
//@pty env NO_COLOR=1
import * as util from "node:util";

console.log({ a: 1, s: "str" }, [true]);
console.log(process.stdout.getColorDepth(), process.stdout.hasColors(), util.inspect(1, { colors: true }));
