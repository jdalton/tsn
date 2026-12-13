//! HIR: the temporal dead zone of module-level lexical bindings read from other modules (import cycles).
//! A module's top-level `let` / `const` / `class` binding is uninitialized until its declaration runs; another module can
//! only observe that through an import cycle (an importer outside every cycle runs after the exporter finished), and
//! Node then throws `ReferenceError: Cannot access 'x' before initialization` — on a direct read of the import binding,
//! a static `ns.x`, and a module namespace object's [[Get]].
//! For a module in an import cycle (mod.rs `module_order` marks them; built-in implementations excluded), every such
//! binding gets an "initialized" flag: a boolean module variable set to `true` right after the statement declaring it
//! (statement granularity: a later declarator of the same statement reading an earlier one through another module is
//! refused at run time like an uninitialized read), and reads of the binding from other modules check it first.
//! Inside the declaring module (any module, in a cycle or not), a read at module top level (not inside a function) placed
//! before the declaring statement is checked against the same flag: `new Late()` above `class Late {}` throws Node's
//! ReferenceError. Such bindings are found syntactically (their name appears in top-level code above the declaration);
//! only reads that resolve to the binding get the check. Reads from functions that run before the declaration are not
//! modelled (they see undefined), nor are writes before the declaration.
use super::*;

/// The flag of one binding: (flag variable, the binding's name for the message, the declaring module).
#[derive(Clone)]
pub struct Flag {
    pub var: DeclId,
    pub name: String,
    pub file: String,
    /// the declaring statement's start: same-module top-level reads before it are checked
    pub start: u32,
}

fn flag_id(file: &str, d: P<Node>) -> DeclId {
    let mut h = crate::driver::Fnv::new();
    h.field(crate::hir::id_file(file).as_bytes()).field(&d.pos().source_offset().unwrap_or(0).to_le_bytes()).field(b"<tdz>");
    DeclId(u64::from_str_radix(&h.hex()[..16], 16).unwrap_or(0))
}

fn e(k: EK) -> HExpr {
    HExpr { k, ty: HTy::Other }
}

/// The lexical bindings top-level statement `s` declares: (binding declaration, name).
fn lexical_bindings(s: P<Node>) -> Vec<(P<Node>, String)> {
    match s.kind() {
        Kind::VariableStatement => {
            let list = s.as_variable_statement().declaration_list;
            if !list.flags().intersects(tsrs_ast::NodeFlags::Let | tsrs_ast::NodeFlags::Const) {
                return vec![];
            }
            let mut out = Vec::new();
            for &d in list.as_variable_declaration_list().declarations.nodes() {
                for b in pattern::binding_decls(d) {
                    if let Some(x) = b.name() {
                        out.push((b, x.text().to_string()));
                    }
                }
            }
            out
        }
        Kind::ClassDeclaration => s.name().map(|x| vec![(s, x.text().to_string())]).unwrap_or_default(),
        _ => vec![],
    }
}

/// The ids of `file`'s lexical bindings and of their flags (Module::lexical).
pub fn lexical_ids(file: P<SourceFile>, flags: &FxHashMap<DeclId, Flag>) -> FxHashSet<DeclId> {
    let path = file.file_name();
    let mut out = FxHashSet::default();
    for &s in file.as_node().statements() {
        for (b, _) in lexical_bindings(s) {
            let id = decl_id(path, b);
            out.insert(id);
            out.extend(flags.get(&id).map(|f| f.var));
        }
        // `export default <expr>`: the binding *default* is lexical
        if s.kind() == Kind::ExportAssignment && !export_default_name(s) && !s.as_export_assignment().is_export_equals() {
            out.insert(decl_id(path, s));
        }
    }
    out
}

/// collect_globals: the flags of module `file` (when it is in an import cycle) become module variables.
/// Identifier names used in top-level code of `n` (not inside functions or class bodies' methods).
fn top_level_names(n: P<Node>, out: &mut FxHashSet<String>) {
    if is_fn(n.kind()) {
        return;
    }
    if n.kind() == Kind::Identifier {
        out.insert(n.text().to_string());
    }
    n.for_each_child(&mut |c| {
        top_level_names(c, out);
        false
    });
}

pub fn collect(file: P<SourceFile>, g: &mut Globals, vars: &mut Vec<DeclId>) {
    let path = file.file_name();
    let cyclic = g.cyclic.contains(path);
    let mut early = FxHashSet::default(); // names used by top-level code above the current statement
    for &s in file.as_node().statements() {
        for (b, name) in lexical_bindings(s) {
            if !cyclic && !early.contains(&name) {
                continue;
            }
            let var = flag_id(path, b);
            g.vars.insert(var);
            vars.push(var);
            g.tdz.insert(decl_id(path, b), Flag { var, name, file: path.to_string(), start: s.pos().source_offset().unwrap_or(0) as u32 });
        }
        top_level_names(s, &mut early);
    }
}

impl Lower<'_> {
    /// lower_module, after top-level statement `s`: set the flags of the bindings it declared.
    pub(super) fn tdz_mark(&mut self, s: P<Node>, out: &mut Vec<HStmt>) {
        if self.tdz.is_empty() {
            return;
        }
        let path = self.file.file_name().to_string();
        for (b, _) in lexical_bindings(s) {
            if let Some(f) = self.tdz.get(&decl_id(&path, b)) {
                out.push(HStmt::Expr(e(EK::Assign(Place::Var(Var::Module(f.var)), None, Box::new(e(EK::Bool(true)))))));
            }
        }
    }

    /// A read of module variable `id` at `n`: checked when it is another module's flagged binding.
    pub(super) fn module_read(&mut self, n: P<Node>, id: DeclId) -> EK {
        let read = EK::Read(self.var_of(id));
        match self.tdz.get(&id) {
            Some(f) if f.file != self.file.file_name() || (!self.in_func && (n.pos().source_offset().unwrap_or(0) as u32) < f.start) => {
                let f = f.clone();
                self.tdz_checked(n, &f, read)
            }
            _ => read,
        }
    }

    /// `read`, after throwing Node's ReferenceError when flag `f` is not set.
    pub(super) fn tdz_checked(&mut self, n: P<Node>, f: &Flag, read: EK) -> EK {
        let off = self.loc(n);
        Self::tdz_checked_at(off, f, read)
    }

    /// The same, the error at source offset `off` (u32::MAX: no place of its own, e.g. a namespace's getter).
    pub(super) fn tdz_checked_at(off: u32, f: &Flag, read: EK) -> EK {
        let msg = format!("Cannot access '{}' before initialization", f.name);
        let err = e(EK::New(Box::new(e(EK::Global("ReferenceError".into()))), vec![e(EK::Str(msg))], "ReferenceError".into()));
        let unset = e(EK::Bin(BinOp::StrictNe, Box::new(e(EK::Read(Var::Module(f.var)))), Box::new(e(EK::Bool(true)))));
        EK::Block(vec![HStmt::If(unset, vec![HStmt::Throw(err, off)], vec![])], Box::new(e(read)))
    }

    /// The flag of binding declaration `d` (namespace getters, hir_modns.rs).
    pub(super) fn tdz_flag(&self, id: DeclId) -> Option<Flag> {
        self.tdz.get(&id).cloned()
    }
}
