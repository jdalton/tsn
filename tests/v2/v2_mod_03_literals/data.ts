const base = { id: "base", n: 1 };
export const MODELS = {
  alpha: { name: "Alpha", ctx: 128000, cost: { input: 0.5, output: 1.5 }, tags: ["fast", "cheap"], base },
  beta: { name: "Beta ☃", ctx: 200000, cost: { input: 3, output: 15 }, tags: [], base },
  empty: {},
};
export const LIST = [1, "two", [3, [4]], { five: 5 }, null, undefined, true, -0];
export const SAME = MODELS.alpha.base === MODELS.beta.base;
export const CTX = MODELS.beta.ctx;
export const LEN = LIST.length;
export const fn = function f(): number { return MODELS.alpha.ctx; };
export const holder = { fn, arr: LIST, self: null as unknown };
// literals the predictions specialize (a shape with room for a key added later; a numbers-only array)
export const pt = { x: 1, y: 2 };
export const nums = [1.5, 2.5, 3.5];
export function grow(): number { (pt as any).z = 3; nums.push(4.5); let s = 0; for (const n of nums) s += n; return s + pt.x + (pt as any).z; }
