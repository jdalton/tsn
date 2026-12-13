// escodegen: generate JavaScript source from generated ESTree ASTs (expressions with precedence, statements, functions,
// classes, template literals, object patterns) in pretty and compact formats.
import escodegen from "escodegen";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const idn = (n: string): any => ({ type: "Identifier", name: n }), lit = (v: any): any => ({ type: "Literal", value: v });
const bin = ["+", "-", "*", "/", "%", "**", "<<", ">>>", "&", "|", "^", "==", "!==", "<", ">=", "in", "instanceof"], logical = ["&&", "||", "??"], un = ["-", "+", "!", "~", "typeof", "void"];
function ex(d: number): any {
  switch (rnd(d > 4 ? 4 : 16)) {
    case 0: return lit(rnd(1000) / 4); case 1: return idn(word()); case 2: return lit(word() + "\n'\"" + word()); case 3: return lit(rnd(3) == 0 ? null : rnd(2) == 0);
    case 4: return { type: "BinaryExpression", operator: bin[rnd(bin.length)], left: ex(d + 1), right: ex(d + 1) };
    case 5: return { type: "LogicalExpression", operator: logical[rnd(3)], left: ex(d + 1), right: ex(d + 1) };
    case 6: return { type: "UnaryExpression", operator: un[rnd(un.length)], prefix: true, argument: ex(d + 1) };
    case 7: return { type: "CallExpression", callee: rnd(2) ? idn(word()) : { type: "MemberExpression", object: ex(d + 1), property: idn(word()), computed: false }, arguments: [ex(d + 1), ex(d + 1)].slice(rnd(3)) };
    case 8: return { type: "ConditionalExpression", test: ex(d + 1), consequent: ex(d + 1), alternate: ex(d + 1) };
    case 9: return { type: "ArrayExpression", elements: [ex(d + 1), { type: "SpreadElement", argument: ex(d + 1) }, ex(d + 1)].slice(rnd(3)) };
    case 10: return { type: "ObjectExpression", properties: [0, 1, 2].slice(rnd(3)).map(k => ({ type: "Property", key: k == 1 ? lit(word() + "-k") : idn(word()), computed: false, value: ex(d + 1), kind: "init", method: false, shorthand: false })) };
    case 11: return { type: "ArrowFunctionExpression", params: [idn("a"), { type: "AssignmentPattern", left: idn("b"), right: ex(d + 2) }], body: rnd(2) ? ex(d + 1) : block(d + 1), expression: false, async: rnd(4) == 0 };
    case 12: return { type: "AssignmentExpression", operator: ["=", "+=", "??=", ">>="][rnd(4)], left: { type: "MemberExpression", object: idn(word()), property: ex(d + 1), computed: true }, right: ex(d + 1) };
    case 13: return { type: "TemplateLiteral", quasis: [{ type: "TemplateElement", value: { raw: word() + " ", cooked: "" }, tail: false }, { type: "TemplateElement", value: { raw: " " + word(), cooked: "" }, tail: true }], expressions: [ex(d + 1)] };
    case 14: return { type: "NewExpression", callee: idn("Thing"), arguments: [ex(d + 1)] };
    default: return { type: "SequenceExpression", expressions: [{ type: "UpdateExpression", operator: "++", prefix: rnd(2) == 0, argument: idn(word()) }, { type: "AwaitExpression", argument: ex(d + 1) }] };
  }
}
function block(d: number): any { const b: any[] = []; const n = 1 + rnd(4); for (let i = 0; i < n; i++) b.push(st(d + 1)); return { type: "BlockStatement", body: b }; }
function st(d: number): any {
  switch (rnd(d > 3 ? 3 : 11)) {
    case 0: return { type: "ExpressionStatement", expression: ex(d) };
    case 1: return { type: "VariableDeclaration", kind: ["const", "let", "var"][rnd(3)], declarations: [{ type: "VariableDeclarator", id: rnd(3) ? idn(word()) : { type: "ObjectPattern", properties: [{ type: "Property", key: idn("x"), value: idn("x"), kind: "init", shorthand: true, computed: false, method: false }, { type: "RestElement", argument: idn("rest") }] }, init: ex(d) }] };
    case 2: return { type: "ReturnStatement", argument: rnd(4) ? ex(d) : null };
    case 3: return { type: "IfStatement", test: ex(d + 1), consequent: block(d), alternate: rnd(2) ? (rnd(2) ? block(d) : st(d + 1)) : null };
    case 4: return { type: "ForStatement", init: { type: "VariableDeclaration", kind: "let", declarations: [{ type: "VariableDeclarator", id: idn("i"), init: lit(0) }] }, test: { type: "BinaryExpression", operator: "<", left: idn("i"), right: ex(d + 2) }, update: { type: "UpdateExpression", operator: "++", prefix: false, argument: idn("i") }, body: block(d) };
    case 5: return { type: "ForOfStatement", left: { type: "VariableDeclaration", kind: "const", declarations: [{ type: "VariableDeclarator", id: idn(word()), init: null }] }, right: ex(d + 1), body: block(d), await: false };
    case 6: return { type: "WhileStatement", test: ex(d + 1), body: rnd(2) ? block(d) : { type: "BreakStatement", label: null } };
    case 7: return { type: "TryStatement", block: block(d), handler: { type: "CatchClause", param: idn("e"), body: block(d) }, finalizer: rnd(2) ? block(d) : null };
    case 8: return { type: "SwitchStatement", discriminant: ex(d + 1), cases: [{ type: "SwitchCase", test: lit(1), consequent: [st(d + 1), { type: "BreakStatement", label: null }] }, { type: "SwitchCase", test: null, consequent: [st(d + 1)] }] };
    case 9: return { type: "FunctionDeclaration", id: idn("f" + rnd(99)), params: [idn("p"), { type: "RestElement", argument: idn("more") }], body: block(d), generator: rnd(5) == 0, async: false };
    default: return { type: "ThrowStatement", argument: { type: "NewExpression", callee: idn("Error"), arguments: [ex(d + 2)] } };
  }
}
function cls(i: number): any { return { type: "ClassDeclaration", id: idn("C" + i), superClass: rnd(2) ? idn("Base") : null, body: { type: "ClassBody", body: [0, 1, 2].map(k => ({ type: "MethodDefinition", key: idn(k == 0 ? "constructor" : word() + k), computed: false, static: k == 2, kind: k == 0 ? "constructor" : k == 1 ? "get" : "method", value: { type: "FunctionExpression", id: null, params: k == 1 ? [] : [idn("v")], body: block(2), generator: false, async: false } })) } }; }
const opts: any[] = [undefined, { format: { compact: true, semicolons: false } }, { format: { indent: { style: "\t" }, quotes: "double", parentheses: false }, comment: false }, { format: { renumber: true, hexadecimal: true, escapeless: true, newline: "\r\n" } }];
let h = 111, bytes = 0;
for (let i = 0; i < 2500; i++) { const body: any[] = [cls(i)]; const n = 2 + rnd(6); for (let k = 0; k < n; k++) body.push(st(0)); const out = escodegen.generate({ type: "Program", body, sourceType: "script" }, opts[i % 4]); bytes += out.length; h = hash(h, out); }
console.log("bytes", bytes, "hash", h, escodegen.generate(ex(9)).length > 0);
