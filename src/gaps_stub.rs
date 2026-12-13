//! Collect mode, third table: the program's reads of built-in members whose lib implementation is a "not supported
//! yet" stub — a call to `__tsn2_unsupported` in the member's own body, either as one of its top-level statements
//! ("always": the member throws TsnUnsupportedError whenever it runs) or under a condition ("if": only with some
//! arguments / options). Found statically, so the next run-time stops of a program show before it runs.
//!
//! lib side: every function-like with such a call, keyed by its container and name — a class member by
//! (class name, member name; "constructor"), a module-level function by (module key, function name).
//! Program side: each property access / identifier of the program's own files whose checker symbol is declared by
//! @types/node, keyed the same way from the declaration: (class / interface name, member) or (module name, function).
//! A match counts the site. Names are compared, not declarations (the program's view is @types/node, lib is a separate
//! implementation): two classes of one name in different modules share a key, an over-approximation only.
use super::nodelib::{self, Lib};
use rustc_hash::FxHashMap;
use tsrs_ast::{Kind, Node, SourceFile};
use tsrs_checker::Checker;
use tsrs_core::P;

#[derive(Clone)]
struct Stub {
    always: bool,
    what: String,
}

fn is_fn_like(k: Kind) -> bool {
    matches!(k, Kind::FunctionDeclaration | Kind::FunctionExpression | Kind::ArrowFunction | Kind::MethodDeclaration | Kind::Constructor | Kind::GetAccessor | Kind::SetAccessor)
}

fn name_text(n: Option<P<Node>>) -> Option<String> {
    let n = n?;
    match n.kind() {
        Kind::Identifier | Kind::PrivateIdentifier => Some(n.text().to_string()),
        Kind::StringLiteral | Kind::NoSubstitutionTemplateLiteral => Some(n.text().to_string()),
        _ => None,
    }
}

/// The stub key of function-like `f` of lib module `module`: (container, member).
fn lib_key(f: P<Node>, module: &str) -> Option<(String, String)> {
    let member = match f.kind() {
        Kind::Constructor => "constructor".to_string(),
        _ => name_text(f.name())?,
    };
    let p = f.parent()?;
    match p.kind() {
        Kind::ClassDeclaration | Kind::ClassExpression => Some((name_text(p.name())?, member)),
        Kind::SourceFile if f.kind() == Kind::FunctionDeclaration => Some((module.to_string(), member)),
        _ => None,
    }
}

/// The stubs of the lib files of the program.
fn collect(lib: &Lib, files: &[P<SourceFile>]) -> FxHashMap<(String, String), Stub> {
    let key_of: FxHashMap<String, String> = lib.files.iter().map(|(k, f)| (f.file_name().to_string(), k.clone())).collect();
    let mut out: FxHashMap<(String, String), Stub> = FxHashMap::default();
    for &f in files {
        if !nodelib::is_lib_file(f) {
            continue;
        }
        let module = key_of.get(f.file_name()).cloned().unwrap_or_default();
        let file = f;
        let mut calls = Vec::new();
        fn find(n: P<Node>, out: &mut Vec<P<Node>>) {
            if n.kind() == Kind::CallExpression {
                let e = n.as_call_expression().expression;
                if e.kind() == Kind::Identifier && e.text() == "__tsn2_unsupported" {
                    out.push(n);
                }
            }
            n.for_each_child(&mut |c| {
                find(c, out);
                false
            });
        }
        find(f.as_node(), &mut calls);
        for call in calls {
            // the enclosing function-like, and whether the call is a statement of its body itself
            let mut x = call;
            let mut stmt = None;
            let f = loop {
                let Some(p) = x.parent() else { break None };
                if matches!(x.kind(), Kind::ExpressionStatement | Kind::ReturnStatement) && stmt.is_none() {
                    stmt = Some(x);
                }
                if is_fn_like(p.kind()) {
                    break Some(p);
                }
                x = p;
            };
            let Some(func) = f else { continue };
            let Some(key) = lib_key(func, &module) else { continue };
            let always = stmt.is_some_and(|s| s.parent().is_some_and(|b| b.kind() == Kind::Block && func.body() == Some(b)));
            let what = call.as_call_expression().arguments.nodes().first().map(|&a| super::hir::node_text(file.text(), a).trim().to_string()).unwrap_or_default();
            let e = out.entry(key).or_insert(Stub { always, what: what.clone() });
            if always && !e.always {
                *e = Stub { always, what };
            }
        }
    }
    out
}

/// The key of a declaration of @types/node, as lib_key: (class / interface, member) or (module, function).
fn types_key(d: P<Node>) -> Option<(String, String)> {
    let member = match d.kind() {
        Kind::Constructor | Kind::ConstructSignature => "constructor".to_string(),
        _ => name_text(d.name())?,
    };
    let p = d.parent()?;
    match p.kind() {
        Kind::ClassDeclaration | Kind::InterfaceDeclaration => Some((name_text(p.name())?, member)),
        Kind::ModuleBlock => {
            let m = p.parent()?;
            let name = name_text(m.name())?;
            let name = name.strip_prefix("node:").unwrap_or(&name).to_string();
            Some((name, member))
        }
        // `declare function x` inside `declare module "fs" { … }` written as a variable statement: `export const x`
        Kind::VariableDeclarationList => types_key_var(p, member),
        _ => None,
    }
}

fn types_key_var(list: P<Node>, member: String) -> Option<(String, String)> {
    let stmt = list.parent()?;
    let block = stmt.parent()?;
    if block.kind() != Kind::ModuleBlock {
        return None;
    }
    let name = name_text(block.parent()?.name())?;
    Some((name.strip_prefix("node:").unwrap_or(&name).to_string(), member))
}

/// The table, or None when the program reaches no stub.
pub fn census(c: &mut Checker, lib: &Lib, files: &[P<SourceFile>]) -> Option<String> {
    let stubs = collect(lib, files);
    if stubs.is_empty() {
        return None;
    }
    // (key) → (count, first site)
    let mut hits: FxHashMap<(String, String), (usize, String)> = FxHashMap::default();
    for &f in files {
        if f.is_declaration_file() || nodelib::is_lib_file(f) {
            continue;
        }
        let mut names = Vec::new();
        fn walk(n: P<Node>, out: &mut Vec<P<Node>>) {
            if tsrs_ast::is_type_node(n) || matches!(n.kind(), Kind::InterfaceDeclaration | Kind::TypeAliasDeclaration | Kind::ImportDeclaration) {
                return;
            }
            match n.kind() {
                Kind::PropertyAccessExpression => out.push(n.as_property_access_expression().name),
                // a called / constructed name (`glob(…)` of `import { glob } from "fs"`): only expression positions
                // reach the checker's symbol lookup
                Kind::CallExpression if n.as_call_expression().expression.kind() == Kind::Identifier => out.push(n.as_call_expression().expression),
                Kind::NewExpression if n.expression().is_some_and(|e| e.kind() == Kind::Identifier) => out.push(n.expression().unwrap()),
                _ => {}
            }
            n.for_each_child(&mut |c| {
                walk(c, out);
                false
            });
        }
        walk(f.as_node(), &mut names);
        for n in names {
            let Some(sym) = c.get_symbol_at_location_exported(n) else { continue };
            let sym = if sym.flags().intersects(tsrs_ast::SymbolFlags::Alias) { c.get_aliased_symbol(sym) } else { sym };
            let Some(key) = sym.declarations().iter().copied().find_map(|d| {
                let f = tsrs_ast::get_source_file_of_node(d)?;
                if !f.file_name().contains("/@types/node/") {
                    return None;
                }
                types_key(d).filter(|k| stubs.contains_key(k))
            }) else {
                continue;
            };
            let (line, col) = super::hir::line_col(f.text(), n.pos().source_offset().unwrap_or(0) as usize);
            hits.entry(key).or_insert((0, format!("{}:{line}:{col}", f.file_name()))).0 += 1;
        }
    }
    if hits.is_empty() {
        return None;
    }
    let mut t: Vec<((String, String), (usize, String))> = hits.into_iter().collect();
    t.sort_by(|a, b| stubs[&b.0].always.cmp(&stubs[&a.0].always).then(b.1 .0.cmp(&a.1 .0)).then(a.0.cmp(&b.0)));
    let mut out = format!("{} built-in members the program reads that are unsupported stubs in lib (collect mode; \"always\": the member throws TsnUnsupportedError whenever it runs, \"if\": with some arguments)\n", t.len());
    for ((cont, m), (n, site)) in t {
        let s = &stubs[&(cont.clone(), m.clone())];
        out.push_str(&format!("{n:6}  {:6}  {cont}.{m}  {}  {site}\n", if s.always { "always" } else { "if" }, s.what));
    }
    Some(out)
}
