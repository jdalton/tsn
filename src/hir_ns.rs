//! TypeScript enums and namespaces, lowered the way TypeScript emits them (no IIFE needed: the body runs inline in a block):
//!   namespace N { … }        →  N ||= {};  { body }            (exported member of namespace P: N = (P.N ||= {}))
//!   enum E { A, S = "s" }    →  E ||= {};  E[E["A"] = 0] = "A";  E["S"] = "s";
//! Merged declarations share one binding (the symbol's first declaration, or the function / class a namespace merges
//! into). Inside a namespace, exported variables are properties of the object (`x` → `N.x`), as are enum members inside
//! enum initializers. `const enum` and non-instantiated / ambient namespaces run nothing; const enum accesses are inlined.
use super::*;
use tsrs_ast::ModifierFlags;
use tsrs_checker::LiteralValue;

fn mk(k: EK) -> HExpr {
    HExpr { k, ty: HTy::Other }
}

/// The declaration that names the binding of a namespace / enum declaration (shared by merged declarations; the same
/// choice as `Lower::resolve`).
pub(super) fn ns_binding(d: P<Node>) -> P<Node> {
    d.symbol().and_then(super::vars::value_decl).unwrap_or(d)
}

/// Does this namespace / enum declaration run anything?
pub(super) fn ns_runs(d: P<Node>) -> bool {
    if tsrs_ast::has_syntactic_modifier(d, ModifierFlags::Ambient) || d.flags().intersects(tsrs_ast::NodeFlags::Ambient) {
        return false;
    }
    match d.kind() {
        Kind::EnumDeclaration => !tsrs_ast::has_syntactic_modifier(d, ModifierFlags::Const),
        Kind::ModuleDeclaration => d.name().is_some_and(|n| n.kind() == Kind::Identifier) && tsrs_ast::is_instantiated_module(d, false),
        _ => false,
    }
}

/// A top-level declaration that creates a module variable for a namespace / enum (its first running declaration).
pub(super) fn ns_global(s: P<Node>) -> bool {
    matches!(s.kind(), Kind::EnumDeclaration | Kind::ModuleDeclaration) && ns_runs(s) && ns_binding(s) == s
}

/// The namespace / enum whose object holds `d` when `d` is an exported variable of a namespace or an enum member.
pub(super) fn ns_holder(d: P<Node>) -> Option<P<Node>> {
    match d.kind() {
        Kind::EnumMember => d.parent(),
        Kind::VariableDeclaration => {
            let st = d.parent()?.parent()?;
            let blk = st.parent()?;
            (st.kind() == Kind::VariableStatement && tsrs_ast::has_syntactic_modifier(st, ModifierFlags::Export) && blk.kind() == Kind::ModuleBlock)
                .then(|| blk.parent())
                .flatten()
        }
        _ => None,
    }
}

/// A namespace / enum that is a member of an enclosing namespace (exported or a dotted name `A.B`): that namespace.
fn ns_parent(d: P<Node>) -> Option<P<Node>> {
    let p = d.parent()?;
    if p.kind() == Kind::ModuleDeclaration {
        return Some(p); // `namespace A.B {}`: B is A's body
    }
    if p.kind() == Kind::ModuleBlock && tsrs_ast::has_syntactic_modifier(d, ModifierFlags::Export) {
        return p.parent();
    }
    None
}

impl<'c> Lower<'c> {
    /// The value of a namespace / enum binding.
    pub(super) fn ns_obj(&mut self, d: P<Node>) -> HExpr {
        let b = ns_binding(d);
        let file = tsrs_ast::get_source_file_of_node(b).map(|f| f.file_name().to_string()).unwrap_or_default();
        let id = decl_id(&file, b);
        if self.module_funcs.contains(&id) { mk(EK::FuncRef(id)) } else { mk(EK::Read(self.var_of(id))) }
    }

    /// An identifier that names an exported namespace variable or an enum member: (object, key).
    pub(super) fn ns_ref(&mut self, n: P<Node>) -> Option<(HExpr, Key)> {
        let sym = self.c.get_symbol_at_location_exported(n)?;
        let d = sym.declarations().first().copied()?;
        let h = ns_holder(d)?;
        let name = d.name()?;
        let key = match name.kind() {
            Kind::Identifier | Kind::StringLiteral => Key::Name(name.text().to_string()),
            _ => return None,
        };
        Some((self.ns_obj(h), key))
    }

    /// `E.A` / `E["A"]` of a `const enum`: the constant.
    pub(super) fn const_enum_access(&mut self, n: P<Node>) -> Option<EK> {
        let name = match n.kind() {
            Kind::PropertyAccessExpression => n.as_property_access_expression().name,
            Kind::ElementAccessExpression => n.as_element_access_expression().argument_expression,
            _ => return None,
        };
        let sym = self.c.get_symbol_at_location_exported(name)?;
        let d = sym.declarations().first().copied()?;
        if d.kind() != Kind::EnumMember || !d.parent().is_some_and(|e| tsrs_ast::has_syntactic_modifier(e, ModifierFlags::Const)) {
            return None;
        }
        match self.c.get_constant_value(d)? {
            LiteralValue::Number(x) => Some(EK::Num(x.0)),
            LiteralValue::String(s) => Some(EK::Str(s.to_string())),
            _ => None,
        }
    }

    /// The start of a namespace / enum: its binding holds the (possibly existing) object.
    fn ns_open(&mut self, n: P<Node>, out: &mut Vec<HStmt>) -> Res<()> {
        let b = ns_binding(n);
        if matches!(b.kind(), Kind::FunctionDeclaration | Kind::ClassDeclaration) {
            return Ok(()); // merges into a function / class: always an object already
        }
        let v = self.var_of(self.decl(b));
        let fresh = mk(EK::Object(vec![]));
        let name = n.name().unwrap().text().to_string();
        match ns_parent(n) {
            Some(p) => {
                let po = self.ns_obj(p);
                let get = mk(EK::LogicalAssign { place: Place::Prop(Box::new(po), Key::Name(name)), kind: 1, v: Box::new(fresh) });
                out.push(HStmt::Expr(mk(EK::Assign(Place::Var(v), None, Box::new(get)))));
            }
            None => out.push(HStmt::Expr(mk(EK::LogicalAssign { place: Place::Var(v), kind: 1, v: Box::new(fresh) }))),
        }
        Ok(())
    }

    /// Enum / namespace statements (false: not one).
    pub(super) fn ns_stmt(&mut self, n: P<Node>, out: &mut Vec<HStmt>) -> Res<bool> {
        if !matches!(n.kind(), Kind::EnumDeclaration | Kind::ModuleDeclaration) {
            return Ok(false);
        }
        if !ns_runs(n) {
            return Ok(true);
        }
        self.ns_open(n, out)?;
        if n.kind() == Kind::EnumDeclaration {
            return self.enum_body(n, out).map(|_| true);
        }
        let mut body = Vec::new();
        match n.body() {
            Some(inner) if inner.kind() == Kind::ModuleDeclaration => {
                self.scope_prelude(&[inner], &mut body)?;
                self.ns_stmt(inner, &mut body)?;
            }
            Some(blk) => self.ns_members(n, blk.statements(), &mut body)?,
            None => {}
        }
        out.push(HStmt::Block(body));
        Ok(true)
    }

    fn enum_body(&mut self, n: P<Node>, out: &mut Vec<HStmt>) -> Res<()> {
        for &m in n.as_enum_declaration().members.nodes() {
            let name = m.name().unwrap();
            if !matches!(name.kind(), Kind::Identifier | Kind::StringLiteral) {
                return self.err(name, "this enum member name");
            }
            let key = name.text().to_string();
            // a constant is emitted as a literal; only a string constant has no reverse mapping
            let (v, is_str) = match self.c.get_constant_value(m) {
                Some(LiteralValue::Number(x)) => (mk(EK::Num(x.0)), false),
                Some(LiteralValue::String(s)) => (mk(EK::Str(s.to_string())), true),
                Some(_) => return self.err(m, "this enum member value"),
                None => match m.initializer() {
                    Some(i) => (self.expr(i)?, false),
                    None => (mk(EK::Undef), false),
                },
            };
            let obj = self.ns_obj(n);
            let inner = mk(EK::Assign(Place::Prop(Box::new(obj), Key::Name(key.clone())), None, Box::new(v)));
            if is_str {
                out.push(HStmt::Expr(inner));
            } else {
                let obj = self.ns_obj(n);
                out.push(HStmt::Expr(mk(EK::Assign(Place::Prop(Box::new(obj), Key::Expr(Box::new(inner))), None, Box::new(mk(EK::Str(key)))))));
            }
        }
        Ok(())
    }

    /// The statements of a namespace body: exported variables become properties, exported functions / classes are
    /// also stored on the object.
    fn ns_members(&mut self, ns: P<Node>, list: &[P<Node>], out: &mut Vec<HStmt>) -> Res<()> {
        self.var_cells(list, out);
        self.scope_prelude(list, out)?;
        for &s in list {
            let exported = tsrs_ast::has_syntactic_modifier(s, ModifierFlags::Export);
            match s.kind() {
                Kind::VariableStatement if exported => {
                    for &d in s.as_variable_statement().declaration_list.as_variable_declaration_list().declarations.nodes() {
                        let name = d.name().unwrap();
                        if pattern::is_pattern(name) {
                            return self.err(d, "an exported destructuring declaration in a namespace");
                        }
                        if let Some(init) = d.initializer() {
                            let key = name.text().to_string();
                            let v = self.expr_named(init, &key)?;
                            let obj = self.ns_obj(ns);
                            out.push(HStmt::Expr(mk(EK::Assign(Place::Prop(Box::new(obj), Key::Name(key)), None, Box::new(v)))));
                        }
                    }
                }
                Kind::FunctionDeclaration | Kind::ClassDeclaration if exported => {
                    if s.kind() == Kind::ClassDeclaration {
                        self.stmt(s, out)?;
                    } else if s.body().is_none() {
                        continue;
                    }
                    let Some(name) = s.name() else { return self.err(s, "an anonymous export in a namespace") };
                    let v = self.var_of(self.decl(s));
                    let obj = self.ns_obj(ns);
                    out.push(HStmt::Expr(mk(EK::Assign(Place::Prop(Box::new(obj), Key::Name(name.text().to_string())), None, Box::new(mk(EK::Read(v)))))));
                }
                Kind::FunctionDeclaration => {}
                Kind::ImportEqualsDeclaration | Kind::ExportAssignment => return self.err(s, "this namespace member"),
                _ => self.stmt(s, out)?,
            }
        }
        Ok(())
    }
}
