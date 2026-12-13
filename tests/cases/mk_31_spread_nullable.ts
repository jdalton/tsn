interface Opts { gfm?: boolean; breaks?: boolean; name?: string }
const defaults: Opts = { gfm: true, breaks: false, name: "d" };
function show(o: Opts): string { return [o.gfm, o.breaks, o.name].map((x) => String(x)).join("/"); }
function run(options?: Opts | null): string {
  const orig = { ...options };
  const opt = { ...defaults, ...orig };
  const opt2 = { ...defaults, ...options };
  return show(orig) + " " + show(opt) + " " + show(opt2) + " " + (orig.gfm === undefined);
}
console.log(run());
console.log(run(null));
console.log(run({ breaks: true }));
