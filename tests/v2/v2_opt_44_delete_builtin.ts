// tsn-opt: -seal,-pin
// (changes built-ins in ways the compiler does not see: sealed by default, rt/tsn2_closed.h; this test covers the old inference)
export {};
// (this test replaces built-ins in ways the solve cannot follow: pinned, they would stop the program; src/pins.rs)
// deleting a built-in: calls of it are no longer direct
const n = "a-b-c".indexOf("b"); console.log(n, Math.floor(2.5));
delete (Math as any).floor;
try { console.log(Math.floor(3.5)); } catch (e) { console.log((e as Error).message); }
const k = "index" + "Of";
delete (String.prototype as any)[k];
try { console.log("xyz".indexOf("z")); } catch (e) { console.log((e as Error).message); }
