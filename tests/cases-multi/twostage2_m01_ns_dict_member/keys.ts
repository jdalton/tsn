export interface Def {
	defaultKeys: string | string[];
	description?: string;
}
export type Defs = Record<string, Def>;
export const KB = {
	"a.up": { defaultKeys: "up", description: "Move up" },
	"a.pick": { defaultKeys: ["x", "ctrl+y"], description: "Pick" },
	"a.none": { defaultKeys: [], description: "Nothing" },
} as const satisfies Defs;
export class Mgr {
	private defs: Defs;
	private byId = new Map<string, string[]>();
	constructor(defs: Defs) {
		this.defs = defs;
		for (const [id, d] of Object.entries(this.defs)) {
			this.byId.set(id, Array.isArray(d.defaultKeys) ? [...d.defaultKeys] : [d.defaultKeys]);
		}
	}
	keys(id: string): string[] {
		return this.byId.get(id) ?? [];
	}
	def(id: string): Def {
		return this.defs[id];
	}
}
export const mgr = new Mgr(KB);
