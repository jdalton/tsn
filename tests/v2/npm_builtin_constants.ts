/// <reference types="node" />
export {};
// graceful-fs polyfills.js:1 `require('constants')` (proper-lockfile: cases-npm/npm_pl_01_sync, npm_pl_02_async)
import * as constants from "constants";
console.log(typeof constants.O_RDONLY, constants.O_RDONLY === 0);
