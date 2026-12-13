// A function stored in a static field (Fuse.match = function ...), the argument is a fixed-field object and the parameter is any, with { ...defaults, ...options } inside:
// All of options' keys are in the defaults, so the key positions in the spread are determined by the defaults
interface Opts { threshold?: number; includeScore?: boolean; distance?: number }
const Defaults = { includeScore: false, threshold: 0.6, distance: 100 };
class Matcher {
  static match: (a: string, b: string, options?: Opts) => string;
  static version: string;
}
Matcher.version = "1.0";
Matcher.match = function (a: string, b: string, options?: any) {
  const o = { ...Defaults, ...options };
  return `${a === b} ${JSON.stringify(o)}`;
};
const o2: Opts = { distance: 5, threshold: 0.2 };
const o3: Opts = { threshold: 0.1 };
console.log(Matcher.match("x", "x", { threshold: 0.3, includeScore: true }));
console.log(Matcher.match("x", "y", o2));
console.log(Matcher.match("x", "y", o3), Matcher.version);
console.log(Matcher.match("x", "y"));
