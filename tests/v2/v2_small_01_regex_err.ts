export {};
// The text of a RegExp SyntaxError must match V8's (Node 24).
for (const [p, f] of [["[\\p{Nope}]", "u"], ["[\\d-z]", "u"], ["{1}", "u"]] as [string, string][]) {
  try { new RegExp(p, f); console.log("no error", p); } catch (e) { console.log((e as Error).constructor.name + ": " + (e as Error).message); }
}
