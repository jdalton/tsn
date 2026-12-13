// `k in Object.prototype`: true for the names Object.prototype has (toString, constructor, __proto__, ...), false otherwise
// (pi-schema's compiler marks property keys that also name an Object.prototype member)
const keys = ["a", "toString", "constructor", "valueOf", "hasOwnProperty", "__proto__", "toLocaleString", "isPrototypeOf", "length", "map", "propertyIsEnumerable", "__defineGetter__"];
for (const k of keys) console.log(k, k in Object.prototype);
