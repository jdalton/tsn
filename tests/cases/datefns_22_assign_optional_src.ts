// date-fns formatDistance: Object.assign({}, options, { … }), where options may be undefined (in which case it brings nothing)
interface Opts { addSuffix?: boolean; unit?: string; }
function mk(options?: Opts) {
  const o = Object.assign({}, options, { addSuffix: options?.addSuffix, comparison: 1 });
  return String(o.addSuffix) + "/" + String(o.unit) + "/" + o.comparison;
}
console.log(mk(), mk({ unit: "day" }), mk({ addSuffix: true, unit: "month" }));
