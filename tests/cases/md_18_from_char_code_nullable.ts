// String.fromCharCode on a `number | null` code (micromark's html-flow.ts `buffer = String.fromCharCode(code)`, Code = number | null):
// ToNumber(null) and ToNumber(undefined) → ToUint16 give 0.
type Code = number | null;
const codes: Code[] = [97, null, 66];
let buffer = "";
for (const code of codes) {
  // @ts-expect-error: `code` is a character code at this point in micromark.
  buffer += String.fromCharCode(code);
}
const u: number | undefined = codes.length > 5 ? 1 : undefined;
// @ts-expect-error: same.
console.log(JSON.stringify(buffer), JSON.stringify(String.fromCharCode(u)), String.fromCharCode(codes[2]!));
