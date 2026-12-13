// const K = { ... } as const satisfies Record<string, Def> (pi's tui/src/keybindings.ts, coding-agent's core/keybindings.ts): stored as the satisfies dictionary, usable where a Record<string, Def> is expected
type KeyId = "up" | "down" | "left" | "ctrl+b" | "escape";
interface KeybindingDefinition { defaultKeys: KeyId | KeyId[]; description?: string }
type KeybindingDefinitions = Record<string, KeybindingDefinition>;
export const TUI = {
  "a.up": { defaultKeys: "up", description: "Move up" },
  "a.hist": { defaultKeys: [], description: "hist" },
  "a.left": { defaultKeys: ["left", "ctrl+b"], description: "Move left" },
  "a.esc": { defaultKeys: "escape" },
} as const satisfies KeybindingDefinitions;
class M {
  private d: KeybindingDefinitions;
  constructor(d: KeybindingDefinitions) { this.d = d; }
  show(): string {
    const out: string[] = [];
    for (const [id, def] of Object.entries(this.d)) {
      const k = Array.isArray(def.defaultKeys) ? def.defaultKeys.join("+") : def.defaultKeys;
      out.push(id + "=" + k + ":" + (def.description ?? "-"));
    }
    return out.join(" ");
  }
}
console.log(new M(TUI).show());
const flag = Math.random() > 2;
const ext = {
  ...TUI,
  "a.up": { ...TUI["a.up"], defaultKeys: flag ? "down" : ["down", "left"] },
  "b.x": { ...TUI["a.esc"], description: "other" },
} as const satisfies KeybindingDefinitions;
console.log(ext["a.left"].description, TUI["a.hist"].defaultKeys.length, Object.keys(ext).length);
console.log(new M(ext).show());
