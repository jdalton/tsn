// tsn-node-flags: --experimental-transform-types
// Parameter properties with default values: compute the default first, then store; fields written in the class are initialized after parameter properties, so parameter properties come first in the JSON keys
interface Opts { xml?: boolean; name?: string }
class P {
  mode = "m";
  label: string;
  constructor(cbs: string | null, private readonly options: Opts = {}, public n = 3) {
    this.label = (cbs ?? "none") + ":" + (options.name ?? "?");
  }
  show() { return [this.mode, this.label, this.n, JSON.stringify(this.options)].join(" "); }
}
console.log(new P(null).show());
console.log(new P("c", { xml: true, name: "x" }, 7).show());
console.log(JSON.stringify(new P("d", { name: "y" })));
