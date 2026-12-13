(function (factory) {
  if (typeof module === "object" && typeof module.exports === "object") {
    var v = factory(require("./dep"));
    module.exports = v;
  } else if (typeof define === "function" && define.amd) {
    define(["./dep"], factory);
  }
})(function (dep) {
  console.log("tools: factory");
  return { twice: function (x) { return x * 2; }, version: dep.version };
});
