export {};
// v8.setFlagsFromString (chord's plugin runtime turns off V8's compilation cache): a tsn program has no V8 and no compilation
// cache, so doing nothing is exactly the effect the caller wants (v2 refused the call).
import { setFlagsFromString } from "node:v8";
setFlagsFromString("--no-compilation-cache");
console.log("v8 setFlagsFromString ok");
