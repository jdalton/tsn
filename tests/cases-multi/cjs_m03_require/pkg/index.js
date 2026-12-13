'use strict';
const math = require('./lib/math');
const label = require('./lib/label.js');
const { PI, E: euler } = require('./lib/consts');
const meta = require('./meta.json');
const cond = require('condpkg');
const plain = require('plain');

module.exports = {
  add: math.add,
  label: function () { return label("x") + math.twice(PI); },
  version: meta.version,
  cond: cond.which,
  plain: plain,
  lazy: function () { return require('./lib/lazy').hit(); },
  consts: function () { return PI + "," + euler; },
};
