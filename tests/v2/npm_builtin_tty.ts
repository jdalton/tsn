/// <reference types="node" />
export {};
// cases-npm/npm_09_chalk_default (chalk's supports-color): import tty from "node:tty"
import tty from "node:tty";
console.log(typeof tty.isatty, tty.isatty(99));
