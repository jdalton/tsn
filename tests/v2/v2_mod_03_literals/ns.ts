// a binding read before it is set (var: undefined), the namespace-merging idiom
export var reg: any;
reg = reg || { made: true, prev: typeof reg };
export var count: number | undefined;
export const before = typeof count;
