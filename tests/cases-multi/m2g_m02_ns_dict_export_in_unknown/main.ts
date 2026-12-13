// A module namespace object held as unknown (pi's virtual-modules.ts `"@earendil-works/pi-tui": bundledPiTui`) whose module exports a
// quoted-key `as const` literal (pi-tui's TUI_KEYBINDINGS) also used as a Record<string, KeyDef>: the namespace struct's field and the
// export have different dictionary forms, and the program compares dictionaries of dynamic values by identity, so the copy that
// filling the struct needs is refused. Was TSN2011; now the namespace is built as a dict of dynamic values.
// (Reading m.KEYS back through `as typeof keys` and comparing it with keys.KEYS hits docs/bugs.md's dyn-decode copy; not used here.)
import * as keys from "./keys.ts";

export const MODULES: Record<string, unknown> = { keys, "keys/alias": keys };

const m = MODULES["keys"] as typeof keys;
console.log(Object.keys(MODULES["keys"] as object).join(","));
console.log(Object.keys(m.KEYS).join(","), m.KEYS["ed.down"].description);
console.log(m.manager().keys("ed.down").join("+"), keys.manager().keys("ed.up").join("+"), keys.manager().keys("x").length);
const other: Record<string, unknown> = { keys: 1 };
console.log(MODULES["keys"] === MODULES["keys/alias"], MODULES === other);
