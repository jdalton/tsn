// new RegExp(a malformed pattern) throws SyntaxError and can be caught (typebox's format "regex" checks this way).
function isRegex(s: string): boolean {
  try {
    new RegExp(s, "u");
    return true;
  } catch (e) {
    console.log(e instanceof SyntaxError, (e as Error).name, (e as Error).message.startsWith("Invalid regular expression: /"));
    return false;
  }
}
console.log(isRegex("^a+$"), isRegex("("), isRegex("["));
try {
  new RegExp("a", "zz");
} catch (e) {
  console.log((e as Error).name, (e as Error).message);
}
