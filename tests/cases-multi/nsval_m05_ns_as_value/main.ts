// `import * as ns` used as a value: stored in a variable, passed to a function, read through, compared by identity.
// The namespace object holds the module's exports (functions, a const, a class).
import * as Codec from "./codec.ts";

interface Coder {
	Encode: (value: string) => string;
	Decode: (value: string) => string;
	readonly PREFIX: string;
}

function roundTrip(c: Coder, s: string): string {
	return `${c.PREFIX}|${c.Encode(s)}|${c.Decode(c.Encode(s))}`;
}

const alias = Codec;
console.log(alias.Encode("Ab"), alias.Decode("xn--cd"), alias.PREFIX);
console.log(roundTrip(Codec, "Hello"));
console.log(alias === Codec, typeof Codec);
const L = alias.Label;
console.log(new L("x").show(), new Codec.Label("y").show());
const coders: Coder[] = [Codec, { PREFIX: "p:", Encode: (v) => "p:" + v, Decode: (v) => v.slice(2) }];
for (const c of coders) console.log(roundTrip(c, "Zz"));
const k: Codec.Kind = "ace";
console.log(k);
