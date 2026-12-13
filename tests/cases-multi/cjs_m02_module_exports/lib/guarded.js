// an environment guard: always true in a CommonJS module, the other branch never runs
function guarded(x) { return x + "!"; }
if (typeof module === "undefined") {
  globalThis.guarded = guarded;
}
if (typeof module != 'undefined' && module.exports) {
  module.exports = guarded;
} else {
  this.guarded = guarded;
}
