// opt seal: a new key on a built-in prototype the compiler does not see stops the program (it would change what the name
// means on every instance), with a message that says so; the same key on the constructor is allowed
export {};
const dyn = (s: string): string => JSON.parse(JSON.stringify(s));
(Array as any)[dyn("lastOf")] = (a: unknown[]) => a[a.length - 1];
console.log((Array as any).lastOf([1, 2, 3]));
const proto = (globalThis as any)[dyn("Array")][dyn("prototype")];
proto[dyn("lastOf")] = function (this: unknown[]) { return this[this.length - 1]; };
console.log("not reached");
//= 3
//= tsn: tsn's closed world does not allow adding property 'lastOf' to the built-in prototype Array.prototype at run time (it would change what 'lastOf' means on every such value; a patch written in plain sight, Array.prototype.lastOf = ..., is allowed); build with TSN_V2_OPT=-seal if that is needed
//=exit 70
