// A type guard that is true for only some values of the narrowed type (`code is number` true only for surrogates): in its false branch
// the checker narrows `number | null` to `null`, but the value can be any number. The variable must be read as stored
// (micromark-extension-cjk-friendly's `const next = isCodeHighSurrogate(code) ? tryGetGenuineNextCode(code, ...) : code`).
type Code = number | null;
function isHigh(code: Code): code is Exclude<Code, null> {
  return Boolean(code && code >= 0xd800 && code <= 0xdbff);
}
function genuine(code: number): number {
  return code + 0x10000;
}
function nextOf(code: Code) {
  const next = isHigh(code) ? genuine(code) : code;
  return next;
}
console.log(nextOf(98), nextOf(null), nextOf(0xd800));
function inIf(code: Code): string {
  if (isHigh(code)) return 'high';
  else return 'other ' + code;
}
console.log(inIf(98), inIf(null), inIf(0xd801));
