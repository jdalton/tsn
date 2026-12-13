// returnExports: AMD first, then CommonJS, then a browser global
(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.greet = factory();
  }
}(this, function () {
  console.log("greet: factory");
  function greet(name) { return "hello, " + name; }
  return greet;
}));
