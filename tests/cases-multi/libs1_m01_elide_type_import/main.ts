// Without verbatimModuleSyntax: imports used only as types are erased like tsc does (Node's strip-types does not erase them; the reference output runs with tsx)
import { Rgb, Hex, toHex } from "./barrel";
import { black } from "./types";
const red: Rgb = { r: 255, g: 0, b: 0 };
const s: Hex = toHex(red);
console.log(s, toHex(black));
