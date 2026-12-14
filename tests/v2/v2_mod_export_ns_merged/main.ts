import { Provider } from "./provider.ts";
import { KeyedMutex } from "./keyed.ts";
import { Permission } from "./permission.ts";

// Merged `export type Provider` + `export * as Provider`
const p1: Provider = Provider.make("alpha");
const providerNs = Provider;
const p2 = providerNs.make("beta");
console.log("provider:", p1.id, p2.id, providerNs.Provider === providerNs);

// Merged `export interface KeyedMutex` + `export * as KeyedMutex`
const m: KeyedMutex = KeyedMutex.createMutex(7);
const mutexNs = KeyedMutex;
console.log("mutex:", m.size(), mutexNs.createMutex(3).size());

// Cross-file `export * as Policy` accessed via `Permission.Policy`
const pol = Permission.Policy;
console.log("policy:", Permission.version, Permission.Policy.allow("read"), pol.allow("write"), pol.defaultRule);

// Dynamic import materializing a module with merged `export interface Ref` + `export const Ref`
// and `export * as Location` colliding with interface `Location`
const locMod = await import("./location.ts");
console.log("location:", locMod.Location === locMod, locMod.Location.label, locMod.Ref.make("/work").dir);

// Runtime-guarded ambient namespace & global alias references
let ambientOut = "absent";
if (typeof AmbientRuntime !== "undefined") {
  ambientOut = AmbientRuntime.ping() + AmbientRuntime.version;
}
let globalAliasOut = "absent";
if (typeof AmbientGlobal !== "undefined") {
  globalAliasOut = String(AmbientGlobal.check());
}
console.log("ambient:", typeof AmbientRuntime, ambientOut, typeof AmbientGlobal, globalAliasOut);
