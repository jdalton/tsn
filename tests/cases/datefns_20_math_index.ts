// date-fns getRoundingMethod: Math[method], where method is a union of several method names; Math's functions are used as values
type RM = "ceil" | "floor" | "round" | "trunc";
function rounder(method: RM | undefined) {
  return (n: number) => {
    const round = method ? Math[method] : Math.trunc;
    const r = round(n);
    return r === 0 ? 0 : r;
  };
}
console.log(rounder("ceil")(1.2), rounder("floor")(-1.2), rounder("round")(2.5), rounder("trunc")(-2.7), rounder(undefined)(3.9), rounder("round")(-0.2));
const f = Math.abs;
console.log(f(-3), [1.5, -2.5].map(Math.round).join(","));
