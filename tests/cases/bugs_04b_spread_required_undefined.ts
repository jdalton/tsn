// docs/bugs.md (fuse.js / marked): a spread source property that is always present but holds undefined overwrites the earlier value.
interface Opts { threshold?: number; gfm?: boolean }
interface Given { threshold: number | undefined }
const Config: Opts = { threshold: 0.6, gfm: true };
function merge(o: Given): Opts { return { ...Config, ...o }; }
const m = merge({ threshold: undefined });
console.log(m.threshold, m.gfm, JSON.stringify(m));
const m2 = merge({ threshold: 0.2 });
console.log(m2.threshold, JSON.stringify(m2));
function merge2(o: Opts): Opts { return { ...Config, ...o }; }
console.log(JSON.stringify(merge2({ gfm: false })), JSON.stringify(merge2({})));
