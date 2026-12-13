// docs/REPORT-dcopy.md: a struct-typed local from an any value: field writes and pushes into a field reach the original.
interface Cfg { n: number; tags: string[]; inner: { on: boolean } }
const box: any = JSON.parse('{"cfg": {"n": 1, "tags": ["a"], "inner": {"on": false}}}');
const cfg: Cfg = box.cfg;
cfg.n++;
cfg.tags.push("b");
cfg.inner.on = true;
console.log(JSON.stringify(box.cfg), cfg.n, cfg.tags.length, cfg.inner.on);
