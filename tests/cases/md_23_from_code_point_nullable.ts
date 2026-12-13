// String.fromCodePoint on a `number | null` code (micromark-extension-gfm-autolink-literal's `buffer += String.fromCodePoint(code)`,
// Code = number | null): ToNumber(null) is 0; ToNumber(undefined) is NaN, a RangeError.
type Code = number | null;
const codes: Code[] = [104, null, 0x1f600];
let buffer = "";
for (const code of codes) {
  // @ts-expect-error: `code` is a character code at this point in micromark.
  buffer += String.fromCodePoint(code);
}
console.log(JSON.stringify(buffer), buffer.length);
