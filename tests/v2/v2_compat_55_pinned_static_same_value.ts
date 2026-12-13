// goog.exportProperty(obj, "name", obj.name) (closure-compiled libraries: google-protobuf): writing a property the value it
// already holds, through a function the compiler cannot see through, changes nothing and is no error, also for the static
// method of a class (a pinned key); a different value is still refused where the property is read-only.
function exportProperty(o: any, name: string, v: any) { o[name] = v; }
class Decoder {
  static cache = 0;
  static getCache() { return Decoder.cache; }
  static other() { return 1; }
  m() { return 2; }
}
exportProperty(Decoder, "getCache", Decoder.getCache);
exportProperty(Decoder.prototype, "m", Decoder.prototype.m);
exportProperty(Decoder, "cache", 5);
console.log(Decoder.getCache(), new Decoder().m(), Object.keys(Decoder).join(), Object.getOwnPropertyNames(Decoder).sort().join());
const ro = Object.freeze({ a: 1 });
try { exportProperty(ro, "a", 1); console.log("frozen same value"); } catch (e: any) { console.log("threw", e.constructor.name); }
export {};
