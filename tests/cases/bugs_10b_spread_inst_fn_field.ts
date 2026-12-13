// docs/bugs.md: a function attached on an instance (this.m = f) is an own property: spread copies it.
class A { x = 1; m: () => number; constructor() { this.m = () => this.x; } }
const a = new A();
const s = { ...a };
console.log(JSON.stringify(s), typeof s.m, s.m());
