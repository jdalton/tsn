export {};
// A CommonJS file that uses `require` as a value: only calls of names that may hold it count as require("lit")
// (src/npm.rs require_aliases); label("./decoy") does not make ./decoy.js part of the program.
import al from "al";
console.log(al.a, al.b, al.c, al.d, al.e, al.f, al.label);
