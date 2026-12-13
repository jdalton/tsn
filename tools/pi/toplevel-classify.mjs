// Classify every module's top level statically (docs/REPORT-v2pi.md §20), with generic syntactic rules:
//   A  pure definitions: imports, function / class declarations (no static initializer or decorator that runs code),
//      types, and bindings initialized with literals, function / arrow / class expressions, reads of identifiers and
//      their properties, object / array / template literals of such values
//   B  allocates or calls, but writes only the module's own bindings: a binding initialized with a call / `new` /
//      tagged template; an assignment to an own top-level binding or to a property of one; `exports.x = …`,
//      `module.exports = …`, Object.defineProperty(exports, …) (the module's own exports); an enum
//   C  observable side effects: any other top-level expression statement (a call whose result is dropped, an assignment
//      to a global or to an imported object), and statements (if / for / try / blocks) containing one
// `require("x")` with a literal is an import. Run with cwd = pi-mono (typescript comes from there):
//   node toplevel-classify.mjs <file with one module path per line>   → TSV: path class first-reason sideeffect-imports
import { createRequire } from "node:module";
import fs from "node:fs";
// TSJS: a typescript/lib/typescript.js with the JS API (TypeScript 7 is native: no createSourceFile)
let ts = createRequire(process.cwd() + "/package.json")(process.env.TSJS || "typescript");
if (!ts.createSourceFile) throw new Error("typescript without the JS API (set TSJS to a typescript/lib/typescript.js of TypeScript <= 6)");

const files = fs.readFileSync(process.argv[2], "utf8").split("\n").filter(Boolean);
const P = ts.SyntaxKind;

function isRequire(e) {
  return e && ts.isCallExpression(e) && ts.isIdentifier(e.expression) && e.expression.text === "require" && e.arguments.length === 1 && ts.isStringLiteralLike(e.arguments[0]);
}
// a pure expression: no call, no new, no assignment, no await / yield / delete
function pure(e) {
  if (!e) return true;
  if (isRequire(e)) return true;
  switch (e.kind) {
    case P.NumericLiteral: case P.StringLiteral: case P.BigIntLiteral: case P.NoSubstitutionTemplateLiteral: case P.RegularExpressionLiteral:
    case P.TrueKeyword: case P.FalseKeyword: case P.NullKeyword: case P.ThisKeyword: case P.Identifier: case P.UndefinedKeyword:
    case P.FunctionExpression: case P.ArrowFunction:
      return true;
    case P.ClassExpression: return pureClass(e);
    case P.ParenthesizedExpression: case P.AsExpression: case P.TypeAssertionExpression: case P.NonNullExpression: case P.SatisfiesExpression:
      return pure(e.expression);
    case P.PropertyAccessExpression: return pure(e.expression);
    case P.ElementAccessExpression: return pure(e.expression) && pure(e.argumentExpression);
    case P.TypeOfExpression: case P.VoidExpression: return pure(e.expression);
    case P.PrefixUnaryExpression: return e.operator !== P.PlusPlusToken && e.operator !== P.MinusMinusToken && pure(e.operand);
    case P.BinaryExpression: {
      const op = e.operatorToken.kind;
      if (op >= P.FirstAssignment && op <= P.LastAssignment) return false;
      return pure(e.left) && pure(e.right);
    }
    case P.ConditionalExpression: return pure(e.condition) && pure(e.whenTrue) && pure(e.whenFalse);
    case P.TemplateExpression: return e.templateSpans.every((s) => pure(s.expression));
    case P.ArrayLiteralExpression: return e.elements.every((x) => (ts.isSpreadElement(x) ? pure(x.expression) : x.kind === P.OmittedExpression || pure(x)));
    case P.ObjectLiteralExpression:
      return e.properties.every((p) => {
        if (ts.isPropertyAssignment(p)) return (!ts.isComputedPropertyName(p.name) || pure(p.name.expression)) && pure(p.initializer);
        if (ts.isShorthandPropertyAssignment(p)) return true;
        if (ts.isSpreadAssignment(p)) return pure(p.expression);
        return true; // methods, accessors
      });
    default:
      return false;
  }
}
function pureClass(c) {
  if (ts.getDecorators?.(c)?.length) return false;
  for (const h of c.heritageClauses ?? []) for (const t of h.types) if (!pure(t.expression)) return false;
  for (const m of c.members) {
    if (ts.getDecorators?.(m)?.length) return false;
    if (m.name && ts.isComputedPropertyName(m.name) && !pure(m.name.expression)) return false;
    if (ts.isClassStaticBlockDeclaration(m)) return false;
    const st = m.modifiers?.some((x) => x.kind === P.StaticKeyword);
    if (st && ts.isPropertyDeclaration(m) && m.initializer && !pure(m.initializer)) return false;
  }
  return true;
}
function rootName(e) {
  while (e && (ts.isPropertyAccessExpression(e) || ts.isElementAccessExpression(e) || ts.isParenthesizedExpression(e) || ts.isNonNullExpression(e))) e = e.expression;
  return e && ts.isIdentifier(e) ? e.text : null;
}

function classify(path) {
  let text;
  try { text = fs.readFileSync(path, "utf8"); } catch { return { cls: "?", why: "unreadable", side: [] }; }
  const sf = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, /\.[cm]?tsx?$/.test(path) ? ts.ScriptKind.TS : ts.ScriptKind.JS);
  const own = new Set(["exports", "module"]);
  const side = [];
  for (const s of sf.statements) {
    if (ts.isVariableStatement(s)) for (const d of s.declarationList.declarations) for (const n of names(d.name)) own.add(n);
    else if ((ts.isFunctionDeclaration(s) || ts.isClassDeclaration(s) || ts.isEnumDeclaration(s)) && s.name) own.add(s.name.text);
    else if (ts.isImportDeclaration(s) && !s.importClause) side.push(s.moduleSpecifier.text);
    else if (ts.isExpressionStatement(s) && isRequire(s.expression)) side.push(s.expression.arguments[0].text);
  }
  let cls = "A", why = "";
  const up = (c, w) => { if (c > cls) { cls = c; why = w; } };
  const line = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const ownWrite = (target) => { const r = rootName(target); return r !== null && own.has(r); };
  function stmt(s) {
    switch (s.kind) {
      case P.ImportDeclaration: case P.ImportEqualsDeclaration: case P.ExportDeclaration: case P.InterfaceDeclaration: case P.TypeAliasDeclaration:
      case P.FunctionDeclaration: case P.EmptyStatement: case P.ModuleDeclaration:
        return;
      case P.ExportAssignment: if (!pure(s.expression)) up("B", `export default <call> :${line(s)}`); return;
      case P.EnumDeclaration: if (!s.modifiers?.some((m) => m.kind === P.ConstKeyword || m.kind === P.DeclareKeyword)) up("B", `enum :${line(s)}`); return;
      case P.ClassDeclaration: if (!pureClass(s)) up("B", `class with code at definition :${line(s)}`); return;
      case P.VariableStatement:
        if (s.modifiers?.some((m) => m.kind === P.DeclareKeyword)) return;
        for (const d of s.declarationList.declarations) if (!pure(d.initializer)) up("B", `binding = <call/new> :${line(d)}`);
        return;
      case P.ExpressionStatement: {
        const e = s.expression;
        if (ts.isStringLiteral(e)) return; // directives
        if (isRequire(e)) return; // a side-effect import (listed)
        if (ts.isBinaryExpression(e) && e.operatorToken.kind >= P.FirstAssignment && e.operatorToken.kind <= P.LastAssignment) {
          if (ownWrite(e.left)) { if (!pure(e.right) || e.left.kind !== P.Identifier) up("B", `own binding assigned :${line(s)}`); return; }
          up("C", `assigns ${e.left.getText(sf).slice(0, 40)} :${line(s)}`); return;
        }
        if (ts.isCallExpression(e) && ts.isPropertyAccessExpression(e.expression) && e.expression.getText(sf) === "Object.defineProperty" && e.arguments[0] && ownWrite(e.arguments[0])) {
          up("B", `defineProperty on own :${line(s)}`); return;
        }
        if (ts.isPrefixUnaryExpression(e) || ts.isPostfixUnaryExpression(e)) { if (ownWrite(e.operand)) { up("B", `own ++ :${line(s)}`); return; } }
        if (pure(e)) return;
        up("C", `${e.getText(sf).replace(/\s+/g, " ").slice(0, 60)} :${line(s)}`);
        return;
      }
      default:
        // if / for / while / try / block / labeled / switch / throw at top level
        let bad = false;
        s.forEachChild(function walk(n) {
          if (bad) return;
          if (ts.isFunctionLike(n) || ts.isClassLike(n)) return;
          if (ts.isCallExpression(n) || ts.isNewExpression(n) || ts.isThrowStatement(n) || ts.isDeleteExpression(n)) {
            if (!isRequire(n)) bad = true;
          }
          if (ts.isBinaryExpression(n) && n.operatorToken.kind >= P.FirstAssignment && n.operatorToken.kind <= P.LastAssignment && !ownWrite(n.left)) bad = true;
          n.forEachChild(walk);
        });
        up(bad ? "C" : "B", `${P[s.kind]} :${line(s)}`);
    }
  }
  for (const s of sf.statements) stmt(s);
  return { cls, why, side };
}
function names(b) {
  if (ts.isIdentifier(b)) return [b.text];
  const out = [];
  for (const e of b.elements ?? []) if (e.name) out.push(...names(e.name));
  return out;
}
for (const f of files) {
  const r = classify(f);
  console.log([f, r.cls, r.why.replace(/\t/g, " "), r.side.join(",")].join("\t"));
}
