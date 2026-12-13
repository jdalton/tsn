// eastAsianWidth with its options argument: get-east-asian-width is wired as route ③ (the original library), so the options form
// is supported (it was rejected while lib/npm had a stub implementing only pi's forms).
import { eastAsianWidth } from "get-east-asian-width";

console.log(eastAsianWidth(0x2463, { ambiguousAsWide: true }), eastAsianWidth(0x2463), eastAsianWidth(0x4e00), eastAsianWidth(0x61));
