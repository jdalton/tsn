;(function (name, root, factory) {
  if (typeof exports === 'object') {
    module.exports = factory(name)
  }
  else if (typeof define === 'function' && define.amd) {
    define(factory)
  }
  else {
    root[name] = factory(name)
  }
}('counter', this, function (label) {
  console.log("counter: factory")
  var n = 0
  return { label: label, next: function () { n++; return n } }
}))
