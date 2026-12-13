// expect-error: spreading an object whose optional property `threshold` is somewhere set to undefined explicitly
// docs/bugs.md (w-libs3 fuse.js, marked): an optional field explicitly given undefined must overwrite in a spread.
interface Opts { threshold?: number; gfm?: boolean }
const Config: Opts = { threshold: 0.6, gfm: true };
function merge(options: Opts) { return { ...Config, ...options }; }
const m = merge({ threshold: undefined });
console.log(m.threshold, m.gfm, JSON.stringify(m), Object.keys(m).length);
const m2 = { ...Config, ...{ gfm: undefined } };
console.log(m2.gfm, "gfm" in m2);
const m3 = merge({});
console.log(m3.threshold, JSON.stringify(m3));
