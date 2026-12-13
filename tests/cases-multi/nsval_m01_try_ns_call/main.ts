import * as FormatBidi from "./bidi.ts";
import * as FormatPuny from "./puny.ts";

console.log(FormatBidi.HasBidiChars("xn--r"));
console.log(FormatBidi.HasBidiChars("xn--"));
console.log(FormatBidi.HasBidiChars("abc"));
console.log(FormatPuny.Decode("abc"));
