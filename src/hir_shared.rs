//! Functions several modules need the same copy of (REPORT-v2pi §30): a module's namespace object, a built-in module's exports object,
//! what `import("m")` runs, the table of built-in modules an `import(expr)` can load. Each used to be spelled out at every place that
//! needs it. They belong to the module they are about; a module that uses one lowers it, and `share` keeps one.
//! Their text must not depend on the place that uses them (no source locations): `share` refuses two that differ.
use super::*;

#[derive(Default)]
pub struct Shared {
    ids: FxHashSet<DeclId>,
    funcs: Vec<(String, HFunc)>,
}

/// The id of the shared function `what` of module `file`.
pub fn shared_id(file: &str, what: &str) -> DeclId {
    let mut h = crate::driver::Fnv::new();
    h.field(crate::hir::id_file(file).as_bytes()).field(b"<shared>").field(what.as_bytes());
    DeclId(u64::from_str_radix(&h.hex()[..16], 16).unwrap_or(0))
}

impl Lower<'_> {
    /// The shared function `what` of module `file`, made by `body` the first time this module needs it.
    pub(super) fn shared(&mut self, file: &str, what: &str, params: Vec<Var>, body: impl FnOnce(&mut Self) -> Res<Vec<HStmt>>) -> Res<DeclId> {
        let id = shared_id(file, what);
        // (known before its body is made: two namespaces can name each other)
        if self.shared.ids.insert(id) {
            match body(self) {
                Ok(body) => {
                    let f = HFunc { id, kind: FnKind::Normal, inst_hint: 0, length: params.len() as u32, name: String::new(), params, rest: false, body, captures: vec![], gk: GenKind::None };
                    self.shared.funcs.push((file.to_string(), f));
                }
                Err(e) => {
                    self.shared.ids.remove(&id);
                    return Err(e);
                }
            }
        }
        Ok(id)
    }

    /// The value of module variable `var`, which the shared function `f` fills when it is still undefined.
    pub(super) fn filled(&self, var: Var, f: DeclId) -> EK {
        let e = |k| HExpr { k, ty: HTy::Other };
        let unset = e(EK::Bin(BinOp::StrictEq, Box::new(e(EK::Read(var))), Box::new(e(EK::Undef))));
        EK::Block(vec![HStmt::If(unset, vec![HStmt::Expr(e(EK::Call(Callee::Func(f), vec![])))], vec![])], Box::new(e(EK::Read(var))))
    }

    pub(super) fn take_shared(&mut self) -> Vec<(String, HFunc)> {
        std::mem::take(&mut self.shared.funcs)
    }
}

/// One copy of each shared function, in the module it belongs to (else in the first one that needs it).
pub fn share(mods: &mut [Module]) -> Res<()> {
    let at: FxHashMap<String, usize> = mods.iter().enumerate().map(|(i, m)| (m.path.clone(), i)).collect();
    let mut seen: FxHashMap<DeclId, String> = FxHashMap::default();
    for i in 0..mods.len() {
        for (path, f) in std::mem::take(&mut mods[i].shared) {
            let text = format!("{f:?}");
            match seen.get(&f.id) {
                Some(t) if *t == text => continue,
                Some(t) => {
                    let at = t.bytes().zip(text.bytes()).take_while(|(a, b)| a == b).count().saturating_sub(120);
                    let part = |s: &str| s.chars().skip(at).take(300).collect::<String>();
                    return Err(format!("v2: internal error: two different shared functions of {path} ({:016x}; the second from {}):\n  {}\n  {}", f.id.0, mods[i].path, part(t), part(&text)));
                }
                None => {}
            }
            seen.insert(f.id, text);
            let to = at.get(&path).copied().unwrap_or(i);
            mods[to].funcs.push(f);
        }
    }
    Ok(())
}
