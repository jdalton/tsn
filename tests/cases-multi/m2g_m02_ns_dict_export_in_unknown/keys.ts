export interface KeyDef { defaultKeys: string | string[]; description: string }
export type KeyDefs = Record<string, KeyDef>;
export const KEYS = {
  "ed.up": { defaultKeys: "up", description: "Move up" },
  "ed.down": { defaultKeys: ["down", "ctrl+n"], description: "Move down" },
  "ed.none": { defaultKeys: [], description: "Nothing" },
} as const satisfies KeyDefs;
export class Manager {
  private defs: KeyDefs;
  constructor(defs: KeyDefs) { this.defs = defs; }
  keys(id: string): string[] { const d = this.defs[id]; return d === undefined ? [] : typeof d.defaultKeys === "string" ? [d.defaultKeys] : [...d.defaultKeys]; }
}
export function manager(): Manager { return new Manager(KEYS); }
