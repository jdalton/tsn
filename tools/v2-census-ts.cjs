#!/usr/bin/env node
// v2-census-ts.cjs — the static half of the receiver census (docs/REPORT-v2census.md), with the TypeScript checker.
//   TS=<path of the typescript package> node tools/v2-census-ts.cjs <tsconfig> < query.json > answer.json
// query: { access: [{ id, file, line, col, key }], orgs: [{ id, file, line, col, op }] }   (file: absolute; line, col 1-based;
//   col 0 = not known: every access of `key` on the line)
// answer: { access: { id: {...} }, orgs: { id: {...} } }:
//   access: the receiver's static type (kind, text, declaration key and its base interfaces), how it reaches the function (from),
//     the function, whether that function is a callback of a built-in higher-order method (hof), how often the function reads
//     the same receiver (nacc), whether it passes it on (npass) and to how many parameters declared with the same type (nsame).
//   orgs: for a literal, its contextual type (kind, text, key, bases); for `new`, the class.
const path = require("path");
const ts = require(process.env.TS || "typescript");
const HOF = new Set(["sort", "map", "filter", "forEach", "some", "every", "reduce", "reduceRight", "find", "findIndex", "findLast", "findLastIndex", "flatMap", "toSorted"]);

const cfgPath = path.resolve(process.argv[2]);
const cfg = ts.getParsedCommandLineOfConfigFile(cfgPath, {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} });
const program = ts.createProgram(cfg.fileNames, cfg.options);
const checker = program.getTypeChecker();
const q = JSON.parse(require("fs").readFileSync(0, "utf8"));

const isLibFile = (sf) => sf.hasNoDefaultLib || /[\\/]typescript[\\/]lib[\\/]lib\./.test(sf.fileName) || /node_modules[\\/]@types[\\/]/.test(sf.fileName);
const declKey = (sym) => {
  if (!sym || !sym.declarations || !sym.declarations.length) return null;
  const d = sym.declarations[0];
  return d.getSourceFile().fileName + ":" + d.pos;
};
const strip = (e) => {
  while (e && (ts.isParenthesizedExpression(e) || ts.isNonNullExpression(e) || ts.isAsExpression(e) || ts.isTypeAssertionExpression(e) || (ts.isSatisfiesExpression && ts.isSatisfiesExpression(e)))) e = e.expression;
  return e;
};
const BUILTIN = new Set(["Map", "Set", "WeakMap", "WeakSet", "RegExp", "Date", "Promise", "String", "Number", "Boolean", "Array", "ReadonlyArray", "ArrayBuffer", "Uint8Array", "Uint16Array", "Uint32Array", "Int8Array", "Int16Array", "Int32Array", "Float32Array", "Float64Array", "DataView", "Error", "Function", "Object", "Symbol", "BigInt", "IterableIterator", "Iterator", "Generator", "RegExpMatchArray", "RegExpExecArray", "TemplateStringsArray"]);

function nonNullish(t) {
  if (!t.isUnion()) return [t];
  return t.types.filter((x) => !(x.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Void)));
}
// base interfaces / classes (declaration keys), transitively
function bases(t, out = new Set(), depth = 0) {
  if (depth > 10 || !t) return out;
  const tgt = t.target || t;
  if (tgt.symbol && (tgt.symbol.flags & (ts.SymbolFlags.Interface | ts.SymbolFlags.Class))) {
    for (const b of checker.getBaseTypes(tgt) || []) {
      const k = declKey((b.target || b).symbol); if (k && !out.has(k)) { out.add(k); bases(b, out, depth + 1); }
    }
  }
  // type aliases of intersections: each part
  if (t.isIntersection && t.isIntersection()) for (const p of t.types) { const k = typeKey(p); if (k) { out.add(k); bases(p, out, depth + 1); } }
  return out;
}
function typeKey(t) {
  if (!t) return null;
  if (t.aliasSymbol) return declKey(t.aliasSymbol);
  const s = (t.target || t).symbol;
  if (s && (s.flags & (ts.SymbolFlags.Interface | ts.SymbolFlags.Class | ts.SymbolFlags.TypeLiteral))) return declKey(s);
  return null;
}
function inLib(sym) { return !!(sym && sym.declarations && sym.declarations.length && sym.declarations.every((d) => isLibFile(d.getSourceFile()))); }

// kind of a static type (the census categories)
function kindOf(t0) {
  if (!t0) return "?";
  if (t0.flags & (ts.TypeFlags.Any | ts.TypeFlags.Unknown)) return "any/unknown";
  const parts = nonNullish(t0);
  if (parts.length === 0) return "null/undefined";
  if (parts.length > 1) {
    const ks = [...new Set(parts.map(kindOf))];
    if (parts.every((p) => p.flags & (ts.TypeFlags.StringLike | ts.TypeFlags.NumberLike | ts.TypeFlags.BooleanLike))) return "primitive";
    return "union(" + ks.join("|") + ")";
  }
  const t = parts[0];
  if ((t.flags & ts.TypeFlags.TypeParameter) && t.isThisType) { const c = checker.getBaseConstraintOfType(t); return "this: " + (c ? kindOf(c) : "?"); }
  if (t.flags & ts.TypeFlags.TypeParameter) { const c = checker.getBaseConstraintOfType(t); return "type parameter" + (c && c !== t && !(c.flags & ts.TypeFlags.Unknown) ? " <: " + kindOf(c) : ""); }
  if (t.flags & (ts.TypeFlags.StringLike | ts.TypeFlags.NumberLike | ts.TypeFlags.BooleanLike | ts.TypeFlags.BigIntLike | ts.TypeFlags.ESSymbolLike)) return "primitive";
  if (t.flags & ts.TypeFlags.Any) return "any/unknown";
  if (t.isIntersection && t.isIntersection()) return "intersection";
  if (!(t.flags & ts.TypeFlags.Object)) return "other(" + checker.typeToString(t).slice(0, 30) + ")";
  if (checker.isArrayType(t) || checker.isTupleType(t)) return "array/builtin";
  const s = (t.target || t).symbol;
  if (s && BUILTIN.has(s.name) && inLib(s)) return "array/builtin";
  if (s && inLib(s)) return "array/builtin";
  const props = checker.getPropertiesOfType(t);
  const idx = checker.getIndexInfosOfType(t);
  if (idx.length && props.length === 0) return "index signature (dict)";
  if (s && (s.flags & ts.SymbolFlags.Class)) return "class";
  if (t.getCallSignatures().length && props.length === 0) return "function";
  if (s && (s.flags & ts.SymbolFlags.Interface)) return idx.length ? "interface (+index signature)" : "interface/alias object";
  if (t.aliasSymbol) return "interface/alias object";
  if (s && (s.flags & ts.SymbolFlags.TypeLiteral)) return "inline object type";
  if (s && (s.flags & ts.SymbolFlags.ObjectLiteral)) return "inferred literal type";
  if (s && (s.flags & (ts.SymbolFlags.Function | ts.SymbolFlags.Method))) return "function";
  if (t.objectFlags & ts.ObjectFlags.Mapped) return "mapped type";
  return "other object(" + (s ? s.name : "?") + ")";
}
function typeInfo(t) {
  const parts = t ? nonNullish(t) : [];
  let one = parts.length === 1 ? parts[0] : null;
  if (one && (one.flags & ts.TypeFlags.TypeParameter)) { const c = checker.getBaseConstraintOfType(one); if (c && c !== one) { const cp = nonNullish(c); one = cp.length === 1 ? cp[0] : null; } }
  return { kind: kindOf(t), text: t ? checker.typeToString(t).slice(0, 80) : "?", key: one ? typeKey(one) : null, bases: one ? [...bases(one)] : [] };
}

function fnOf(n) {
  for (let p = n.parent; p; p = p.parent) if (ts.isFunctionLike(p) && p.body) return p;
  return null;
}
function fnName(f) {
  if (!f) return "(module)";
  if (f.name) return f.name.getText();
  if (f.parent && ts.isVariableDeclaration(f.parent)) return f.parent.name.getText();
  if (f.parent && ts.isPropertyAssignment(f.parent)) return f.parent.name.getText();
  return "(anonymous)";
}

// callback uses: symbol of a function -> the higher-order methods it is passed to; calls of user functions too
const hofOf = new Map();   // declKey(fn symbol) -> Set
const userCb = new Map();
function scanCalls(n) {
  if (ts.isCallExpression(n)) {
    const c = strip(n.expression);
    const name = ts.isPropertyAccessExpression(c) ? c.name.text : ts.isIdentifier(c) ? c.text : null;
    for (const a0 of n.arguments) {
      const a = strip(a0);
      let sym = null;
      if (ts.isIdentifier(a) || ts.isPropertyAccessExpression(a)) sym = checker.getSymbolAtLocation(ts.isIdentifier(a) ? a : a.name);
      if (sym && sym.flags & ts.SymbolFlags.Alias) sym = checker.getAliasedSymbol(sym);
      const k = sym && declKey(sym);
      if (!k || !name) continue;
      const m = HOF.has(name) && ts.isPropertyAccessExpression(c) ? hofOf : userCb;
      if (!m.has(k)) m.set(k, new Set());
      m.get(k).add(name);
    }
  }
  ts.forEachChild(n, scanCalls);
}
for (const sf of program.getSourceFiles()) if (!isLibFile(sf)) scanCalls(sf);

function fnSymKey(f) {
  if (!f) return null;
  let id = f.name;
  if (!id && f.parent && ts.isVariableDeclaration(f.parent)) id = f.parent.name;
  if (!id && f.parent && ts.isPropertyAssignment(f.parent)) id = f.parent.name;
  if (!id) return null;
  const s = checker.getSymbolAtLocation(id);
  return s ? declKey(s) : null;
}
function hofInfo(f) {
  if (!f) return { hof: null, ucb: null };
  const p = f.parent;
  if (p && ts.isCallExpression(p) && p.arguments.includes(f)) {
    const c = strip(p.expression);
    const name = ts.isPropertyAccessExpression(c) ? c.name.text : ts.isIdentifier(c) ? c.text : "?";
    if (HOF.has(name) && ts.isPropertyAccessExpression(c)) return { hof: name, recv: kindOf(checker.getTypeAtLocation(c.expression)), ucb: null };
    return { hof: null, ucb: name };
  }
  const k = fnSymKey(f);
  if (k && hofOf.has(k)) return { hof: [...hofOf.get(k)].join(","), ucb: null };
  if (k && userCb.has(k)) return { hof: null, ucb: [...userCb.get(k)].join(",") };
  return { hof: null, ucb: null };
}

function from(r, accFn) {
  r = strip(r);
  if (r.kind === ts.SyntaxKind.ThisKeyword) return "this";
  if (ts.isPropertyAccessExpression(r)) return strip(r.expression).kind === ts.SyntaxKind.ThisKeyword ? "field of this" : "field of another object";
  if (ts.isElementAccessExpression(r)) return "element read";
  if (ts.isCallExpression(r)) return isMapGet(r) ? "Map.get result" : "call result";
  if (ts.isNewExpression(r)) return "new";
  if (!ts.isIdentifier(r)) return "expression";
  let sym = checker.getSymbolAtLocation(r);
  if (!sym) return "?";
  if (sym.flags & ts.SymbolFlags.Alias) return "import";
  const d = sym.valueDeclaration || (sym.declarations || [])[0];
  if (!d) return "?";
  const dfn = fnOf(d);
  const outer = dfn !== accFn && !(ts.isParameter(d) && d.parent === accFn);
  let pd = d; while (ts.isBindingElement(pd) || ts.isObjectBindingPattern(pd) || ts.isArrayBindingPattern(pd)) pd = pd.parent;
  if (ts.isParameter(pd)) {
    if (pd.parent !== accFn) return "closure var (parameter of an outer function)";
    return pd === d ? "parameter" : "parameter (destructured)";
  }
  if (outer) return ts.isVariableDeclaration(pd) && !fnOf(pd) ? "module variable" : "closure var";
  if (ts.isVariableDeclaration(pd)) {
    if (pd.parent && pd.parent.parent && ts.isForOfStatement(pd.parent.parent)) return "array element (for-of)";
    if (pd !== d) return "destructured local";
    const i = pd.initializer && strip(pd.initializer);
    if (!i) return "local (assigned later)";
    if (ts.isElementAccessExpression(i)) return "local = element read";
    if (ts.isCallExpression(i)) return isMapGet(i) ? "local = Map.get result" : "local = call result";
    if (ts.isPropertyAccessExpression(i)) return "local = field of another object";
    if (ts.isObjectLiteralExpression(i)) return "local = literal";
    if (ts.isNewExpression(i)) return "local = new";
    if (ts.isIdentifier(i)) return "local = " + from(i, accFn);
    return "local = expression";
  }
  return "other declaration";
}
function isMapGet(c) {
  const e = strip(c.expression);
  if (!ts.isPropertyAccessExpression(e) || e.name.text !== "get") return false;
  const t = checker.getTypeAtLocation(e.expression);
  const s = t && (t.target || t).symbol;
  return !!(s && /Map$/.test(s.name));
}

function sameRecv(a, b) {
  a = strip(a); b = strip(b);
  if (ts.isIdentifier(a) && ts.isIdentifier(b)) { const x = checker.getSymbolAtLocation(a), y = checker.getSymbolAtLocation(b); return !!x && x === y; }
  return a.getText() === b.getText();
}
// accesses of the same receiver in the function, and calls it is passed to
function useCount(r, f, rkey) {
  let nacc = 0, npass = 0, nsame = 0; const callees = new Set();
  const visit = (n) => {
    if (n !== f && ts.isFunctionLike(n) && n.body && !(ts.isArrowFunction(n) || ts.isFunctionExpression(n))) return;
    if ((ts.isPropertyAccessExpression(n) || ts.isElementAccessExpression(n)) && sameRecv(n.expression, r)) nacc++;
    if (ts.isVariableDeclaration(n) && ts.isObjectBindingPattern(n.name) && n.initializer && sameRecv(n.initializer, r)) nacc += n.name.elements.length;
    if ((ts.isCallExpression(n) || ts.isNewExpression(n)) && n.arguments) {
      n.arguments.forEach((a, i) => {
        if (!sameRecv(a, r)) return;
        npass++;
        const c = strip(n.expression); callees.add(ts.isPropertyAccessExpression(c) ? c.name.text : c.getText().slice(0, 30));
        const sig = checker.getResolvedSignature(n);
        if (sig && rkey) {
          const ps = sig.getParameters(); const p = ps[Math.min(i, ps.length - 1)];
          if (p) { const pt = checker.getTypeOfSymbolAtLocation(p, n); const ks = nonNullish(pt).map(typeKey); if (ks.includes(rkey)) nsame++; }
        }
      });
    }
    ts.forEachChild(n, visit);
  };
  if (f && f.body) visit(f.body); else if (r.getSourceFile()) visit(r.getSourceFile());
  return { nacc, npass, nsame, callees: [...callees].join(",") };
}

function accessNodes(sf, line, key) {
  const out = [];
  const visit = (n) => {
    const s = sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1, e = sf.getLineAndCharacterOfPosition(n.end).line + 1;
    if (e < line || s > line) return;
    if (ts.isPropertyAccessExpression(n) && n.name.text === key && sf.getLineAndCharacterOfPosition(n.name.getStart(sf)).line + 1 === line) out.push({ n, r: n.expression, at: n.name.getStart(sf) });
    else if (ts.isElementAccessExpression(n) && sf.getLineAndCharacterOfPosition(n.argumentExpression.getStart(sf)).line + 1 === line) {
      const a = n.argumentExpression; if (!key || ((ts.isStringLiteral(a) || ts.isNoSubstitutionTemplateLiteral(a)) && a.text === key)) out.push({ n, r: n.expression, at: a.getStart(sf), elem: true });
    } else if (ts.isBindingElement(n) && ts.isObjectBindingPattern(n.parent) && ((n.propertyName || n.name).getText() === key) && sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1 === line) {
      let d = n.parent.parent;
      if (ts.isVariableDeclaration(d) && d.initializer) out.push({ n, r: d.initializer, at: n.getStart(sf) });
      else if (ts.isParameter(d)) out.push({ n, r: d.name, at: n.getStart(sf), param: d });
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

const ans = { access: {}, orgs: {} };
for (const a of q.access || []) {
  const sf = program.getSourceFile(a.file);
  if (!sf) { ans.access[a.id] = { err: "no file" }; continue; }
  let ns = accessNodes(sf, a.line, a.key);
  if (!ns.length && a.key) ns = accessNodes(sf, a.line, "");
  if (!ns.length) { ans.access[a.id] = { err: "no access of " + a.key + " on the line" }; continue; }
  if (a.col) { const pos = sf.getPositionOfLineAndCharacter(a.line - 1, a.col - 1); ns.sort((x, y) => Math.abs(x.at - pos) - Math.abs(y.at - pos)); ns = [ns[0]]; }
  const res = ns.map((x) => {
    const f = fnOf(x.n);
    const rt = x.param ? checker.getTypeAtLocation(x.param) : checker.getTypeAtLocation(x.r);
    const ti = typeInfo(rt);
    const u = x.param ? { nacc: x.param.name.elements ? x.param.name.elements.length : 1, npass: 0, nsame: 0, callees: "" } : useCount(x.r, f, ti.key);
    return { expr: x.n.getText().slice(0, 70), type: ti, from: x.param ? "parameter (destructured)" : from(x.r, f), fn: fnName(f), ...hofInfo(f), ...u };
  });
  ans.access[a.id] = res.length === 1 ? res[0] : { ...res[0], alts: res.length, altexpr: res.map((r) => r.expr).join(" | ").slice(0, 120) };
}
for (const o of q.orgs || []) {
  const sf = program.getSourceFile(o.file);
  if (!sf) { ans.orgs[o.id] = { err: "no file" }; continue; }
  const pos = o.col && o.line ? sf.getPositionOfLineAndCharacter(o.line - 1, Math.max(0, o.col - 1)) : -1;
  const want = (n) => o.op === "new" ? ts.isNewExpression(n) : ts.isObjectLiteralExpression(n);
  const cand = [];
  // no line (the instruction had no location): the literals of the function of that name, when they agree
  const inFn = (n) => { const f = fnOf(n); return fnName(f) === o.fn || (o.fn === "<module_init>" && !f); };
  const visit = (n) => {
    if (want(n) && (o.line ? sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1 === o.line : inFn(n))) cand.push(n);
    ts.forEachChild(n, visit);
  };
  visit(sf);
  // no line: the literals whose first keys are the keys of the hidden class its objects have (when known)
  if (!o.line && o.keys && o.keys.length && o.op !== "new") {
    const byKeys = cand.filter((c) => { const ks = c.properties.map((p) => p.name ? p.name.getText().replace(/^['"]|['"]$/g, "") : "?"); return o.keys.every((k, i) => ks[i] === k); });
    if (byKeys.length) cand.splice(0, cand.length, ...byKeys);
  }
  if (!o.line && !cand.length && o.keys && o.keys.length && o.op !== "new") {
    // the location's file can be the inlining function's: search every file of the program for a literal with these keys
    for (const sf2 of program.getSourceFiles()) {
      if (isLibFile(sf2)) continue;
      const v2 = (n) => { if (ts.isObjectLiteralExpression(n)) { const ks = n.properties.map((p) => p.name ? p.name.getText().replace(/^['"]|['"]$/g, "") : "?"); if ((o.keys.length < 5 ? ks.length === o.keys.length : ks.length >= 5) && o.keys.every((k, i) => ks[i] === k)) cand.push(n); } ts.forEachChild(n, v2); };
      v2(sf2);
    }
  }
  if (!o.line && cand.length > 1 && o.op !== "new") {
    const ks = new Set(cand.map((c) => { const t = checker.getContextualType(c); return t ? typeInfo(t).key || typeInfo(t).kind : "none"; }));
    if (ks.size > 1) { ans.orgs[o.id] = { err: "no position; " + cand.length + " literals in " + o.fn + " disagree" }; continue; }
  }
  if (!cand.length) { ans.orgs[o.id] = { err: "no " + o.op + " on the line" }; continue; }
  // the literal at or after the position the census gave (it is often the enclosing call's), else the first
  let n = cand.find((c) => c.getStart(sf) >= pos) || cand[0];
  if (o.op === "new") {
    const t = checker.getTypeAtLocation(n);
    ans.orgs[o.id] = { n: cand.length, expr: n.getText().slice(0, 60), type: typeInfo(t) };
  } else {
    const ct = checker.getContextualType(n);
    const hasSpread = n.properties.some((p) => ts.isSpreadAssignment(p));
    ans.orgs[o.id] = { n: cand.length, expr: n.getText().replace(/\s+/g, " ").slice(0, 60), spread: hasSpread, ctx: ct ? typeInfo(ct) : null, self: typeInfo(checker.getTypeAtLocation(n)), fn: fnName(fnOf(n)) };
  }
}
process.stdout.write(JSON.stringify(ans));
