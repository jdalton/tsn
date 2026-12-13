//! Type facts (src/types.rs, design §3.6): the check points of a module's expressions, from the checker's types.
//!
//! Distrusted (no fact, or a wider one), besides §3.6's list:
//! - a property or a captured / module variable is read with its declared type, never the one control flow narrowed it to
//!   (narrowing survives calls that change it);
//! - `void` says nothing (a callback typed `() => void` may return anything);
//! - what is inferred from `x!` or an element read gets null / undefined back (`launder`; element reads: the checker runs
//!   with noUncheckedIndexedAccess, types.rs `prepare`);
//! - what a .d.ts describes (@types, the libraries' own, lib.*.d.ts) has no fact in a release build: such a point only marks the
//!   value (`ext`), and the solve leaves out the checks the value can reach (predict.rs `AV::ext`);
//! - a `var` may be undefined (read before its declaration has run);
//! - a plain local is not checked where it is read: its definition was.
use super::super::predict::{P_BIG, P_BOOL, P_NULL, P_NUM, P_STR, P_UNDEF};
use super::super::types::{self, Kind as TK, TChk};
use super::*;
use tsrs_ast::{NodeFlags, Symbol, SymbolFlags};

const NULLISH: u8 = P_UNDEF | P_NULL;
/// the longest type description a check carries
const MAX_DESC: usize = 900;

/// The kinds a type's values have; None when it does not decide them, or holds only null / undefined.
fn tf_of(t: P<tsrs_checker::Type>) -> Option<u8> {
    fn go(t: P<tsrs_checker::Type>) -> Option<u8> {
        let f = t.flags();
        if f.intersects(TypeFlags::StringLike) {
            Some(P_STR)
        } else if f.intersects(TypeFlags::BooleanLike) {
            Some(P_BOOL)
        } else if f.intersects(TypeFlags::BigIntLike) {
            Some(P_BIG)
        } else if f.intersects(TypeFlags::Union) {
            t.types().iter().try_fold(0, |a, &m| Some(a | go(m)?))
        } else if f.intersects(TypeFlags::NumberLike) {
            Some(P_NUM)
        } else if f.intersects(TypeFlags::Undefined) {
            Some(P_UNDEF)
        } else if f.intersects(TypeFlags::Null) {
            Some(P_NULL)
        } else if f.intersects(TypeFlags::Intersection) {
            // a branded primitive (`string & { __brand: … }`)
            t.types().iter().find_map(|&m| go(m)).filter(|k| k & NULLISH == 0)
        } else {
            None
        }
    }
    go(t).filter(|k| k & !NULLISH != 0)
}

fn strip(mut n: P<Node>) -> P<Node> {
    while matches!(n.kind(), Kind::ParenthesizedExpression | Kind::AsExpression | Kind::NonNullExpression | Kind::SatisfiesExpression | Kind::TypeAssertionExpression) {
        n = n.expression().unwrap();
    }
    n
}

fn in_js(d: P<Node>) -> bool {
    tsrs_ast::get_source_file_of_node(d).is_some_and(super::super::npm::is_js)
}

fn in_dts(d: P<Node>) -> bool {
    tsrs_ast::get_source_file_of_node(d).is_some_and(|f| f.is_declaration_file())
}

/// The place a compound assignment / update of a checked place reads.
fn place_of(e: &mut HExpr) -> Option<&mut Place> {
    match &mut e.k {
        EK::Loc(_, x) => place_of(x),
        EK::Assign(p, Some(_), _) | EK::Update { place: p, .. } | EK::LogicalAssign { place: p, .. } => Some(p),
        _ => None,
    }
}

impl Lower<'_> {
    fn types_on(&mut self) -> bool {
        if types::mode() == types::Mode::Off {
            return false;
        }
        let f = self.file;
        *self.types.get_or_insert_with(|| types::file_on(f))
    }

    /// What type `t` says of a value that may also be of the kinds `extra`: its primitive kinds (0: others too), and in a
    /// debug build its description (rt/tsn2_types.h). None: nothing.
    fn fact(&mut self, t: P<tsrs_checker::Type>, extra: u8) -> Option<(u8, String)> {
        let tf = tf_of(t).map_or(0, |k| k | extra);
        if !types::mode().debug() {
            return (tf != 0).then_some((tf, String::new()));
        }
        let mut d = self.desc(t, 0);
        if d.len() > MAX_DESC {
            d = self.desc(t, 1);
        }
        if d.split('|').all(|x| matches!(x, "u" | "0")) || d.len() > MAX_DESC || d.split('|').any(|x| x == "*") {
            return None;
        }
        for (b, c) in [(P_UNDEF, "u"), (P_NULL, "0")] {
            if extra & b != 0 && !d.split('|').any(|x| x == c) {
                d = format!("{d}|{c}");
            }
        }
        Some((tf, d))
    }

    /// A type's description: alternatives joined by `|` — n(umber) s(tring) b(oolean) (b)i(gint) u(ndefined) 0 (null)
    /// (s)y(mbol) f(unction) o(bject), `[T]` an array, `{k:T;…}` an object with these properties, `*` anything. Objects are
    /// described two levels deep.
    fn desc(&mut self, t: P<tsrs_checker::Type>, depth: u32) -> String {
        let f = t.flags();
        let d = if f.intersects(TypeFlags::StringLike) {
            "s"
        } else if f.intersects(TypeFlags::BooleanLike) {
            "b"
        } else if f.intersects(TypeFlags::BigIntLike) {
            "i"
        } else if f.intersects(TypeFlags::Union) {
            let mut out: Vec<String> = Vec::new();
            for &m in t.types() {
                let d = self.desc(m, depth);
                if d == "*" || out.len() > 16 {
                    return "*".into();
                }
                if !out.contains(&d) {
                    out.push(d);
                }
            }
            return out.join("|");
        } else if f.intersects(TypeFlags::NumberLike) {
            "n"
        } else if f.intersects(TypeFlags::Undefined) {
            "u"
        } else if f.intersects(TypeFlags::Null) {
            "0"
        } else if f.intersects(TypeFlags::ESSymbolLike) {
            "y"
        } else if f.intersects(TypeFlags::NonPrimitive) {
            "o"
        } else if f.intersects(TypeFlags::Intersection) {
            match t.types().iter().copied().find(|m| m.flags().intersects(TypeFlags::Primitive)) {
                Some(m) => return self.desc(m, depth),
                None if t.types().iter().any(|m| !m.flags().intersects(TypeFlags::Object)) => "*",
                None => return self.desc_obj(t, depth),
            }
        } else if f.intersects(TypeFlags::Object) {
            return self.desc_obj(t, depth);
        } else {
            "*"
        };
        d.into()
    }

    fn desc_obj(&mut self, t: P<tsrs_checker::Type>, depth: u32) -> String {
        use tsrs_checker::SignatureKind;
        if !self.c.get_signatures_of_type_exported(t, SignatureKind::Call).is_empty() || !self.c.get_signatures_of_type_exported(t, SignatureKind::Construct).is_empty() {
            return "f".into();
        }
        if !t.flags().intersects(TypeFlags::Intersection) {
            if self.c.is_array_type_exported(t) {
                let e = self.c.get_type_arguments(t).first().copied();
                return match e {
                    Some(e) if depth < 2 => format!("[{}]", self.desc(e, depth + 1)),
                    _ => "[*]".into(),
                };
            }
            if tsrs_checker::is_tuple_type_exported(t) {
                return "[*]".into();
            }
            let declared = t.symbol().map(|s| s.declarations().to_vec()).unwrap_or_default();
            if !declared.is_empty() && declared.iter().all(|d| in_dts(*d)) {
                return match t.symbol().map(|s| s.name().to_string()).as_deref() {
                    Some("Object" | "String" | "Number" | "Boolean" | "Symbol" | "BigInt") => "*".into(),
                    Some("Function") => "f".into(),
                    // (an interface a string implements, e.g. Iterable<string>)
                    _ => "o|s".into(),
                };
            }
        }
        let mut fields = String::new();
        for &p in self.c.get_properties_of_type(t) {
            let name = p.name().to_string();
            let ident = !name.is_empty() && name.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'$') && !name.starts_with("__@");
            if !ident || p.declarations().is_empty() || p.declarations().iter().any(|d| in_dts(*d) || in_js(*d)) {
                continue;
            }
            if depth >= 2 {
                return "o".into();
            }
            let mut d = if p.flags().intersects(SymbolFlags::Method) {
                "f".to_string()
            } else {
                let mut extra = 0;
                for &x in p.declarations().iter() {
                    extra |= self.launder(x, 0);
                }
                let pt = self.c.get_type_of_symbol_exported(p);
                let d = self.desc(pt, depth + 1);
                if extra & P_NULL != 0 { format!("{d}|0|u") } else if extra != 0 { format!("{d}|u") } else { d }
            };
            if p.flags().intersects(SymbolFlags::Optional) {
                d.push_str("|u");
            }
            if !d.split('|').any(|x| x == "*") {
                fields.push_str(&format!("{name}:{d};"));
            }
            if fields.len() > MAX_DESC {
                break;
            }
        }
        let any_prop = !self.c.get_properties_of_type(t).is_empty() || !self.c.get_index_infos_of_type(t).is_empty();
        match fields.is_empty() {
            true if any_prop => "o".into(),
            true => "*".into(), // `{}`: anything but null and undefined
            false => format!("{{{fields}}}"),
        }
    }

    /// null / undefined a declaration's type leaves out though its value may have them.
    fn launder(&mut self, d: P<Node>, depth: u32) -> u8 {
        match d.kind() {
            Kind::VariableDeclaration => {
                let in_for = d.parent().and_then(|l| l.parent()).is_some_and(|s| matches!(s.kind(), Kind::ForOfStatement | Kind::ForInStatement));
                if in_for || d.flags().intersects(NodeFlags::Ambient) {
                    return 0;
                }
                // a `var` may be read before its declaration has run (a cycle of imports)
                let var = d.parent().is_some_and(|l| l.kind() == Kind::VariableDeclarationList && !l.flags().intersects(NodeFlags::BlockScoped));
                match d.initializer() {
                    None => P_UNDEF,
                    Some(_) if var => P_UNDEF,
                    Some(_) if d.type_node().is_some() => 0,
                    Some(i) => self.launder_expr(i, depth),
                }
            }
            Kind::PropertyDeclaration => match d.initializer() {
                Some(i) if d.type_node().is_none() => self.launder_expr(i, depth),
                Some(_) => 0,
                // `x!: T`, `declare x: T`
                None if !d.flags().intersects(NodeFlags::Ambient) && d.as_property_declaration().postfix_token().is_some_and(|t| t.kind() == Kind::ExclamationToken) => P_UNDEF,
                None if tsrs_ast::has_syntactic_modifier(d, tsrs_ast::ModifierFlags::Ambient) => P_UNDEF,
                None => 0,
            },
            Kind::PropertyAssignment => d.initializer().map_or(0, |i| self.launder_expr(i, depth)),
            Kind::ShorthandPropertyAssignment => {
                let v = self.c.get_shorthand_assignment_value_symbol(Some(d)).and_then(|s| s.value_declaration());
                v.filter(|_| depth < 8).map_or(0, |v| self.launder(v, depth + 1))
            }
            _ => 0,
        }
    }

    fn launder_expr(&mut self, e: P<Node>, depth: u32) -> u8 {
        if depth > 8 {
            return 0;
        }
        match e.kind() {
            Kind::NonNullExpression => NULLISH,
            Kind::ElementAccessExpression => P_UNDEF,
            Kind::ParenthesizedExpression | Kind::SatisfiesExpression => self.launder_expr(e.expression().unwrap(), depth + 1),
            Kind::ConditionalExpression => {
                let c = e.as_conditional_expression();
                self.launder_expr(c.when_true, depth + 1) | self.launder_expr(c.when_false, depth + 1)
            }
            Kind::BinaryExpression => {
                let b = e.as_binary_expression();
                let r = self.launder_expr(b.right.get(), depth + 1);
                match b.operator_token.kind() {
                    Kind::QuestionQuestionToken | Kind::BarBarToken | Kind::CommaToken => r,
                    Kind::AmpersandAmpersandToken => r | self.launder_expr(b.left, depth + 1),
                    _ => 0,
                }
            }
            Kind::Identifier => match self.value_symbol(e).and_then(|s| s.value_declaration()) {
                Some(d) if d.kind() == Kind::VariableDeclaration && d.initializer().is_some() => self.launder(d, depth + 1),
                _ => 0,
            },
            _ => 0,
        }
    }

    /// The kinds a read of `n` (a captured / module variable, a property, an element) gives by its declared type.
    fn read_tf(&mut self, n: P<Node>) -> Option<(TK, P<tsrs_checker::Type>, u8)> {
        match n.kind() {
            Kind::Identifier => {
                let mut s = self.value_symbol(n)?;
                if s.flags().intersects(SymbolFlags::Alias) {
                    s = self.c.get_aliased_symbol(s);
                }
                if !s.flags().intersects(SymbolFlags::Variable) {
                    return None;
                }
                let d = s.value_declaration()?;
                if in_js(d) {
                    return None;
                }
                let extra = self.launder(d, 0);
                Some((TK::Mod, self.c.get_type_of_symbol_exported(s), extra))
            }
            Kind::PropertyAccessExpression => {
                let name = n.as_property_access_expression().name;
                let (t, extra) = match self.c.get_symbol_at_location_exported(name) {
                    Some(s) => {
                        if !s.flags().intersects(SymbolFlags::Property | SymbolFlags::Accessor | SymbolFlags::Variable) {
                            return None;
                        }
                        let mut extra = 0;
                        for &d in s.declarations().iter() {
                            if in_js(d) {
                                return None;
                            }
                            extra |= self.launder(d, 0);
                        }
                        let opt = if s.flags().intersects(SymbolFlags::Optional) { P_UNDEF } else { 0 };
                        (self.c.get_type_of_symbol_exported(s), extra | opt)
                    }
                    // an index signature
                    None => (self.c.get_type_at_location(n), P_UNDEF),
                };
                Some((TK::Prop, t, if n.flags().intersects(NodeFlags::OptionalChain) { extra | P_UNDEF } else { extra }))
            }
            Kind::ElementAccessExpression => {
                Some((TK::Elem, self.c.get_type_at_location(n), P_UNDEF))
            }
            _ => None,
        }
    }

    /// Release builds: does the value of `n` have its type from a .d.ts?
    fn ext(&mut self, n: P<Node>, depth: u32) -> bool {
        if depth > 8 || types::mode().debug() {
            return false;
        }
        let n = strip(n);
        match n.kind() {
            Kind::Identifier => {
                let Some(mut s) = self.value_symbol(n) else { return false };
                if s.flags().intersects(SymbolFlags::Alias) {
                    s = self.c.get_aliased_symbol(s);
                }
                s.value_declaration().is_some_and(|d| self.ext_decl(d, depth + 1))
            }
            Kind::PropertyAccessExpression => {
                let p = n.as_property_access_expression();
                match self.c.get_symbol_at_location_exported(p.name) {
                    Some(s) => s.declarations().iter().any(|&d| self.ext_decl(d, depth + 1)),
                    None => self.ext(p.expression, depth + 1),
                }
            }
            Kind::ElementAccessExpression => self.ext(n.expression().unwrap(), depth + 1),
            Kind::CallExpression => self.ext_callee(n),
            Kind::AwaitExpression => self.ext(n.expression().unwrap(), depth + 1),
            Kind::ConditionalExpression => {
                let c = n.as_conditional_expression();
                self.ext(c.when_true, depth + 1) || self.ext(c.when_false, depth + 1)
            }
            Kind::BinaryExpression => {
                let b = n.as_binary_expression();
                match b.operator_token.kind() {
                    Kind::QuestionQuestionToken | Kind::BarBarToken | Kind::AmpersandAmpersandToken => self.ext(b.left, depth + 1) || self.ext(b.right.get(), depth + 1),
                    Kind::CommaToken | Kind::EqualsToken => self.ext(b.right.get(), depth + 1),
                    _ => false,
                }
            }
            _ => false,
        }
    }

    /// is the call's signature one a .d.ts declares?
    fn ext_callee(&mut self, call: P<Node>) -> bool {
        self.c.get_resolved_signature_exported(call).declaration().is_some_and(in_dts)
    }

    fn ext_decl(&mut self, d: P<Node>, depth: u32) -> bool {
        if types::mode().debug() {
            return false;
        }
        if in_dts(d) {
            return true;
        }
        match d.kind() {
            Kind::VariableDeclaration | Kind::PropertyDeclaration | Kind::PropertyAssignment if d.type_node().is_none() => match d.initializer() {
                Some(i) => self.ext(i, depth),
                None => {
                    let of = d.parent().and_then(|l| l.parent()).filter(|s| s.kind() == Kind::ForOfStatement);
                    of.is_some_and(|s| self.ext(s.expression().unwrap(), depth))
                }
            },
            Kind::BindingElement => {
                let Some(pat) = d.parent() else { return false };
                let Some(owner) = pat.parent() else { return false };
                if pat.kind() == Kind::ObjectBindingPattern {
                    let b = d.as_binding_element();
                    let key = b.property_name().or(b.name).filter(|k| matches!(k.kind(), Kind::Identifier | Kind::StringLiteral)).map(|k| k.text().to_string());
                    let t = self.c.get_type_at_location(pat);
                    if let Some(k) = key
                        && let Some(s) = self.c.get_property_of_type_exported(t, &k)
                        && s.declarations().iter().any(|&x| x != d && self.ext_decl(x, depth + 1))
                    {
                        return true;
                    }
                }
                owner.type_node().is_none() && self.ext_decl(owner, depth + 1)
            }
            Kind::Parameter => {
                // a function given to what a .d.ts declares, or with its type
                let Some(f) = d.parent() else { return false };
                if !matches!(f.kind(), Kind::ArrowFunction | Kind::FunctionExpression | Kind::MethodDeclaration) {
                    return false;
                }
                let mut x = f;
                while let Some(p) = x.parent()
                    && matches!(p.kind(), Kind::ParenthesizedExpression | Kind::PropertyAssignment | Kind::ObjectLiteralExpression)
                {
                    x = p;
                }
                if x.parent().is_some_and(|c| matches!(c.kind(), Kind::CallExpression | Kind::NewExpression) && c.expression() != Some(x) && self.ext_callee(c)) {
                    return true;
                }
                if d.type_node().is_some() || f.kind() == Kind::MethodDeclaration {
                    return false;
                }
                let t = self.c.get_contextual_type_exported(f, tsrs_checker::ContextFlags::None);
                t.and_then(|t| t.symbol()).is_some_and(|s| !s.declarations().is_empty() && s.declarations().iter().all(|&d| in_dts(d)))
            }
            _ => false,
        }
    }

    /// `wrap` of a value a .d.ts describes when `ext`: no check, a mark where a check (of it, or of what an untyped one is
    /// given to) would be.
    fn wrap_ext(&mut self, n: P<Node>, kind: TK, t: P<tsrs_checker::Type>, extra: u8, ext: bool, e: HExpr) -> HExpr {
        if !ext && (types::mode().debug() || !kind.distrusted()) {
            return self.wrap(n, kind, t, extra, e);
        }
        // (the properties of an object that `as` gave its type are no more trusted than it)
        let object = kind == TK::As && matches!(e.k, EK::Read(_) | EK::Loc(..));
        if tf_of(t).is_none() && !t.flags().intersects(TypeFlags::Any | TypeFlags::Unknown) && !object {
            return e;
        }
        let c = TChk { tf: 0, kind, mode: types::mode(), known: false, off: self.loc(n), at: String::new(), desc: String::new(), exp: String::new(), field: None };
        HExpr { ty: e.ty, k: EK::TypeChk(Box::new(e), Box::new(c)) }
    }

    fn chk(&mut self, n: P<Node>, kind: TK, t: P<tsrs_checker::Type>, extra: u8) -> Option<TChk> {
        if !kind.selected() {
            return None;
        }
        let (tf, desc) = self.fact(t, extra)?;
        let off = self.loc(n);
        let (mode, known) = (types::mode(), types::known_only());
        if !mode.debug() {
            return Some(TChk { tf, kind, mode, known, off, at: String::new(), desc, exp: String::new(), field: None });
        }
        let text = &self.file.text()[..off as usize];
        let line = text.bytes().filter(|&b| b == b'\n').count() + 1;
        let at = format!("{}:{line}:{}", self.file.file_name(), text.len() - text.rfind('\n').map_or(0, |p| p + 1) + 1);
        let exp = if tf != 0 { types::tf_name(tf).replace('|', " | ") } else { self.c.type_to_string_exported(t).chars().take(100).collect() };
        Some(TChk { tf, kind, mode, known, off, at, desc, exp, field: None })
    }

    fn wrap(&mut self, n: P<Node>, kind: TK, t: P<tsrs_checker::Type>, extra: u8, e: HExpr) -> HExpr {
        match self.chk(n, kind, t, extra) {
            Some(c) => HExpr { ty: e.ty, k: EK::TypeChk(Box::new(e), Box::new(c)) },
            None => e,
        }
    }

    /// `x as T`, or an untyped value given a type: is there anything the type adds to what the value's own says?
    fn wrap_cast(&mut self, n: P<Node>, t: P<tsrs_checker::Type>, from: P<tsrs_checker::Type>, e: HExpr) -> HExpr {
        let adds = match (tf_of(t), tf_of(from)) {
            (Some(a), Some(b)) => b & !a != 0,
            _ => t != from,
        };
        if adds { self.wrap_ext(n, TK::As, t, 0, false, e) } else { e }
    }

    /// The value of expression `n`, lowered to `e`, with its check point.
    pub(super) fn typed(&mut self, n: P<Node>, e: HExpr) -> HExpr {
        let e = self.field_num(n, e);
        let e = self.field_store(n, e);
        let e = self.elem_hint(n, e);
        if types::mode() == types::Mode::Stat {
            return self.stat(n, e);
        }
        if !self.types_on() {
            return e;
        }
        let e = self.typed_expr(n, e);
        // `const x: T = <any>`
        if let Some(d) = n.parent()
            && d.kind() == Kind::VariableDeclaration
            && d.initializer() == Some(n)
            && let Some(ann) = d.type_node()
            && !matches!(e.k, EK::TypeChk(..))
        {
            let from = self.c.get_type_at_location(n);
            if from.flags().intersects(TypeFlags::Any | TypeFlags::Unknown) {
                let t = self.c.get_type_at_location(ann);
                return self.wrap_cast(n, t, from, e);
            }
        }
        e
    }

    /// §11.2, the storage kind of a declared field (w-v2slot): a read `o.k` of a class's instance field declared `number`
    /// (its declared type, not narrowed; `x?`, `x!`, `declare`, static and private fields excluded) gets a release check
    /// point (`TK::Field`): the solve takes the value as a number, the read checks the tag once and throws a TypeError for
    /// another value (a type lie: `any`, `as`, .js code). The point names the declaring class's constructor and the key; the
    /// solve uses it only when that constructor's init prefix stores the key before anything can read it (predict_class.rs
    /// `field_ok`), else the point is nothing. Here: the program has strictNullChecks, the declaring file is TypeScript, and
    /// no ancestor's constructor can run code that reads `this` (`this_closed`): an override could read the field first.
    fn field_num(&mut self, n: P<Node>, e: HExpr) -> HExpr {
        let get = |e: &HExpr| matches!(&e.k, EK::Get(..)) || matches!(&e.k, EK::Loc(_, x) if matches!(x.k, EK::Get(..)));
        if n.kind() != Kind::PropertyAccessExpression || !get(&e) || !types::field_trust() || n.flags().intersects(NodeFlags::OptionalChain) {
            return e;
        }
        let name = n.as_property_access_expression().name;
        let Some(s) = self.c.get_symbol_at_location_exported(name) else { return e };
        match self.num_field(s) {
            Some(f) => self.field_point(n, f, "", e),
            None => e,
        }
    }

    /// `field_num` for an object binding pattern's element `{ k }` / `{ k: x }` (`const { A, B } = this`): the property `k`
    /// of the pattern's type (the destructured value's declared type, as for `o.k`), when that is such a number field.
    pub(super) fn field_num_bind(&mut self, pat: P<Node>, at: P<Node>, k: &str, e: HExpr) -> HExpr {
        if !types::field_trust() || k.is_empty() {
            return e;
        }
        let t = self.c.get_type_at_location(pat);
        let s = match self.c.get_property_of_type_exported(t, k) {
            Some(s) => Some(s),
            None => {
                let a = self.c.get_apparent_type_exported(t);
                self.c.get_property_of_type_exported(a, k)
            }
        };
        let Some(s) = s else { return e };
        match self.num_field(s) {
            Some(f) => self.field_point(at, f, "", e),
            None => e,
        }
    }

    /// An element read `o.f[i]` of a class instance field declared `string[]` / `readonly string[]` (a TypeScript file of the
    /// program, not .d.ts / .js / lib): a `Kind::Hint` point. Nothing is trusted — elements can change without a store to
    /// the field (push, index stores, an alias), so no entry check can stand for them; the point only tells the lowering of a
    /// `.length` read of the value that a string is what to try first, inline, with the generic read behind it (lir.rs).
    fn elem_hint(&mut self, n: P<Node>, e: HExpr) -> HExpr {
        if n.kind() != Kind::ElementAccessExpression || !types::elem_hint() || matches!(e.k, EK::TypeChk(..)) || n.flags().intersects(NodeFlags::OptionalChain) {
            return e;
        }
        let o = strip(n.expression().unwrap());
        if o.kind() != Kind::PropertyAccessExpression {
            return e;
        }
        let Some(s) = self.c.get_symbol_at_location_exported(o.as_property_access_expression().name) else { return e };
        if !s.flags().intersects(SymbolFlags::Property) || s.flags().intersects(SymbolFlags::Accessor) || s.declarations().len() != 1 {
            return e;
        }
        let Some(d) = s.value_declaration().filter(|d| d.kind() == Kind::PropertyDeclaration && !tsrs_ast::has_static_modifier(*d)) else { return e };
        let Some(sf) = tsrs_ast::get_source_file_of_node(d) else { return e };
        if sf.is_declaration_file() || super::super::npm::is_js(sf) || super::super::nodelib::is_lib_file(sf) {
            return e;
        }
        let Some(mut t) = d.type_node() else { return e };
        if t.kind() == Kind::TypeOperator {
            t = t.as_type_operator_node().type_;
        }
        if t.kind() != Kind::ArrayType || super::declpath::ann_kinds(t.as_array_type_node().element_type) != Some(P_STR) {
            return e;
        }
        let c = TChk { tf: P_STR, kind: TK::Hint, mode: types::Mode::Off, known: false, off: self.loc(n), at: String::new(), desc: String::new(), exp: String::new(), field: None };
        HExpr { ty: e.ty, k: EK::TypeChk(Box::new(e), Box::new(c)) }
    }

    /// The write side of `field_num` (2026-12-09, rule (b)): the value stored by `o.k = v`, or a field's initializer
    /// `k: number = v`, where k is such a field and v's own type is number (not `any`) gets the same point — a value that
    /// is not a number is a type lie, loud at the store. (A store of an `any` value has no point: it is checked by the slot
    /// kind at run time, and a value of another kind moves the object out of its kinded class, rt/tsn2_kind.h.)
    fn field_store(&mut self, n: P<Node>, e: HExpr) -> HExpr {
        if !types::slot_kind() || matches!(e.k, EK::TypeChk(..)) {
            return e;
        }
        let Some(p) = n.parent() else { return e };
        let s = match p.kind() {
            Kind::BinaryExpression => {
                let b = p.as_binary_expression();
                if b.operator_token.kind() != Kind::EqualsToken || b.right.get() != n || b.left.kind() != Kind::PropertyAccessExpression || b.left.flags().intersects(NodeFlags::OptionalChain) {
                    return e;
                }
                self.c.get_symbol_at_location_exported(b.left.as_property_access_expression().name)
            }
            Kind::PropertyDeclaration if p.initializer() == Some(n) => match p.name() {
                Some(x) => self.c.get_symbol_at_location_exported(x),
                None => None,
            },
            _ => None,
        };
        let Some(s) = s else { return e };
        let Some(f) = self.num_field(s) else { return e };
        if tf_of(self.c.get_type_at_location(n)) != Some(P_NUM) {
            return e;
        }
        self.field_point(n, f, "the value stored in ", e)
    }

    /// (declaring constructor, key) of a class instance field declared `number` that `field_num` trusts, for its symbol.
    fn num_field(&mut self, s: P<Symbol>) -> Option<(u64, String)> {
        if !s.flags().intersects(SymbolFlags::Property) || s.flags().intersects(SymbolFlags::Optional | SymbolFlags::Accessor) || s.declarations().len() != 1 {
            return None;
        }
        let d = s.value_declaration()?;
        let class = match d.kind() {
            Kind::PropertyDeclaration
                if !tsrs_ast::has_static_modifier(d)
                    && !tsrs_ast::has_syntactic_modifier(d, tsrs_ast::ModifierFlags::Ambient)
                    && !d.flags().intersects(NodeFlags::Ambient)
                    && d.postfix_token().is_none()
                    && d.name().is_some_and(|x| x.kind() == Kind::Identifier) =>
            {
                d.parent()
            }
            Kind::Parameter if d.question_token().is_none() && tsrs_ast::get_combined_modifier_flags(d).intersects(tsrs_ast::ModifierFlags::ParameterPropertyModifier) => d.parent().and_then(|k| k.parent()),
            _ => None,
        };
        let class = class.filter(|c| matches!(c.kind(), Kind::ClassDeclaration | Kind::ClassExpression))?;
        let sf = tsrs_ast::get_source_file_of_node(class)?;
        if sf.is_declaration_file() || super::super::npm::is_js(sf) || super::super::nodelib::is_lib_file(sf) {
            return None;
        }
        if tf_of(self.c.get_type_of_symbol_exported(s)) != Some(P_NUM) || !self.ancestors_closed(class, 0, &mut Vec::new()) {
            return None;
        }
        Some((super::class::ctor_ids(sf.file_name(), class).0.0, s.name().to_string()))
    }

    fn field_point(&mut self, n: P<Node>, (owner, k): (u64, String), what: &str, e: HExpr) -> HExpr {
        let mode = if super::super::predict::contract::mode() == 2 { types::Mode::Report } else { types::Mode::On };
        let c = TChk { tf: P_NUM, kind: TK::Field, mode, known: false, off: self.loc(n), at: String::new(), desc: if mode.debug() { "n".into() } else { String::new() }, exp: if mode.debug() { format!("number ({what}field {k})") } else { String::new() }, field: Some((owner, k)) };
        HExpr { ty: e.ty, k: EK::TypeChk(Box::new(e), Box::new(c)) }
    }

    /// `return e` (or an arrow's expression body) in function `f` whose return type is annotated with primitive types only
    /// (`: number`, `: string | undefined`): a check point there (`Kind::Ret`, mode On: a lie throws a TypeError), so the
    /// solve gives the callers the declared kinds (predict.rs NK::Ret) and they read the result unchecked. TypeScript files of
    /// the program only (not .d.ts / .js / lib), strictNullChecks, not async / generator functions or constructors.
    pub(super) fn ret_chk(&mut self, f: P<Node>, e: HExpr, at: P<Node>) -> HExpr {
        if !types::ret_trust() || matches!(e.k, EK::TypeChk(..)) {
            return e;
        }
        if !matches!(f.kind(), Kind::FunctionDeclaration | Kind::FunctionExpression | Kind::ArrowFunction | Kind::MethodDeclaration | Kind::GetAccessor)
            || tsrs_ast::functionflags::get_function_flags(Some(f)).intersects(tsrs_ast::functionflags::FunctionFlags::Generator | tsrs_ast::functionflags::FunctionFlags::Async)
        {
            return e;
        }
        let Some(tf) = f.type_node().and_then(super::declpath::ann_kinds) else { return e };
        if tf == 0 || tf & (P_NUM | P_STR | P_BOOL) == 0 {
            return e;
        }
        let Some(sf) = tsrs_ast::get_source_file_of_node(f) else { return e };
        if sf.is_declaration_file() || super::super::npm::is_js(sf) || super::super::nodelib::is_lib_file(sf) {
            return e;
        }
        let c = TChk { tf, kind: TK::Ret, mode: types::Mode::On, known: false, off: self.loc(at), at: String::new(), desc: String::new(), exp: String::new(), field: None };
        HExpr { ty: e.ty, k: EK::TypeChk(Box::new(e), Box::new(c)) }
    }

    /// No constructor of class `c`'s ancestors can run code that sees `this` (field initializers, parameter defaults and
    /// statements mention `this` only as `this.k = <expression without this>`, no setter of such a k): a field of `c` cannot
    /// be read before `c`'s own initialization.
    /// `acc`: the names of the accessors of the classes below (from the field's class up): a store `this.k = e` or a read
    /// `this.k` in an ancestor's constructor runs such an accessor with `this`.
    fn ancestors_closed(&mut self, c: P<Node>, depth: u32, acc: &mut Vec<String>) -> bool {
        fn accessors(c: P<Node>, acc: &mut Vec<String>) {
            for &m in c.members() {
                // (a computed name may be any key: "" stands for every name)
                if matches!(m.kind(), Kind::SetAccessor | Kind::GetAccessor) && let Some(x) = m.name() {
                    acc.push(if x.kind() == Kind::ComputedPropertyName { String::new() } else { x.text().to_string() });
                }
            }
        }
        if depth == 0 {
            accessors(c, acc);
        }
        let Some(h) = tsrs_ast::get_class_extends_heritage_element(c) else { return true };
        if depth > 16 {
            return false;
        }
        let Some(x) = h.expression() else { return false };
        let Some(mut s) = self.c.get_symbol_at_location_exported(x) else { return false };
        if s.flags().intersects(SymbolFlags::Alias) {
            s = self.c.get_aliased_symbol(s);
        }
        let Some(a) = s.value_declaration().filter(|a| matches!(a.kind(), Kind::ClassDeclaration | Kind::ClassExpression)) else { return false };
        if tsrs_ast::get_source_file_of_node(a).is_none_or(|f| f.is_declaration_file()) {
            return false;
        }
        fn has_this(n: P<Node>) -> bool {
            if matches!(n.kind(), Kind::ThisKeyword | Kind::SuperKeyword) {
                return true;
            }
            let mut found = false;
            n.for_each_child(&mut |ch| {
                found |= has_this(ch);
                found
            });
            found
        }
        accessors(a, acc);
        let setters: &Vec<String> = acc;
        // `this.j` read in a constructor statement, j stored by an earlier `this.j = e` of that constructor and no accessor
        // of the chain named j: an own data property, the read runs no code (HashMD's `this.view = createView(this.buffer)`)
        fn this_only_reads(n: P<Node>, stored: &[String]) -> bool {
            if n.kind() == Kind::PropertyAccessExpression && n.as_property_access_expression().expression.kind() == Kind::ThisKeyword {
                let k = n.as_property_access_expression().name.text();
                let called = n.parent().is_some_and(|p| p.kind() == Kind::CallExpression && p.as_call_expression().expression == n);
                return !called && stored.iter().any(|s| s == k);
            }
            if matches!(n.kind(), Kind::ThisKeyword | Kind::SuperKeyword) {
                return false;
            }
            // (a function or class inside sees its own `this`, or captures this one: not looked into)
            if matches!(n.kind(), Kind::FunctionExpression | Kind::ArrowFunction | Kind::ClassExpression | Kind::FunctionDeclaration | Kind::ClassDeclaration) {
                return !has_this(n);
            }
            let mut ok = true;
            n.for_each_child(&mut |ch| {
                ok &= this_only_reads(ch, stored);
                !ok
            });
            ok
        }
        let mut stored: Vec<String> = Vec::new();
        for &m in a.members() {
            if m.kind() == Kind::PropertyDeclaration && !tsrs_ast::has_static_modifier(m) && m.initializer().is_some_and(has_this) {
                return false;
            }
        }
        if let Some(k) = super::class::ctor_node(a) {
            if k.parameters().iter().any(|&p| p.initializer().is_some_and(has_this)) {
                return false;
            }
            for &st in k.body().unwrap().statements() {
                if !has_this(st) {
                    continue;
                }
                // `super(args)` (the ancestors below are checked next), `this.k = e`
                let ok = st.kind() == Kind::ExpressionStatement && {
                    let x = st.expression().unwrap();
                    if x.kind() == Kind::CallExpression && x.as_call_expression().expression.kind() == Kind::SuperKeyword {
                        !x.as_call_expression().arguments.nodes().iter().any(|&a| has_this(a))
                    } else if x.kind() == Kind::BinaryExpression && x.as_binary_expression().operator_token.kind() == Kind::EqualsToken {
                        let (l, r) = (x.as_binary_expression().left, x.as_binary_expression().right.get());
                        let ok = l.kind() == Kind::PropertyAccessExpression
                            && l.as_property_access_expression().expression.kind() == Kind::ThisKeyword
                            && !setters.iter().any(|s| s.is_empty() || s == l.as_property_access_expression().name.text())
                            && (!has_this(r) || this_only_reads(r, &stored));
                        if ok {
                            stored.push(l.as_property_access_expression().name.text().to_string());
                        }
                        ok
                    } else {
                        false
                    }
                };
                if !ok {
                    return false;
                }
            }
        }
        self.ancestors_closed(a, depth + 1, acc)
    }

    /// `Mode::Stat`: the receiver of a property operation, with what its type is.
    fn stat(&mut self, n: P<Node>, e: HExpr) -> HExpr {
        if matches!(e.k, EK::TypeChk(..) | EK::Global(_)) || !n.parent().is_some_and(|p| matches!(p.kind(), Kind::PropertyAccessExpression | Kind::ElementAccessExpression) && p.expression() == Some(n)) {
            return e;
        }
        let desc = if super::super::nodelib::is_lib_file(self.file) {
            "lib".into()
        } else if super::super::npm::is_js(self.file) {
            "js".into()
        } else {
            let t = self.c.get_type_at_location(n);
            let class = t.symbol().is_some_and(|s| s.flags().intersects(SymbolFlags::Class));
            match n.kind() {
                Kind::ThisKeyword if class || t.flags().intersects(TypeFlags::TypeParameter) => "this".into(),
                Kind::ThisKeyword => "this-other".into(),
                _ => self.category(t),
            }
        };
        let c = TChk { tf: 0, kind: TK::Recv, mode: types::Mode::Stat, known: false, off: self.loc(n), at: String::new(), desc, exp: String::new(), field: None };
        HExpr { ty: e.ty, k: EK::TypeChk(Box::new(e), Box::new(c)) }
    }

    fn category(&mut self, t: P<tsrs_checker::Type>) -> String {
        use tsrs_checker::SignatureKind;
        let f = t.flags();
        if f.intersects(TypeFlags::Union) {
            let mut all: Vec<String> = Vec::new();
            for &m in t.types() {
                if !m.flags().intersects(TypeFlags::Undefined | TypeFlags::Null) {
                    let c = self.category(m);
                    if !all.contains(&c) {
                        all.push(c);
                    }
                }
            }
            return if all.len() == 1 { all.pop().unwrap() } else { "union".into() };
        }
        let s = if f.intersects(TypeFlags::Any | TypeFlags::Unknown) {
            "any"
        } else if f.intersects(TypeFlags::StringLike | TypeFlags::NumberLike | TypeFlags::BooleanLike | TypeFlags::BigIntLike) {
            "primitive"
        } else if f.intersects(TypeFlags::Intersection) {
            "intersection"
        } else if !f.intersects(TypeFlags::Object) {
            "generic"
        } else if self.c.is_array_type_exported(t) || tsrs_checker::is_tuple_type_exported(t) {
            "array"
        } else if !self.c.get_signatures_of_type_exported(t, SignatureKind::Call).is_empty() || !self.c.get_signatures_of_type_exported(t, SignatureKind::Construct).is_empty() {
            "function"
        } else {
            match t.symbol() {
                Some(s) if !s.declarations().is_empty() && s.declarations().iter().all(|&d| in_dts(d)) => "dts",
                Some(s) if s.flags().intersects(SymbolFlags::Class) => "class",
                Some(s) if s.flags().intersects(SymbolFlags::ValueModule | SymbolFlags::NamespaceModule | SymbolFlags::Enum) => "module",
                _ => "interface",
            }
        };
        s.into()
    }

    fn typed_expr(&mut self, n: P<Node>, mut e: HExpr) -> HExpr {
        match n.kind() {
            Kind::Identifier | Kind::PropertyAccessExpression | Kind::ElementAccessExpression => {
                let kind = match &e.k {
                    EK::Read(Var::Local(_)) | EK::Undef | EK::Num(_) | EK::Str(_) | EK::FuncRef(_) | EK::TypeChk(..) => return e,
                    EK::Read(Var::Cell(_)) => Some(TK::Cap),
                    EK::Read(Var::Module(_)) | EK::Global(_) => Some(TK::Mod),
                    _ => None,
                };
                match self.read_tf(n) {
                    Some((k, t, extra)) => {
                        let ext = self.ext(n, 0);
                        self.wrap_ext(n, kind.unwrap_or(k), t, extra, ext, e)
                    }
                    None => e,
                }
            }
            Kind::CallExpression => {
                let callee = strip(n.as_call_expression().expression);
                let name = if callee.kind() == Kind::PropertyAccessExpression { callee.as_property_access_expression().name } else { callee };
                if let Some(s) = self.c.get_symbol_at_location_exported(name)
                    && s.declarations().iter().any(|&d| in_js(d))
                {
                    return e;
                }
                let t = self.c.get_type_at_location(n);
                let ext = self.ext(n, 0);
                self.wrap_ext(n, TK::Call, t, 0, ext, e)
            }
            Kind::AwaitExpression => {
                let t = self.c.get_type_at_location(n);
                let ext = self.ext(n, 0);
                self.wrap_ext(n, TK::Await, t, 0, ext, e)
            }
            Kind::AsExpression | Kind::TypeAssertionExpression => {
                let x = n.expression().unwrap();
                let (t, from) = (self.c.get_type_at_location(n), self.c.get_type_at_location(x));
                self.wrap_cast(n, t, from, e)
            }
            Kind::NonNullExpression => {
                let t = self.c.get_type_at_location(n);
                self.wrap_ext(n, TK::NonNull, t, 0, false, e)
            }
            Kind::PrefixUnaryExpression | Kind::PostfixUnaryExpression | Kind::BinaryExpression => {
                let Some(p) = place_of(&mut e) else { return e };
                let var = match p {
                    Place::Var(Var::Local(_)) => return e,
                    Place::Var(Var::Cell(_)) => Some(TK::Cap),
                    _ => None,
                };
                let target = strip(match n.kind() {
                    Kind::PrefixUnaryExpression => n.as_prefix_unary_expression().operand,
                    Kind::PostfixUnaryExpression => n.as_postfix_unary_expression().operand,
                    _ => n.as_binary_expression().left,
                });
                if !self.ext(target, 0)
                    && let Some((k, t, extra)) = self.read_tf(target)
                    && (types::mode().debug() || !k.distrusted())
                    && let Some(c) = self.chk(target, var.unwrap_or(k), t, extra)
                    && let Some(p) = place_of(&mut e)
                {
                    let inner = std::mem::replace(p, Place::Var(Var::Local(DeclId(0))));
                    *p = Place::Typed(Box::new(inner), Box::new(c));
                }
                e
            }
            _ => e,
        }
    }

    /// The value bound to the name of declaration `d` (a parameter, a pattern's element, a for-of variable).
    pub(super) fn typed_binding(&mut self, d: P<Node>, name: P<Node>, v: HExpr) -> HExpr {
        if !self.types_on() || types::mode() == types::Mode::Stat {
            return v;
        }
        let kind = match d.kind() {
            Kind::Parameter if d.type_node().is_some() => TK::Param,
            Kind::Parameter => TK::Ctx,
            Kind::BindingElement if d.parent().is_some_and(|p| p.kind() == Kind::ArrayBindingPattern) => TK::Elem,
            Kind::BindingElement => TK::Prop,
            Kind::VariableDeclaration if d.parent().and_then(|l| l.parent()).is_some_and(|s| s.kind() == Kind::ForOfStatement) => TK::Iter,
            _ => return v,
        };
        let Some(s) = self.c.get_symbol_at_location_exported(name) else { return v };
        let extra = if kind == TK::Elem && d.initializer().is_none() { P_UNDEF } else { 0 };
        let t = self.c.get_type_of_symbol_exported(s);
        let ext = self.ext_decl(d, 0);
        self.wrap_ext(name, kind, t, extra, ext, v)
    }

    /// A plain parameter: its variable and, with a type fact, the check in the prologue.
    pub(super) fn typed_param(&mut self, p: P<Node>, pro: &mut Vec<HStmt>) -> Var {
        let v = self.var_of(self.decl(p));
        if !self.types_on() || p.as_parameter_declaration().dot_dot_dot_token().is_some() {
            return v;
        }
        // a captured one: the cell only ever holds the checked value
        let from = if matches!(v, Var::Cell(_)) { self.tmp(p, "param") } else { v };
        let e = self.typed_binding(p, p.name().unwrap(), HExpr { k: EK::Read(from), ty: HTy::Other });
        if !matches!(e.k, EK::TypeChk(..)) {
            return v;
        }
        pro.push(HStmt::Let(from, Some(e)));
        if let Var::Cell(d) = v {
            pro.push(HStmt::Cells(vec![d]));
            pro.push(HStmt::Let(v, Some(HExpr { k: EK::Read(from), ty: HTy::Other })));
        }
        from
    }
}
