// Test os.EOL and os.platform: build a multi-line text with the system's newline, then split it back and verify.
import * as os from "node:os";

const lines = ["id,name", "1,ann", "2,bob", "3,cy"];
const text = lines.join(os.EOL) + os.EOL;
console.log(text.length, os.EOL.length, os.EOL === "\n");
const back = text.split(os.EOL);
console.log(back.length, back[back.length - 1] === "", back[1]);
console.log(os.platform(), os.platform() === process.platform, os.type());
console.log(os.platform() === "win32" ? "crlf" : "lf", os.endianness(), os.devNull);
