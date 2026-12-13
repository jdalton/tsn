// Replacing process.emitWarning without reading it elsewhere (pi's cli/setup.ts silences warnings with `process.emitWarning =
// (() => {}) as typeof process.emitWarning`): was invalid C (an assignment to a function of the built-in process object). Nothing in
// the program reads the member again, so the replacement is unobservable; the right side is still evaluated.
let made = 0;
function silent(): typeof process.emitWarning {
  made++;
  return (() => {}) as typeof process.emitWarning;
}
process.emitWarning = silent();
console.log("made", made);
process.emitWarning = (() => {}) as typeof process.emitWarning;
console.log("again");
