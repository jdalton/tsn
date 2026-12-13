import { setFlagsFromString } from "node:v8";

setFlagsFromString("--no-compilation-cache");
console.log("v8 setFlagsFromString ok");
