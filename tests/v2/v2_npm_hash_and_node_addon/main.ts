//= migration: node-noop
//= finder: node-finder node-finder true
//= native: MODULE_NOT_FOUND ERR_DLOPEN_FAILED ERR_DLOPEN_FAILED js-fallback
import { runMigration } from "#migration";
import { Finder, findFiles } from "#finder";
import { probeNative } from "native-wrapper";

console.log("migration:", runMigration());
const fNs = Finder;
console.log("finder:", findFiles("/tmp"), Finder.findFiles("/tmp"), fNs.Finder === fNs);
const r = probeNative();
console.log("native:", r.missing, r.local, r.pkg, r.fallback);
