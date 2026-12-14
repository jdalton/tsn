//! HIR: linking import bindings to the modules Node's resolution loads (src/npm.rs) — npm packages' JavaScript and
//! the relative imports inside it. Same mechanism as the built-in modules (hir_node.rs): a binding links to the
//! same-named export of the implementation module, never through the checker's symbol (which names the `.d.ts`).
//! A JavaScript module's exports are read from its syntax: local export declarations, `export { a as b }`, and
//! re-exports (`export … from`, `export *`) followed through Node's resolution.
use super::node::NodeBinding;
use super::*;
use crate::{nodelib, npm};

/// Lower's memo of JavaScript modules' exports by name (export_in).
#[derive(Default)]
pub struct ExportCache {
    done: rustc_hash::FxHashMap<(String, String), Option<NodeBinding>>,
    busy: rustc_hash::FxHashSet<(String, String)>,
    cycles: u32,
}

impl Lower<'_> {
    /// The implementation module of `spec` imported in the file of `at` (a built-in module, or a module Node's resolution
    /// loads); None when the checker's resolution decides (the user's own TypeScript modules). Err: Node's error.
    pub(super) fn link_module(&self, at: P<Node>, spec: &str) -> Option<Result<P<SourceFile>, String>> {
        if let Some(m) = self.node.module(spec) {
            return Some(m);
        }
        let from = tsrs_ast::get_source_file_of_node(at)?;
        match self.npm.module(from.file_name(), spec)? {
            Ok(t) => Some(t.source().ok_or_else(|| format!("v2: an import of the non-source module \"{spec}\" not supported yet"))),
            Err(e) => Some(Err(e)),
        }
    }

    /// `n` (an identifier) is an import binding whose own import names a module linked by export name (built-in or
    /// Node-resolved): the checker's view of it (a `.d.ts` module) says nothing about what it is.
    pub(super) fn is_linked_binding(&mut self, n: P<Node>) -> bool {
        if n.kind() != Kind::Identifier {
            return false;
        }
        let Some(sym) = self.c.get_symbol_at_location_exported(n) else { return false };
        if !sym.flags().intersects(tsrs_ast::SymbolFlags::Alias) {
            return false;
        }
        let Some(d) = node::alias_decl(sym) else { return false };
        nodelib::alias_module_spec(d).is_some_and(|spec| self.link_module(d, spec.text()).is_some())
    }

    /// Export `name` of implementation module `f` (built-in: the checker's view of the lib TypeScript module;
    /// JavaScript: its syntax). Ok(None): not exported.
    pub(super) fn export_of(&mut self, n: P<Node>, f: P<SourceFile>, name: &str) -> Res<Option<NodeBinding>> {
        self.export_in(n, f, name, 0)
    }

    fn js_export(&mut self, n: P<Node>, f: P<SourceFile>, name: &str, depth: u32) -> Res<Option<NodeBinding>> {
        if depth > 64 {
            return self.err(n, "a cycle of re-exports");
        }
        let has_mod = |s: P<Node>, k: Kind| s.modifiers().is_some_and(|m| m.nodes().iter().any(|x| x.kind() == k));
        let mut stars = Vec::new();
        for &s in f.as_node().statements() {
            match s.kind() {
                // (a JSDoc `@overload` is a body-less FunctionDeclaration the parser adds before the function: skipped)
                Kind::FunctionDeclaration | Kind::ClassDeclaration if has_mod(s, Kind::ExportKeyword) && !npm::jsdoc_signature(s) => {
                    let own = if has_mod(s, Kind::DefaultKeyword) { "default".to_string() } else { s.name().map(|x| x.text().to_string()).unwrap_or_default() };
                    if own == name {
                        return Ok(Some(NodeBinding::Decl(s)));
                    }
                }
                Kind::VariableStatement if has_mod(s, Kind::ExportKeyword) => {
                    for &d in s.as_variable_statement().declaration_list.as_variable_declaration_list().declarations.nodes() {
                        for b in pattern::binding_decls(d) {
                            if b.name().is_some_and(|x| x.text() == name) {
                                return Ok(Some(NodeBinding::Decl(b)));
                            }
                        }
                    }
                }
                Kind::ExportAssignment if name == "default" && !s.as_export_assignment().is_export_equals() => {
                    // `export default name`: the declaration name refers to (no module variable of its own, hir.rs)
                    return match s.expression() {
                        Some(x) if x.kind() == Kind::Identifier => self.js_local(n, f, x.text(), depth + 1),
                        _ => Ok(Some(NodeBinding::Decl(s))),
                    };
                }
                Kind::ExportDeclaration if !s.as_export_declaration().is_type_only() => {
                    let ed = s.as_export_declaration();
                    let spec = ed.module_specifier();
                    match ed.export_clause {
                        // export * from "m"
                        None => {
                            if let Some(m) = spec {
                                stars.push(m);
                            }
                        }
                        Some(c) if c.kind() == Kind::NamespaceExport => {
                            if c.name().is_some_and(|x| x.text() == name)
                                && let Some(m) = spec
                            {
                                return Ok(Some(NodeBinding::Namespace(self.js_target(n, f, m)?)));
                            }
                        }
                        Some(c) => {
                            for &e in c.elements() {
                                if e.name().is_none_or(|x| x.text() != name) {
                                    continue;
                                }
                                let local = e.property_name().or(e.name()).map(|x| x.text().to_string()).unwrap_or_default();
                                return match spec {
                                    Some(m) => {
                                        let t = self.js_target(n, f, m)?;
                                        self.export_in(n, t, &local, depth + 1)
                                    }
                                    None => self.js_local(n, f, &local, depth + 1),
                                };
                            }
                        }
                    }
                }
                _ => {}
            }
        }
        // `export *` never re-exports "default"
        if name != "default" {
            for m in stars {
                let t = self.js_target(n, f, m)?;
                if let Some(b) = self.export_in(n, t, name, depth + 1)? {
                    return Ok(Some(b));
                }
            }
        }
        Ok(None)
    }

    fn export_in(&mut self, n: P<Node>, t: P<SourceFile>, name: &str, depth: u32) -> Res<Option<NodeBinding>> {
        if self.npm.is_cjs(t) {
            Ok(self.cjs_export(t, name))
        } else if npm::is_js(t) {
            // memoized per (module, name): `export *` graphs share modules (diamonds), so an unmemoized search is
            // exponential; a module already being searched for the name is a star cycle (ResolveExport's resolveSet: null)
            let key = (t.file_name().to_string(), name.to_string());
            if let Some(r) = self.export_cache.done.get(&key) {
                return Ok(r.clone());
            }
            if !self.export_cache.busy.insert(key.clone()) {
                self.export_cache.cycles += 1;
                return Ok(None);
            }
            let cycles = self.export_cache.cycles;
            let r = self.js_export(n, t, name, depth);
            self.export_cache.busy.remove(&key);
            let r = r?;
            // (a miss that met a cycle depends on the search in progress: not cached)
            if r.is_some() || self.export_cache.cycles == cycles {
                self.export_cache.done.insert(key, r.clone());
            }
            Ok(r)
        } else if nodelib::is_lib_file(t) {
            Ok(self.node_export(t, name).map(NodeBinding::Decl))
        } else {
            self.ts_export(n, t, name, depth)
        }
    }

    /// Import / re-export declaration `d` names a user TypeScript module, and the checker resolved the binding to
    /// declaration-file symbol `target`: the module's export reached through `export * from` a package (ts_export).
    pub(super) fn ts_star_binding(&mut self, n: P<Node>, d: P<Node>, target: P<tsrs_ast::Symbol>) -> Res<Option<NodeBinding>> {
        let missing = target.declarations().first().is_some_and(|&x| {
            if tsrs_ast::get_source_file_of_node(x).is_some_and(|f| f.is_declaration_file()) {
                return true;
            }
            if x.kind() == Kind::SourceFile {
                return false;
            }
            let dfile = tsrs_ast::get_source_file_of_node(x).map(|f| f.file_name().to_string()).unwrap_or_default();
            let id = decl_id(&dfile, x);
            !self.module_vars.contains(&id) && !self.module_funcs.contains(&id)
        });
        if !missing {
            return Ok(None);
        }
        let Some(spec) = nodelib::alias_module_spec(d) else { return Ok(None) };
        let name = match d.kind() {
            Kind::ImportSpecifier | Kind::ExportSpecifier => d.property_name().or(d.name()).map(|x| x.text().to_string()).unwrap_or_default(),
            Kind::ImportClause => "default".to_string(),
            _ => return Ok(None),
        };
        let Some(t) = self.c.resolve_external_module_name_exported(spec, None).and_then(|sym| {
            sym.declarations().iter().copied().find(|x| x.kind() == Kind::SourceFile && !x.as_source_file_p().is_declaration_file()).map(|x| x.as_source_file_p())
        }) else {
            return Ok(None);
        };
        if npm::is_js(t) {
            return Ok(None);
        }
        Ok(match self.ts_export(n, t, &name, 0)? {
            Some(NodeBinding::Decl(x)) if tsrs_ast::get_source_file_of_node(x).is_some_and(|f| f.is_declaration_file()) => None,
            b => b,
        })
    }

    /// Export `name` of the user's TypeScript module `f`. The checker's export symbol, except where the export comes
    /// from a module Node's resolution loads (an npm package's JavaScript): the checker resolves those to the package's
    /// `.d.ts`, so the binding is linked like an import (`node_binding`), and `export * from "pkg"` is searched in the
    /// package's JavaScript.
    fn ts_export(&mut self, n: P<Node>, f: P<SourceFile>, name: &str, depth: u32) -> Res<Option<NodeBinding>> {
        if depth > 64 {
            return self.err(n, "a cycle of re-exports");
        }
        let Some(m) = self.c.get_symbol_of_node_exported(f.as_node()) else { return Ok(None) };
        let Some(s) = self.c.try_get_member_in_module_exports(name, m) else { return Ok(None) };
        if s.flags().intersects(tsrs_ast::SymbolFlags::Alias)
            && let Some(b) = self.node_binding(n, s)?
        {
            return Ok(Some(b));
        }
        let as_binding = |d: P<Node>| {
            if d.kind() == Kind::SourceFile && !d.as_source_file_p().is_declaration_file() {
                NodeBinding::Namespace(d.as_source_file_p())
            } else {
                NodeBinding::Decl(d)
            }
        };
        let decl = self.node_export(f, name);
        // a declaration-file binding (or a binding from a non-compiled file such as a `"types"` `#imports` target)
        // reached through `export *`: find the star target that provides it at run time
        let missing = decl.is_some_and(|d| {
            if tsrs_ast::get_source_file_of_node(d).is_some_and(|x| x.is_declaration_file()) {
                return true;
            }
            if d.kind() == Kind::SourceFile {
                return false;
            }
            let dfile = tsrs_ast::get_source_file_of_node(d).map(|x| x.file_name().to_string()).unwrap_or_default();
            let id = decl_id(&dfile, d);
            !self.module_vars.contains(&id) && !self.module_funcs.contains(&id)
        });
        if !missing || name == "default" {
            return Ok(decl.map(as_binding));
        }
        // a declaration-file binding reached through `export *`: the star target that provides it at run time
        for &st in f.as_node().statements() {
            if st.kind() != Kind::ExportDeclaration || st.as_export_declaration().is_type_only() || st.as_export_declaration().export_clause.is_some() {
                continue;
            }
            let Some(spec) = st.as_export_declaration().module_specifier() else { continue };
            let target = match self.link_module(spec, spec.text()) {
                Some(Ok(t)) => Some(t),
                Some(Err(_)) => None,
                None => self.c.resolve_external_module_name_exported(spec, None).and_then(|sym| {
                    sym.declarations().iter().copied().find(|d| d.kind() == Kind::SourceFile && !d.as_source_file_p().is_declaration_file()).map(|d| d.as_source_file_p())
                }),
            };
            if let Some(t) = target
                && let Some(b) = self.export_in(n, t, name, depth + 1)?
            {
                return Ok(Some(b));
            }
        }
        Ok(decl.map(as_binding))
    }

    /// The module specifier `m` of JavaScript file `f` names.
    fn js_target(&mut self, n: P<Node>, f: P<SourceFile>, m: P<Node>) -> Res<P<SourceFile>> {
        match self.link_module(m, m.text()) {
            Some(Ok(t)) => Ok(t),
            Some(Err(e)) => self.err(n, &format!("module \"{}\" imported by {} ({e})", m.text(), f.file_name())),
            None => self.err(n, &format!("module \"{}\" imported by {}", m.text(), f.file_name())),
        }
    }

    /// A top-level binding `local` of JavaScript file `f` (`export { local as x }`): its declaration, or what an import
    /// binding of that name links to.
    fn js_local(&mut self, n: P<Node>, f: P<SourceFile>, local: &str, depth: u32) -> Res<Option<NodeBinding>> {
        for &s in f.as_node().statements() {
            match s.kind() {
                Kind::FunctionDeclaration | Kind::ClassDeclaration if s.name().is_some_and(|x| x.text() == local) && !npm::jsdoc_signature(s) => return Ok(Some(NodeBinding::Decl(s))),
                Kind::VariableStatement => {
                    for &d in s.as_variable_statement().declaration_list.as_variable_declaration_list().declarations.nodes() {
                        for b in pattern::binding_decls(d) {
                            if b.name().is_some_and(|x| x.text() == local) {
                                return Ok(Some(NodeBinding::Decl(b)));
                            }
                        }
                    }
                }
                Kind::ImportDeclaration => {
                    let id = s.as_import_declaration();
                    let Some(clause) = id.import_clause() else { continue };
                    let m = id.module_specifier();
                    if clause.name().is_some_and(|x| x.text() == local) {
                        // (the default import of a JSON module, re-exported: cli-boxes' `export default cliBoxes` — the
                        // file's object, made by this module's init, hir_cjs.rs json_imports)
                        match self.npm.module(f.file_name(), m.text()) {
                            Some(Ok(npm::Target::Json(p))) => return Ok(Some(NodeBinding::Var(cjs::json_id(&p)))),
                            Some(Ok(npm::Target::Text(p))) => return Ok(Some(NodeBinding::Var(cjs::text_id(&p)))),
                            _ => {}
                        }
                        let t = self.js_target(n, f, m)?;
                        return self.imported(n, t, "default", m, depth);
                    }
                    let Some(nb) = clause.as_import_clause().named_bindings() else { continue };
                    if nb.kind() == Kind::NamespaceImport {
                        if nb.name().is_some_and(|x| x.text() == local) {
                            return Ok(Some(NodeBinding::Namespace(self.js_target(n, f, m)?)));
                        }
                        continue;
                    }
                    for &e in nb.elements() {
                        if e.name().is_some_and(|x| x.text() == local) {
                            let imported = e.property_name().or(e.name()).map(|x| x.text().to_string()).unwrap_or_default();
                            let t = self.js_target(n, f, m)?;
                            return self.imported(n, t, &imported, m, depth);
                        }
                    }
                }
                _ => {}
            }
        }
        Ok(None)
    }

    fn imported(&mut self, n: P<Node>, t: P<SourceFile>, name: &str, m: P<Node>, depth: u32) -> Res<Option<NodeBinding>> {
        match self.export_in(n, t, name, depth)? {
            Some(b) => Ok(Some(b)),
            // a built-in module without a `default` export: its namespace (hir_node.rs)
            None if name == "default" && nodelib::is_lib_file(t) => Ok(Some(NodeBinding::Namespace(t))),
            None => self.err(n, &format!("module \"{}\" has no export named \"{name}\"", m.text())),
        }
    }
}
