// process.binding(name) (Node's deprecated access to its C++ bindings, DEP0111) for the binding libraries read when they
// load: "tty_wrap" (readline-sync, which fengari loads: `TTY = process.binding('tty_wrap').TTY`) — isTTY, the mode
// constants and TTY (../tty.ts's port of TTYWrap). Any other binding is refused, loudly. Loaded when a program's text has
// the string "tty_wrap" (src/nodelib.rs ON_DEMAND_BY), so other programs keep process without it.
import process from "../process.ts";
import { isatty, TTY } from "../tty.ts";

declare function __tsn2_unsupported(what: string): never;

const ttyWrap = { isTTY: isatty, UV_TTY_MODE_NORMAL: 0, UV_TTY_MODE_IO: 2, UV_TTY_MODE_RAW_VT: 3, TTY: TTY };
function binding(name: string): unknown {
  if (String(name) === "tty_wrap") return ttyWrap;
  return __tsn2_unsupported('process.binding("' + String(name) + '") (only "tty_wrap")');
}
Object.defineProperty(process, "binding", { value: binding, writable: true, enumerable: true, configurable: true });
