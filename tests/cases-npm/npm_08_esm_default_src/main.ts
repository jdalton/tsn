// In a "type": "module" project, default-import a package from the first approach (original library source): lib/npm's entry and _src must also be treated as ES modules,
// otherwise the default import gets the whole module (CommonJS interop) and can't be called (pi's tui/src/components/markdown.ts)
import { Marked } from "marked";
import markedCjkFriendly from "marked-cjk-friendly";
const ext = markedCjkFriendly();
console.log(typeof ext.tokenizer?.emStrong, Object.keys(ext.tokenizer ?? {}).join(","));
const m = new Marked();
console.log(m.parse("plain *text*", { async: false }));
