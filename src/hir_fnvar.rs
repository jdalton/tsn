//! HIR: module-level function declarations the program assigns to (`function f() { f = g; … }`, sloppy JavaScript's once-only
//! initializers; the checker refuses it in TypeScript, the language does not).
//!
//! A module-level function declaration is a constant (`module_funcs`: calls are direct, reads are its function object). One that
//! is the target of an assignment somewhere in its file is a module variable instead, with the declaration's identity; the
//! function gets an identity of its own (`body_id`), and the variable starts as that function's object. The language
//! instantiates function declarations of every module before any module runs, so the initial values are stored by a module
//! that runs first (`Module::hoisted`, `hoist`). Nested functions are ordinary variables already.
use super::*;

/// The identity of the function an assigned function declaration `id` declares.
fn body_id(id: DeclId) -> DeclId {
    let mut h = crate::driver::Fnv::new();
    h.field(&id.0.to_le_bytes()).field(b"<function declaration of an assigned name>");
    DeclId(u64::from_str_radix(&h.hex()[..16], 16).unwrap_or(0))
}

/// Module-level declarations of the requested kind that an assignment in this file targets.
pub(super) fn assigned(file: P<SourceFile>, kind: Kind) -> FxHashSet<DeclId> {
    let mut named: FxHashMap<&str, P<Node>> = FxHashMap::default();
    for &s in file.as_node().statements() {
        if s.kind() == kind && (kind != Kind::FunctionDeclaration || s.body().is_some())
            && let Some(n) = s.name()
        {
            named.insert(n.text(), s);
        }
    }
    let mut out = FxHashSet::default();
    if !named.is_empty() {
        walk(file.as_node(), file, &named, &mut out);
    }
    out
}

fn walk(n: P<Node>, file: P<SourceFile>, named: &FxHashMap<&str, P<Node>>, out: &mut FxHashSet<DeclId>) {
    if n.kind() == Kind::Identifier
        && let Some(&d) = named.get(n.text())
        && n.parent().is_some()
        && tsrs_ast::is_assignment_target(n)
        && module_scoped(n)
    {
        out.insert(decl_id(file.file_name(), d));
    }
    n.for_each_child(&mut |c| {
        walk(c, file, named, out);
        false
    });
}

/// No scope between the identifier and the module declares its name.
fn module_scoped(n: P<Node>) -> bool {
    let name = n.text();
    let mut p = n.parent();
    while let Some(x) = p {
        if x.kind() == Kind::SourceFile {
            return true;
        }
        let own = matches!(x.kind(), Kind::FunctionExpression | Kind::ClassExpression | Kind::ClassDeclaration) && x.name().is_some_and(|m| m.text() == name);
        if own || x.locals().is_some_and(|t| t.get().get(name).is_some()) {
            return false;
        }
        p = x.parent();
    }
    true
}

impl Lower<'_> {
    /// lower_module, a module-level function declaration `s` lowered to `f`.
    pub(super) fn module_func(&mut self, s: P<Node>, mut f: HFunc, m: &mut Module) {
        let id = self.decl(s);
        if !self.module_funcs.contains(&id) && self.module_vars.contains(&id) {
            f.id = body_id(id);
            for x in self.fsrc.iter_mut().filter(|x| x.0 == id) {
                x.0 = f.id;
            }
            m.hoisted.push(HStmt::Expr(HExpr { k: EK::Assign(Place::Var(Var::Module(id)), None, Box::new(HExpr { k: EK::FuncRef(f.id), ty: HTy::Other })), ty: HTy::Other }));
        }
        m.funcs.push(f);
    }
}

/// The module that stores the initial values of the assigned function declarations: it runs before every other.
pub fn hoist(mods: &mut Vec<Module>, inits: &mut Vec<DeclId>) {
    let init: Vec<HStmt> = mods.iter_mut().flat_map(|m| std::mem::take(&mut m.hoisted)).collect();
    if init.is_empty() {
        return;
    }
    let path = "<function declarations>".to_string();
    inits.insert(0, init_id(&path));
    mods.push(Module { path, init, esm: true, ..Default::default() });
}
