export {};
// destructuring catch bindings
try { throw new TypeError("bad"); } catch ({ name, message }: any) { console.log(name, message); }
try { throw [1, 2, 3]; } catch ([a, , c]: any) { console.log(a, c); }
try { throw { code: 7 }; } catch ({ code, extra = "dflt" }: any) { console.log(code, extra); }
const fs: (() => number)[] = [];
for (let i = 0; i < 2; i++) {
  try { throw { v: i * 10 }; } catch ({ v }: any) { fs.push(() => v); }
}
console.log(fs.map(f => f()));
try { try { throw null; } catch ({ x }: any) { console.log("unreached", x); } } catch (e) { console.log((e as Error).constructor.name); }
