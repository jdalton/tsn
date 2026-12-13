// Calling a static method by name on a class (class record) held in any: the class is used as a value only after the call site (fuse.js's register / createSearcher)
const registered: any[] = [];

function register(...args: any[]): void {
  registered.push(...args);
}

function pick(pattern: string, options: any): string {
  for (let i = 0; i < registered.length; i += 1) {
    const k = registered[i];
    if (k.condition(pattern, options)) {
      return new k(pattern, options).name();
    }
  }
  return "none";
}

class Ext {
  pattern: string;
  constructor(p: string, _o: any) { this.pattern = p; }
  static condition(_: string, options: any): boolean { return options.ext; }
  name(): string { return "ext:" + this.pattern; }
}

class Tok {
  pattern: string;
  constructor(p: string, _o: any) { this.pattern = p; }
  static condition(_: string, options: any): boolean { return options.tok; }
  name(): string { return "tok:" + this.pattern; }
}

register(Ext);
register(Tok);
console.log(pick("a", { ext: false, tok: true }));
console.log(pick("b", { ext: true, tok: false }));
console.log(pick("c", { ext: false, tok: false }));
