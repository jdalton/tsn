//! MIR of class operations (hir_class.rs): one `Op::Class` per class semantic, operands in evaluation order.
use super::*;
use crate::hir::{ClassEK, MethodKind, Prim, class::SuperArgs};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum ClassOp {
    /// (ctor closure[, parent]) → F
    MakeClass { derived: bool },
    /// (target, key, function)
    DefineMethod { kind: MethodKind, enumerable: bool },
    /// (target, key, value)
    DefineField,
    /// (o) → o.[[GetPrototypeOf]]()
    GetProto,
    /// (old binding, value) → value; ReferenceError when the binding is already initialized
    BindThis,
    /// (binding) → binding; ReferenceError when uninitialized
    CheckThis,
    /// (returned value, this binding) → the derived constructor's result
    DerivedResult,
    /// (home, key, receiver)
    GetSuper,
    /// (home, key, value, receiver): `super.k = v`
    SetSuper,
    /// () → the uninitialized marker
    Hole,
    /// (description) → a new private name
    NewPrivateName,
    /// (o, name); the DeclId of these: the declaration of the private name (a new name on every evaluation of the class)
    PrivGet(DeclId),
    /// (o, name, v)
    PrivSet(DeclId),
    /// (o, name, v): a field, or a (non-writable) method
    PrivAdd { method: bool, name: DeclId },
    /// (o, name, getter, setter)
    PrivAddAccessor(DeclId),
    /// (o, name) → boolean value
    PrivHas,
}

impl ClassOp {
    /// The runtime entry (rt/tsn2_class.h) implementing the operation on generic values.
    pub fn rt(self) -> &'static str {
        use MethodKind::*;
        match self {
            ClassOp::MakeClass { derived: false } => "tsn2_make_class",
            ClassOp::MakeClass { derived: true } => "tsn2_make_class_ext",
            ClassOp::DefineMethod { kind: Method, enumerable: false } => "tsn2_def_method",
            ClassOp::DefineMethod { kind: Getter, enumerable: false } => "tsn2_def_getter",
            ClassOp::DefineMethod { kind: Setter, enumerable: false } => "tsn2_def_setter",
            ClassOp::DefineMethod { kind: Method, enumerable: true } => "tsn2_def_method_e",
            ClassOp::DefineMethod { kind: Getter, enumerable: true } => "tsn2_def_getter_e",
            ClassOp::DefineMethod { kind: Setter, enumerable: true } => "tsn2_def_setter_e",
            ClassOp::DefineField => "tsn2_def_field",
            ClassOp::GetProto => "tsn2_getproto",
            ClassOp::BindThis => "tsn2_bind_this",
            ClassOp::CheckThis => "tsn2_check_this",
            ClassOp::DerivedResult => "tsn2_derived_result",
            ClassOp::GetSuper => "tsn2_get_super",
            ClassOp::SetSuper => "tsn2_set_super",
            ClassOp::Hole => "tsn2_hole",
            ClassOp::NewPrivateName => "tsn2_new_private",
            ClassOp::PrivGet(_) => "tsn2_priv_get",
            ClassOp::PrivSet(_) => "tsn2_priv_set",
            ClassOp::PrivAdd { method: false, .. } => "tsn2_priv_add_field",
            ClassOp::PrivAdd { method: true, .. } => "tsn2_priv_add_method",
            ClassOp::PrivAddAccessor(_) => "tsn2_priv_add_accessor",
            ClassOp::PrivHas => "tsn2_priv_has",
        }
    }
}

/// The declaration of the private name an expression reads (hir_class.rs `priv_name`).
pub(super) fn priv_decl(name: &HExpr) -> Res<DeclId> {
    match &name.k {
        EK::Read(Var::Local(d) | Var::Module(d) | Var::Cell(d)) => Ok(*d),
        EK::Loc(_, x) => priv_decl(x),
        _ => Err("a private name that is no variable".into()),
    }
}

impl Builder {
    fn key_val(&mut self, k: &Key) -> Res<ValId> {
        Ok(match k {
            Key::Name(n) => self.konst(Const::Str(n.clone())),
            Key::Expr(e) => self.expr(e)?,
        })
    }

    pub(super) fn class_expr(&mut self, c: &ClassEK, h: HTy) -> Res<ValId> {
        Ok(match c {
            ClassEK::Make { ctor, parent } => {
                let pv = match parent {
                    Some(p) => Some(self.expr(p)?),
                    None => None,
                };
                let mut nested = Vec::new();
                Builder::run(ctor, false, &self.ctx.clone(), &mut nested)?;
                self.nested.extend(nested);
                let cells: Vec<ValId> = ctor.captures.iter().map(|&d| self.read(d)).collect();
                let cv = self.emit(Op::MakeClosure(ctor.id, cells), HTy::Other);
                let mut args = vec![cv];
                args.extend(pv);
                self.emit(Op::Class(ClassOp::MakeClass { derived: parent.is_some() }, args), h)
            }
            ClassEK::DefineMethod { target, key, f, kind, enumerable } => {
                let t = self.expr(target)?;
                let k = self.key_val(key)?;
                let fv = self.expr(f)?;
                self.emit(Op::Class(ClassOp::DefineMethod { kind: *kind, enumerable: *enumerable }, vec![t, k, fv]), h)
            }
            ClassEK::DefineField { target, key, v } => {
                let t = self.expr(target)?;
                let k = self.key_val(key)?;
                let vv = self.expr(v)?;
                self.emit(Op::Class(ClassOp::DefineField, vec![t, k, vv]), h)
            }
            ClassEK::SuperCall { cls, args, this_var, init } => {
                let f = self.expr(cls)?;
                let (p, vs, nt, spread) = match args {
                    SuperArgs::Direct { args, spread } => {
                        let p = self.emit(Op::Class(ClassOp::GetProto, vec![f]), HTy::Other);
                        let mut vs = Vec::new();
                        for a in args {
                            vs.push(self.expr(a)?);
                        }
                        (p, vs, self.emit(Op::NewTarget, HTy::Other), *spread)
                    }
                    SuperArgs::Arrow { args, trailing_spread, new_target } => {
                        let mut argv = self.expr(args)?;
                        let tail = trailing_spread.as_ref().map(|e| self.expr(e)).transpose()?;
                        let p = self.emit(Op::Class(ClassOp::GetProto, vec![f]), HTy::Other);
                        if let Some(tail) = tail {
                            argv = self.emit(Op::Prim(Prim::AppendSpread, vec![argv, tail]), HTy::Other);
                        }
                        (p, vec![argv], self.load(*new_target, HTy::Other), true)
                    }
                };
                let t = if spread {
                    let text = self.konst(Const::Str("Super constructor".into()));
                    self.emit(Op::Prim(Prim::ConstructApply, vec![p, vs[0], nt, text]), HTy::Other)
                } else {
                    self.emit(Op::Construct(p, vs, nt, "Super constructor".into()), HTy::Other)
                };
                let old = self.load(*this_var, HTy::Other);
                let t = self.emit(Op::Class(ClassOp::BindThis, vec![old, t]), h);
                self.assign(*this_var, t);
                self.stmts(init)?;
                t
            }
            ClassEK::GetSuper { home, key, recv } => {
                let r = self.expr(recv)?;
                let k = self.key_val(key)?;
                let hv = self.expr(home)?;
                self.emit(Op::Class(ClassOp::GetSuper, vec![hv, k, r]), h)
            }
            ClassEK::CallSuper { home, key, recv, args, spread } => {
                let r = self.expr(recv)?;
                let k = self.key_val(key)?;
                let hv = self.expr(home)?;
                let f = self.emit(Op::Class(ClassOp::GetSuper, vec![hv, k, r]), HTy::Other);
                let mut vs = Vec::new();
                for a in args {
                    vs.push(self.expr(a)?);
                }
                if *spread {
                    return Ok(self.emit(Op::Prim(Prim::Apply, vec![f, r, vs[0]]), h));
                }
                self.emit(Op::Call(f, r, vs), h)
            }
            ClassEK::CheckThis(e) => {
                let v = self.expr(e)?;
                self.emit(Op::Class(ClassOp::CheckThis, vec![v]), h)
            }
            ClassEK::DerivedResult(r, t) => {
                let rv = self.expr(r)?;
                let tv = self.expr(t)?;
                self.emit(Op::Class(ClassOp::DerivedResult, vec![rv, tv]), h)
            }
            ClassEK::Hole => self.emit(Op::Class(ClassOp::Hole, vec![]), h),
            ClassEK::NewPrivateName(d) => {
                let dv = self.konst(Const::Str(d.clone()));
                self.emit(Op::Class(ClassOp::NewPrivateName, vec![dv]), h)
            }
            ClassEK::PrivGet { o, name } => {
                let ov = self.expr(o)?;
                let nv = self.expr(name)?;
                self.emit(Op::Class(ClassOp::PrivGet(priv_decl(name)?), vec![ov, nv]), h)
            }
            ClassEK::PrivAdd { o, name, v, method } => {
                let ov = self.expr(o)?;
                let nv = self.expr(name)?;
                let vv = self.expr(v)?;
                self.emit(Op::Class(ClassOp::PrivAdd { method: *method, name: priv_decl(name)? }, vec![ov, nv, vv]), h)
            }
            ClassEK::PrivAddAccessor { o, name, get, set } => {
                let ov = self.expr(o)?;
                let nv = self.expr(name)?;
                let g = self.expr(get)?;
                let st = self.expr(set)?;
                self.emit(Op::Class(ClassOp::PrivAddAccessor(priv_decl(name)?), vec![ov, nv, g, st]), h)
            }
            ClassEK::PrivHas { o, name } => {
                let ov = self.expr(o)?;
                let nv = self.expr(name)?;
                self.emit(Op::Class(ClassOp::PrivHas, vec![ov, nv]), h)
            }
            ClassEK::CallPriv { o, name, args, spread, method } => {
                let ov = self.expr(o)?;
                let nv = self.expr(name)?;
                let mut f = self.emit(Op::Class(ClassOp::PrivGet(priv_decl(name)?), vec![ov, nv]), HTy::Other);
                // a private method: once the brand check passed, its value is the class's closure
                if let Some(m) = method {
                    f = self.expr(m)?;
                }
                let mut vs = Vec::new();
                for a in args {
                    vs.push(self.expr(a)?);
                }
                if *spread {
                    return Ok(self.emit(Op::Prim(Prim::Apply, vec![f, ov, vs[0]]), h));
                }
                self.emit(Op::Call(f, ov, vs), h)
            }
        })
    }
}
