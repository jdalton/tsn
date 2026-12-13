//! Collect mode: a census of the built-in API gaps the program's source shows statically — members it reads of a
//! built-in module (namespace / default import, `require()` result, `fs.promises`), named imports / destructured
//! requires of exports lib/node does not have, and static members of the library-implemented globals
//! (nodelib::GLOBALS: `process.x`, `Buffer.x`), and globals nothing provides (`Blob`). Not a refusal: such a read is `undefined` at run time, which the
//! program may well test for; the table ("missing built-in members", name × count × first site) tells the lib
//! owner what to add, all at once.
//!
//! The member set of a module is its export names plus the properties of the type of its default export; of a
//! global, the properties of the type of its implementing export. A module or global whose type is `any` or has
//! no properties is not judged. Shadowing is honoured: a name is followed through its checker symbol.
use super::nodelib::{self, Lib, GLOBALS};
use rustc_hash::{FxHashMap, FxHashSet};
use tsrs_ast::{Kind, Node, SourceFile, Symbol};
use tsrs_core::P;
use tsrs_checker::{Checker, TypeFlags};

/// What an expression is, as far as the census cares.
#[derive(Clone)]
enum Origin {
    /// a built-in module's namespace / default export / require() result (the nodelib key: "fs", "fs/promises")
    Module(String),
    /// a library-implemented global (GLOBALS name)
    Global(&'static str),
}

struct Census<'a> {
    c: &'a mut Checker,
    lib: &'a Lib,
    members: FxHashMap<String, Option<FxHashSet<String>>>,
    /// "util.debuglog" → (count, first site)
    gaps: FxHashMap<String, (usize, String)>,
    file: P<SourceFile>,
}

/// Names every object has (Object.prototype, Function.prototype): never a gap.
const ALWAYS: &[&str] = &["constructor", "toString", "toLocaleString", "valueOf", "hasOwnProperty", "isPrototypeOf", "propertyIsEnumerable", "__proto__", "call", "apply", "bind", "name", "length", "prototype"];

fn props_of(c: &mut Checker, s: P<Symbol>, out: &mut FxHashSet<String>) -> bool {
    let s = if s.flags().intersects(tsrs_ast::SymbolFlags::Alias) { c.get_aliased_symbol(s) } else { s };
    let t = c.get_type_of_symbol_exported(s);
    if t.flags().intersects(TypeFlags::Any | TypeFlags::Unknown) || c.get_index_infos_of_type_exported(t).iter().next().is_some() {
        return false;
    }
    let ps = c.get_properties_of_type_exported(t);
    for p in ps {
        out.insert(p.name().to_string());
    }
    !ps.is_empty()
}

impl Census<'_> {
    /// Whether name `n` (an import specifier's, a property access's) is only a type in the program's view
    /// (@types/node: `import { SpawnOptions } from "child_process"`): not a run-time member, never a gap.
    /// Also true when the program's view does not know the name at all: a feature probe Node has no answer to either
    /// (`process.browser`, `process.type` in the debug package), not a gap of lib.
    fn type_only(&mut self, n: P<Node>) -> bool {
        let Some(s) = self.c.get_symbol_at_location_exported(n) else { return true };
        let s = if s.flags().intersects(tsrs_ast::SymbolFlags::Alias) { self.c.get_aliased_symbol(s) } else { s };
        !s.flags().intersects(tsrs_ast::SymbolFlags::Value)
    }

    fn module_members(&mut self, key: &str) -> Option<&FxHashSet<String>> {
        if !self.members.contains_key(key) {
            let set = (|| {
                let f = *self.lib.files.get(key)?;
                let m = self.c.get_symbol_of_node_exported(f.as_node())?;
                let mut set: FxHashSet<String> = self.c.get_exports_of_module_exported(m).iter().map(|s| s.name().to_string()).collect();
                // a default export whose type does not list its members (`any`, a `Record`, members defined at run
                // time: zlib's legacy constants) leaves the module unjudged
                if let Some(d) = self.c.try_get_member_in_module_exports("default", m)
                    && !props_of(self.c, d, &mut set)
                {
                    return None;
                }
                Some(set)
            })();
            self.members.insert(key.to_string(), set);
        }
        self.members.get(key).unwrap().as_ref()
    }

    fn global_members(&mut self, g: &'static str) -> Option<&FxHashSet<String>> {
        let key = format!("global {g}");
        if !self.members.contains_key(&key) {
            let set = (|| {
                let &(_, m, x) = GLOBALS.iter().find(|e| e.0 == g)?;
                let f = *self.lib.files.get(m)?;
                let ms = self.c.get_symbol_of_node_exported(f.as_node())?;
                let s = self.c.try_get_member_in_module_exports(x, ms)?;
                let mut set = FxHashSet::default();
                props_of(self.c, s, &mut set).then_some(set)
            })();
            self.members.insert(key.clone(), set);
        }
        self.members.get(&key).unwrap().as_ref()
    }

    fn builtin_key(&self, spec: &str) -> Option<String> {
        let b = nodelib::builtin_name(spec)?;
        self.lib.files.contains_key(b).then(|| b.to_string())
    }

    fn record(&mut self, name: String, at: P<Node>) {
        let (line, col) = super::hir::line_col(self.file.text(), at.pos().source_offset().unwrap_or(0) as usize);
        let site = format!("{}:{line}:{col}", self.file.file_name());
        self.gaps.entry(name).or_insert((0, site)).0 += 1;
    }

    /// A member `name` of `o` read at `at`: a gap when the member set is known and lacks it.
    fn check(&mut self, o: &Origin, name: &str, at: P<Node>) {
        if ALWAYS.contains(&name) {
            return;
        }
        let (label, known) = match o {
            Origin::Module(k) => (k.clone(), self.module_members(k).map(|s| s.contains(name))),
            Origin::Global(g) => (g.to_string(), self.global_members(g).map(|s| s.contains(name))),
        };
        if known == Some(false) {
            self.record(format!("{label}.{name}"), at);
        }
    }

    /// The `require("lit")` of a built-in module, through parentheses.
    fn required(&self, mut n: P<Node>) -> Option<String> {
        while n.kind() == Kind::ParenthesizedExpression {
            n = n.expression()?;
        }
        let s = super::npm::require_spec(n)?;
        self.builtin_key(s.text())
    }

    fn origin(&mut self, n: P<Node>) -> Option<Origin> {
        match n.kind() {
            Kind::ParenthesizedExpression => self.origin(n.expression()?),
            Kind::CallExpression => self.required(n).map(Origin::Module),
            Kind::PropertyAccessExpression => {
                // `fs.promises` / `require("dns").promises`: the `<m>/promises` module
                let pa = n.as_property_access_expression();
                if pa.name.text() != "promises" {
                    return None;
                }
                let Origin::Module(k) = self.origin(pa.expression)? else { return None };
                self.builtin_key(&format!("{k}/promises")).map(Origin::Module)
            }
            Kind::Identifier => {
                let Some(sym) = self.c.get_symbol_at_location_exported(n) else {
                    return GLOBALS.iter().find(|g| g.0 == n.text()).map(|g| Origin::Global(g.0));
                };
                let decls = sym.declarations();
                if decls.iter().any(|&d| tsrs_ast::get_source_file_of_node(d).is_some_and(|f| f.is_declaration_file())) {
                    return GLOBALS.iter().find(|g| g.0 == n.text()).map(|g| Origin::Global(g.0));
                }
                let &d = decls.first()?;
                match d.kind() {
                    Kind::ImportClause | Kind::NamespaceImport => {
                        let spec = nodelib::alias_module_spec(d)?;
                        self.builtin_key(spec.text()).map(Origin::Module)
                    }
                    Kind::ImportSpecifier => {
                        let spec = nodelib::alias_module_spec(d)?;
                        let k = self.builtin_key(spec.text())?;
                        let imported = d.property_name().or(d.name())?.text().to_string();
                        match imported.as_str() {
                            "default" => Some(Origin::Module(k)),
                            "promises" => self.builtin_key(&format!("{k}/promises")).map(Origin::Module),
                            _ => None,
                        }
                    }
                    Kind::ImportEqualsDeclaration => {
                        let r = d.as_import_equals_declaration().module_reference;
                        if r.kind() != Kind::ExternalModuleReference {
                            return None;
                        }
                        let e = r.expression()?;
                        self.builtin_key(e.text()).map(Origin::Module)
                    }
                    Kind::VariableDeclaration => {
                        let name = d.name()?;
                        if name.kind() != Kind::Identifier || !matches!(d.parent().map(|p| p.flags().intersects(tsrs_ast::NodeFlags::Const)), Some(true)) {
                            return None;
                        }
                        let init = d.initializer()?;
                        self.required(init).map(Origin::Module)
                    }
                    _ => None,
                }
            }
            _ => None,
        }
    }

    /// A free name that resolves to a global of the program's view (lib.*.d.ts, @types/node) as a value, which neither
    /// the runtime (globals.rs) nor a lib module (nodelib::GLOBALS) provides: a ReferenceError at run time
    /// (pi: undici's webidl reads `Blob` at module init). Listed as "global <name>".
    fn missing_global(&mut self, n: P<Node>) -> bool {
        let name = n.text();
        if super::globals::is_global(name)
            || GLOBALS.iter().any(|g| g.0 == name)
            || matches!(name, "require" | "module" | "exports" | "__dirname" | "__filename" | "arguments")
        {
            return false;
        }
        let Some(sym) = self.c.get_symbol_at_location_exported(n) else { return false };
        if !sym.flags().intersects(tsrs_ast::SymbolFlags::Value) || sym.declarations().is_empty() {
            return false;
        }
        // (declared, among others, by the standard library or @types/node: not a host's own global such as AWS Lambda's
        // `awslambda`)
        let std = |f: P<SourceFile>| {
            let name = f.file_name();
            f.is_declaration_file() && (name.contains("/@types/node/") || name.rsplit('/').next().is_some_and(|b| b.starts_with("lib.")))
        };
        if !sym.declarations().iter().all(|&d| tsrs_ast::get_source_file_of_node(d).is_some_and(|f| f.is_declaration_file()))
            || !sym.declarations().iter().any(|&d| tsrs_ast::get_source_file_of_node(d).is_some_and(std))
        {
            return false;
        }
        let Some(g) = self.c.get_global_symbol_exported(name, tsrs_ast::SymbolFlags::Value, None) else { return false };
        self.c.get_merged_symbol_exported(g) == self.c.get_merged_symbol_exported(sym)
    }

    fn walk(&mut self, n: P<Node>) {
        // (types: no run-time reads)
        if tsrs_ast::is_type_node(n) || matches!(n.kind(), Kind::InterfaceDeclaration | Kind::TypeAliasDeclaration) {
            return;
        }
        match n.kind() {
            Kind::Identifier => {
                if !tsrs_ast::is_part_of_type_node(n) && self.missing_global(n) {
                    self.record(format!("global {}", n.text()), n);
                }
            }
            Kind::PropertyAccessExpression => {
                let pa = n.as_property_access_expression();
                let write = n.parent().is_some_and(|p| p.kind() == Kind::BinaryExpression && p.as_binary_expression().left == n && p.as_binary_expression().operator_token.kind() == Kind::EqualsToken);
                if pa.name.kind() == Kind::Identifier && !write
                    && let Some(o) = self.origin(pa.expression)
                    && !self.type_only(pa.name)
                {
                    self.check(&o, pa.name.text(), n);
                }
            }
            Kind::ImportDeclaration => {
                let id = n.as_import_declaration();
                if let Some(k) = self.builtin_key(id.module_specifier().text())
                    && let Some(cl) = id.import_clause()
                    && let Some(nb) = cl.as_import_clause().named_bindings()
                    && nb.kind() == Kind::NamedImports
                    && !cl.is_type_only()
                {
                    for &e in nb.elements() {
                        let Some(x) = e.property_name().or(e.name()) else { continue };
                        if e.as_import_specifier().is_type_only() || e.name().is_some_and(|l| self.type_only(l)) {
                            continue;
                        }
                        if x.text() != "default" {
                            self.check(&Origin::Module(k.clone()), x.text(), e);
                        }
                    }
                }
            }
            Kind::VariableDeclaration => {
                // `const { a, b: c } = require("util")`
                if let Some(name) = n.name()
                    && name.kind() == Kind::ObjectBindingPattern
                    && let Some(init) = n.initializer()
                    && let Some(o) = self.origin(init)
                {
                    for &e in name.elements() {
                        if e.as_binding_element().dot_dot_dot_token().is_some() {
                            continue;
                        }
                        let Some(x) = e.property_name().or(e.name()) else { continue };
                        if x.kind() == Kind::Identifier {
                            self.check(&o, x.text(), e);
                        }
                    }
                }
            }
            _ => {}
        }
        n.for_each_child(&mut |ch| {
            self.walk(ch);
            false
        });
    }
}

/// The census over the program's own files (not lib/node), as the "missing built-in members" table; None when
/// nothing is missing.
pub fn census(c: &mut Checker, lib: &Lib, files: &[P<SourceFile>]) -> Option<String> {
    let mut cs = Census { c, lib, members: FxHashMap::default(), gaps: FxHashMap::default(), file: *files.first()? };
    for &f in files {
        if f.is_declaration_file() || nodelib::is_lib_file(f) {
            continue;
        }
        cs.file = f;
        cs.walk(f.as_node());
    }
    if cs.gaps.is_empty() {
        return None;
    }
    let mut t: Vec<(String, (usize, String))> = cs.gaps.into_iter().collect();
    t.sort_by(|a, b| b.1 .0.cmp(&a.1 .0).then(a.0.cmp(&b.0)));
    let mut out = format!("{} missing built-in members (collect mode; read as undefined at run time, not refused)\n", t.len());
    for (name, (n, site)) in t {
        out.push_str(&format!("{n:6}  {name}  {site}\n"));
    }
    Some(out)
}
