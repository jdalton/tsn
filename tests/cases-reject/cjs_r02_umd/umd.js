(function (root, factory) {
  if (root && root.preferGlobal) root.lib = factory();
  else module.exports = factory();
})(this, function () { return function () { return 42; }; });
