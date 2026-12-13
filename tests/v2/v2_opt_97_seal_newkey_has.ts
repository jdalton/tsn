// opt seal: a key the built-in already has (also one it inherits: Error.call is Function.prototype's) is not a new key
export {};
const dyn = (s: string): string => JSON.parse(JSON.stringify(s));
(Error as any)[dyn("mine")] = 1;
console.log((Error as any).mine);
(Error as any)[dyn("call")] = () => 0;
console.log("not reached");
//= 1
//= tsn: tsn's closed world does not allow changing property 'call' of built-in object Error at run time (add); build with TSN_V2_OPT=-seal if that is needed
//=exit 70
