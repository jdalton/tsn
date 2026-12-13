"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = greet;
exports.shout = shout;
function greet(s) { return "hi " + s; }
function shout(s) { return s.toUpperCase() + "!"; }
