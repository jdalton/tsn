const TABLE = { a: { x: { id: "ax" } }, b: { y: { id: "by" } } } as const;
type P = keyof typeof TABLE;
function getBuiltinModel<TP extends P>(p: TP, m: string): { id: string } { return { id: `${p}${m}` }; }
function getBuiltinModels<TP extends P>(p: TP): string[] { return [p, p]; }
export function getProviders(): string[] { return Object.keys(TABLE); }
export const getModel = getBuiltinModel;
export const getModels = getBuiltinModels;
