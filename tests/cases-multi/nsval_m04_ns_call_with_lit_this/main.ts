// pi-schema's idna modules call `FormatPuny.Decode(...)` (import * as): a call to a module's function, never a method call on an object.
// When the program also has an object-literal method that uses `this` (pi-schema's compiled validators), calls `o.f(...)` on objects
// pass the receiver as this; the namespace must not be treated as such a receiver (it was read as a whole value and rejected).
import * as FormatBidi from "./bidi.ts";
import * as FormatPuny from "./puny.ts";

interface Counter {
	n: number;
	bump(by: number): number;
}
function makeCounter(start: number): Counter {
	return {
		n: start,
		bump(by: number): number {
			this.n += by;
			return this.n;
		},
	};
}
const counter = makeCounter(0);

console.log(FormatBidi.HasBidiChars("xn--r"));
console.log(FormatBidi.HasBidiChars("xn--"));
console.log(FormatBidi.HasBidiChars("abc"));
console.log(FormatPuny.Decode("abc"), FormatPuny.IsAcePrefixed("xn--q"), FormatPuny.Encode("ABC"));
console.log(counter.bump(2), counter.bump(3));
console.log(typeof FormatPuny, typeof FormatBidi.HasRightToLeftCharacters);
