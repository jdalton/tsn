// opt seal: a write to a built-in the compiler does not see stops the program with a message that names the object and the key
export {};
const dyn = (s: string): string => JSON.parse(JSON.stringify(s));
const proto = (globalThis as any)[dyn("String")][dyn("prototype")];
console.log("before", typeof proto.indexOf);
proto[dyn("indexOf")] = () => 42;
console.log("not reached", "abc".indexOf("c"));
//= before function
//= tsn: tsn's closed world does not allow changing property 'indexOf' of built-in object String.prototype at run time (set); build with TSN_V2_OPT=-seal if that is needed
//=exit 70
