// docs/bugs.md (libs1 smol-toml): an any dictionary passed to a typed-dictionary parameter: writes must be visible through the original.
type MetaRecord = Record<string, { n: number }>;
function note(m: MetaRecord, k: string) { if (!m[k]) m[k] = { n: 0 }; m[k].n++; }
function getAny(): any { return JSON.parse("{}"); }
const meta = getAny();
note(meta, "a"); note(meta, "a"); note(meta, "b");
console.log(JSON.stringify(meta));
