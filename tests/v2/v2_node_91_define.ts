// tsn-define: {"__VERSION__":"1.2.3","__N__":42,"__ON__":true,"__NULL__":null}
// Build-time constants: free names TSN_DEFINE gives a value, in typeof too; others and shadowed ones are untouched.
declare const __VERSION__: string | undefined;
declare const __N__: number;
declare const __ON__: boolean;
declare const __NULL__: string | null;
declare const __ABSENT__: string | undefined;
const version = () => (typeof __VERSION__ === "string" ? __VERSION__ : undefined);
console.log(version(), __N__ + 1, __ON__, __NULL__, typeof (__NULL__), typeof __ABSENT__);
function shadow(__N__: string) { return typeof __N__ + __N__; }
console.log(shadow("x"), { __VERSION__ }, `${__VERSION__}`);
try { console.log(__ABSENT__); } catch (e) { console.log(String(e)); }
console.log("__VERSION__" in globalThis);
//= 1.2.3 43 true null object undefined
//= stringx { __VERSION__: '1.2.3' } 1.2.3
//= ReferenceError: __ABSENT__ is not defined
//= false
