import { constants as bufferConstants } from "node:buffer";
import * as buffer from "buffer";
import { kMaxLength } from "node:buffer";

const DEFAULT = Math.min(256 * 1024 * 1024, bufferConstants.MAX_STRING_LENGTH);
console.log(DEFAULT);
console.log(bufferConstants.MAX_LENGTH, buffer.constants.MAX_STRING_LENGTH, kMaxLength);
function check(n: number): void {
  if (!Number.isInteger(n) || n < 0 || n > bufferConstants.MAX_STRING_LENGTH) {
    console.log(`maxBuffer must be an integer between 0 and ${bufferConstants.MAX_STRING_LENGTH} bytes`);
  } else console.log("ok", n);
}
check(10);
check(1e10);
