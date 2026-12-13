//! The `arguments` object (ECMA-262 10.4.4; modules are strict code: an unmapped arguments object).
//!
//! A function whose body (or an arrow inside it) reads `arguments` takes its whole argument list as one rest array:
//! its parameters are bound from that array in the prologue (`tsn2_arg_at` / `tsn2_args_from`), then the object is made
//! once (`tsn2_make_arguments`, rt/tsn2_args.h) into a variable of the function (a cell when an arrow uses it).

use super::*;
use pattern::Prim;

fn mk(k: EK) -> HExpr {
    HExpr { k, ty: HTy::Other }
}

/// The variable holding the arguments object of function `f`.
pub fn args_id(file: &str, f: P<Node>) -> DeclId {
    let mut h = crate::driver::Fnv::new();
    h.field(crate::hir::id_file(file).as_bytes()).field(&f.pos().source_offset().unwrap_or(0).to_le_bytes()).field(b"<arguments>");
    DeclId(u64::from_str_radix(&h.hex()[..16], 16).unwrap_or(0))
}

/// `arguments` at n is a reference to the arguments object: the identifier in expression position, not bound by a
/// declaration of the program.
fn is_args_ref(c: &mut Checker, n: P<Node>) -> bool {
    if n.kind() != Kind::Identifier || n.text() != "arguments" {
        return false;
    }
    if let Some(p) = n.parent() {
        if matches!(p.kind(), Kind::LabeledStatement | Kind::BreakStatement | Kind::ContinueStatement) {
            return false;
        }
        if p.kind() != Kind::ShorthandPropertyAssignment && p.name() == Some(n) {
            return false;
        }
    }
    c.get_symbol_at_location_exported(n).is_none_or(|s| s.declarations().is_empty())
}

/// Whether some `arguments` reference in f's body (arrows included, other functions and classes excluded) is f's.
fn walk_args(c: &mut Checker, n: P<Node>) -> bool {
    let mut kids = Vec::new();
    n.for_each_child(&mut |k| {
        kids.push(k);
        false
    });
    kids.into_iter().any(|k| {
        if is_args_ref(c, k) {
            return true;
        }
        let opaque = matches!(k.kind(), Kind::ClassDeclaration | Kind::ClassExpression) || (is_fn(k.kind()) && k.kind() != Kind::ArrowFunction);
        !opaque && walk_args(c, k)
    })
}

/// Unwrap parentheses and TypeScript type-only wrappers upward while `n` is the wrapped expression.
fn unwrap_ts_up(mut n: P<Node>) -> P<Node> {
    while let Some(p) = n.parent() {
        if matches!(p.kind(), Kind::ParenthesizedExpression | Kind::AsExpression | Kind::NonNullExpression | Kind::SatisfiesExpression | Kind::TypeAssertionExpression)
            && p.expression() == Some(n)
        {
            n = p;
        } else {
            break;
        }
    }
    n
}

/// Unwrap parentheses and TypeScript type-only wrappers downward.
fn unwrap_ts_down(mut n: P<Node>) -> P<Node> {
    while matches!(n.kind(), Kind::ParenthesizedExpression | Kind::AsExpression | Kind::NonNullExpression | Kind::SatisfiesExpression | Kind::TypeAssertionExpression) {
        n = n.expression().unwrap();
    }
    n
}

fn is_assign_token(k: Kind) -> bool {
    k == Kind::EqualsToken
        || ast_is_compound(k)
        || matches!(k, Kind::AmpersandAmpersandEqualsToken | Kind::BarBarEqualsToken | Kind::QuestionQuestionEqualsToken)
}

/// True when expression `n` sits in a write target (`=`, compound/logical assignment, destructuring assignment, for-in/of).
fn in_assign_lhs(n: P<Node>) -> bool {
    let mut cur = n;
    while let Some(p) = cur.parent() {
        match p.kind() {
            Kind::ParenthesizedExpression | Kind::AsExpression | Kind::NonNullExpression | Kind::SatisfiesExpression | Kind::TypeAssertionExpression | Kind::SpreadElement | Kind::SpreadAssignment
                if p.expression() == Some(cur) =>
            {
                cur = p;
            }
            Kind::ArrayLiteralExpression | Kind::ObjectLiteralExpression => cur = p,
            Kind::ShorthandPropertyAssignment if p.name() == Some(cur) => cur = p,
            Kind::PropertyAssignment if p.initializer() == Some(cur) => cur = p,
            Kind::BinaryExpression => {
                let b = p.as_binary_expression();
                if is_assign_token(b.operator_token.kind()) && b.left == cur {
                    return true;
                }
                return false;
            }
            Kind::ForInStatement | Kind::ForOfStatement if p.initializer() == Some(cur) => return true,
            _ => return false,
        }
    }
    false
}

/// True when `n` is written to, deleted, or called as a method/constructor/tag (`arguments[0]()` passes `arguments` as `this`).
fn is_write_delete_or_callee(n: P<Node>) -> bool {
    let top = unwrap_ts_up(n);
    if in_assign_lhs(top) {
        return true;
    }
    let Some(p) = top.parent() else { return false };
    match p.kind() {
        Kind::DeleteExpression => true,
        Kind::CallExpression => p.as_call_expression().expression == top,
        Kind::NewExpression => p.as_new_expression().expression == top,
        Kind::TaggedTemplateExpression => p.as_tagged_template_expression().tag == top,
        Kind::PrefixUnaryExpression => matches!(p.as_prefix_unary_expression().operator, Kind::PlusPlusToken | Kind::MinusMinusToken),
        Kind::PostfixUnaryExpression => matches!(p.as_postfix_unary_expression().operator, Kind::PlusPlusToken | Kind::MinusMinusToken),
        _ => false,
    }
}

/// Simple parameter list (ECMA-262 10.2.11: mapped arguments in sloppy mode only when no defaults, rest, or patterns, and distinct names).
fn simple_params(f: P<Node>) -> bool {
    let mut names = rustc_hash::FxHashSet::default();
    for &p in f.parameters() {
        let Some(nm) = p.name() else { return false };
        if nm.kind() == Kind::Identifier && nm.text() == "this" {
            continue;
        }
        if nm.kind() != Kind::Identifier || p.initializer().is_some() || p.as_parameter_declaration().dot_dot_dot_token().is_some() || !names.insert(nm.text()) {
            return false;
        }
    }
    true
}

impl Lower<'_> {
    pub(super) fn is_sloppy(&self, n: P<Node>) -> bool {
        (self.npm.is_cjs(self.file) || !tsrs_ast::is_external_module(self.file)) && !is_strict(n)
    }

    /// Collects `(written_param_ids, read_after_body_param_ids, args_may_mutate)` across `f`'s subtree.
    fn scan_param_mutations(&mut self, f: P<Node>, param_ids: &rustc_hash::FxHashSet<DeclId>, param_names: &rustc_hash::FxHashMap<&str, DeclId>) -> (rustc_hash::FxHashSet<DeclId>, rustc_hash::FxHashSet<DeclId>, bool) {
        let mut written = rustc_hash::FxHashSet::default();
        let mut read = rustc_hash::FxHashSet::default();
        let mut args_mut = false;
        let Some(body) = f.body() else { return (written, read, args_mut) };
        if body.kind() == Kind::Block {
            // hoisted function declarations or `var p = init` / `for (var p in/of ...)` redeclaring a parameter
            for &s in body.statements() {
                if s.kind() == Kind::FunctionDeclaration
                    && let Some(nm) = s.name().filter(|x| x.kind() == Kind::Identifier)
                    && let Some(&pid) = param_names.get(nm.text())
                {
                    written.insert(pid);
                }
            }
            let mut vdecls = Vec::new();
            for &s in body.statements() {
                vars::var_decls(s, &mut vdecls);
            }
            for d in vdecls {
                let bid = self.binding_id(d);
                if param_ids.contains(&bid) {
                    let has_write = match d.kind() {
                        Kind::VariableDeclaration => d.initializer().is_some() || vars::in_for_in_of_head(d),
                        Kind::BindingElement => true,
                        _ => false,
                    };
                    if has_write {
                        written.insert(bid);
                    }
                }
            }
        }
        fn walk(l: &mut Lower<'_>, f: P<Node>, n: P<Node>, param_ids: &rustc_hash::FxHashSet<DeclId>, written: &mut rustc_hash::FxHashSet<DeclId>, read: &mut rustc_hash::FxHashSet<DeclId>, args_mut: &mut bool) {
            if is_args_ref(l.c, n) && this_owner(n) == Some(f) {
                // Any non-readonly escape or direct write of `arguments` may mutate `arguments[i]`
                let top = unwrap_ts_up(n);
                let ro = match n.parent() {
                    Some(p) if p.kind() == Kind::PropertyAccessExpression && p.question_dot_token().is_none() && p.as_property_access_expression().expression == n => !is_write_delete_or_callee(p),
                    Some(p) if p.kind() == Kind::ElementAccessExpression && p.question_dot_token().is_none() && p.as_element_access_expression().expression == n => !is_write_delete_or_callee(p),
                    _ => match top.parent() {
                        Some(p) if matches!(p.kind(), Kind::SpreadElement | Kind::ForOfStatement | Kind::ForInStatement) => true,
                        Some(p) if p.kind() == Kind::CallExpression => {
                            let ce = p.as_call_expression();
                            let cal = unwrap_ts_down(ce.expression);
                            // `.apply(ctx, arguments)` or `Array.prototype.{slice,join,concat}.call(arguments, ...)` only reads
                            cal.kind() == Kind::PropertyAccessExpression && {
                                let pa = cal.as_property_access_expression();
                                let m = pa.name.text();
                                (m == "apply" && ce.arguments.nodes().get(1) == Some(&top))
                                    || (m == "call" && ce.arguments.nodes().first() == Some(&top) && {
                                        let recv = unwrap_ts_down(pa.expression);
                                        recv.kind() == Kind::PropertyAccessExpression && matches!(recv.as_property_access_expression().name.text(), "slice" | "join" | "concat" | "toString" | "hasOwnProperty")
                                    })
                            }
                        }
                        _ => false,
                    },
                };
                if !ro {
                    *args_mut = true;
                }
            } else if n.kind() == Kind::Identifier {
                let skip = n.parent().is_some_and(|p| match p.kind() {
                    Kind::PropertyAccessExpression => p.as_property_access_expression().name == n,
                    Kind::PropertyAssignment | Kind::PropertySignature | Kind::MethodDeclaration => p.name() == Some(n),
                    Kind::MetaProperty | Kind::LabeledStatement | Kind::BreakStatement | Kind::ContinueStatement => true,
                    _ => false,
                });
                if !skip
                    && let Ok(Some(did)) = l.resolve(n)
                    && param_ids.contains(&did)
                {
                    let is_upd = n.parent().is_some_and(|p| {
                        let top = unwrap_ts_up(n);
                        top.parent().is_some_and(|tp| {
                            (tp.kind() == Kind::PrefixUnaryExpression && matches!(tp.as_prefix_unary_expression().operator, Kind::PlusPlusToken | Kind::MinusMinusToken))
                                || (tp.kind() == Kind::PostfixUnaryExpression && matches!(tp.as_postfix_unary_expression().operator, Kind::PlusPlusToken | Kind::MinusMinusToken))
                        }) || (p == top && false)
                    });
                    if is_upd || in_assign_lhs(n) {
                        written.insert(did);
                        // compound assignment / update also reads
                        let top = unwrap_ts_up(n);
                        if is_upd || top.parent().is_some_and(|tp| tp.kind() == Kind::BinaryExpression && tp.as_binary_expression().operator_token.kind() != Kind::EqualsToken) {
                            read.insert(did);
                        }
                    } else if !n.parent().is_some_and(|p| matches!(p.kind(), Kind::VariableDeclaration | Kind::Parameter) && p.name() == Some(n)) {
                        read.insert(did);
                    }
                }
            }
            let mut kids = Vec::new();
            n.for_each_child(&mut |k| {
                kids.push(k);
                false
            });
            for k in kids {
                walk(l, f, k, param_ids, written, read, args_mut);
            }
        }
        walk(self, f, body, param_ids, &mut written, &mut read, &mut args_mut);
        (written, read, args_mut)
    }

    /// True when `r` (an `arguments` identifier owned by `f`) is the second argument of `callee.apply(thisArg, arguments)`
    /// on an ordinary value/method (not a module namespace import). Returns `(call_node, pa_expression, this_arg)`.
    fn match_apply_args_ref(&mut self, r: P<Node>) -> Option<(P<Node>, P<Node>, P<Node>)> {
        let arg_top = unwrap_ts_up(r);
        let call = arg_top.parent().filter(|x| x.kind() == Kind::CallExpression && x.question_dot_token().is_none())?;
        let ce = call.as_call_expression();
        let args = ce.arguments.nodes();
        if args.len() != 2 || args[1] != arg_top || args[0].kind() == Kind::SpreadElement || args[1].kind() == Kind::SpreadElement {
            return None;
        }
        let callee = unwrap_ts_down(ce.expression);
        if callee.kind() != Kind::PropertyAccessExpression || callee.question_dot_token().is_some() {
            return None;
        }
        let pa = callee.as_property_access_expression();
        if pa.name.kind() != Kind::Identifier || pa.name.text() != "apply" || pa.expression.kind() == Kind::SuperKeyword {
            return None;
        }
        if self.node_callee(callee).ok().flatten().is_some() || self.ns_member(callee).ok().flatten().is_some() {
            return None;
        }
        if self.cjs_call(call).ok().flatten().is_some()
            || self.require_resolve_call(call).ok().flatten().is_some()
            || self.created_require_call(call).ok().flatten().is_some()
            || self.get_builtin_module_call(call).ok().flatten().is_some()
            || self.builtin_module_table_call(call).ok().flatten().is_some()
        {
            return None;
        }
        Some((call, pa.expression, args[0]))
    }

    /// Whether `MakeArguments` can be elided for function `f` (BF-A):
    /// - ordinary synchronous non-arrow function (`GenKind::None`), no arrow inside `f` captures `arguments`;
    /// - strict mode / unmapped parameter list, OR no formal parameter of `f` is written anywhere in `f`;
    /// - every `arguments` reference of `f` is `arguments.length`, `arguments[idx]`, or at most one `fn.apply(thisArg, arguments)`.
    pub(super) fn can_elide_args(&mut self, f: P<Node>) -> bool {
        if f.kind() == Kind::ArrowFunction || f.kind() == Kind::ClassStaticBlockDeclaration || fn_kind(f) != GenKind::None {
            return false;
        }
        let fid = self.decl(f);
        if let Some(&b) = self.args_elide.get(&fid) {
            return b;
        }
        if !self.uses_args(f) {
            self.args_elide.insert(fid, false);
            return false;
        }
        // Sloppy soundness: if formal parameters are mapped (simple parameter list in sloppy code) and any formal
        // parameter is reassigned/mutated, keep MakeArguments + mapped parameter linkage.
        if self.is_sloppy(f) {
            if !simple_params(f) {
                // non-simple parameter list in sloppy mode: ECMA-262 10.2.11 creates an unmapped arguments object
            } else {
                let mut pids = rustc_hash::FxHashSet::default();
                let mut pnames = rustc_hash::FxHashMap::default();
                for &p in f.parameters() {
                    if let Some(nm) = p.name().filter(|x| x.kind() == Kind::Identifier && x.text() != "this") {
                        let d = self.decl(p);
                        pids.insert(d);
                        pnames.insert(nm.text(), d);
                    }
                }
                if !pids.is_empty() {
                    let (written, _, _) = self.scan_param_mutations(f, &pids, &pnames);
                    if !written.is_empty() {
                        self.args_elide.insert(fid, false);
                        return false;
                    }
                }
            }
        }
        let mut apply_calls = 0usize;
        fn check_refs(l: &mut Lower<'_>, f: P<Node>, n: P<Node>, in_arrow: bool, apply_calls: &mut usize) -> bool {
            let mut kids = Vec::new();
            n.for_each_child(&mut |k| {
                kids.push(k);
                false
            });
            for k in kids {
                if is_args_ref(l.c, k) {
                    if in_arrow {
                        return false;
                    }
                    let ok = match k.parent() {
                        Some(p)
                            if p.kind() == Kind::PropertyAccessExpression
                                && p.question_dot_token().is_none()
                                && p.as_property_access_expression().expression == k
                                && p.as_property_access_expression().name.kind() == Kind::Identifier
                                && p.as_property_access_expression().name.text() == "length"
                                && !is_write_delete_or_callee(p) =>
                        {
                            true
                        }
                        Some(p)
                            if p.kind() == Kind::ElementAccessExpression
                                && p.question_dot_token().is_none()
                                && p.as_element_access_expression().expression == k
                                && !is_write_delete_or_callee(p) =>
                        {
                            true
                        }
                        _ if l.match_apply_args_ref(k).is_some() => {
                            *apply_calls += 1;
                            *apply_calls <= 1
                        }
                        _ => false,
                    };
                    if !ok {
                        return false;
                    }
                    continue;
                }
                let opaque = matches!(k.kind(), Kind::ClassDeclaration | Kind::ClassExpression) || (is_fn(k.kind()) && k.kind() != Kind::ArrowFunction);
                if !opaque && !check_refs(l, f, k, in_arrow || k.kind() == Kind::ArrowFunction, apply_calls) {
                    return false;
                }
            }
            true
        }
        let ok = check_refs(self, f, f, false, &mut apply_calls);
        self.args_elide.insert(fid, ok);
        ok
    }

    /// Function f (of any module) uses its arguments object.
    pub(super) fn uses_args(&mut self, f: P<Node>) -> bool {
        let file = tsrs_ast::get_source_file_of_node(f).map(|x| x.file_name().to_string()).unwrap_or_default();
        let id = decl_id(&file, f);
        if let Some(&b) = self.args_users.get(&id) {
            return b;
        }
        let b = walk_args(self.c, f);
        self.args_users.insert(id, b);
        b
    }

    /// Capture scan: the function owning an `arguments` reference makes the object (unless elided); arrows in between capture it.
    pub(super) fn scan_args(&mut self, n: P<Node>, stack: &[DeclId]) {
        if !is_args_ref(self.c, n) {
            return;
        }
        let Some(f) = this_owner(n) else { return };
        let fid = self.decl(f);
        self.args_users.insert(fid, true);
        if self.can_elide_args(f) {
            return;
        }
        let aid = args_id(self.file.file_name(), f);
        self.capture(fid, aid, stack);
        if !self.args_mapped.contains_key(&fid) {
            let mut mapped = Vec::new();
            if self.is_sloppy(f) && simple_params(f) && fn_kind(f) == GenKind::None {
                let mut pids = rustc_hash::FxHashSet::default();
                let mut pnames = rustc_hash::FxHashMap::default();
                let mut ordered = Vec::new();
                let mut idx = 0u32;
                for &p in f.parameters() {
                    if let Some(nm) = p.name().filter(|x| x.kind() == Kind::Identifier && x.text() != "this") {
                        let d = self.decl(p);
                        pids.insert(d);
                        pnames.insert(nm.text(), d);
                        ordered.push((idx, d));
                        idx += 1;
                    }
                }
                if !pids.is_empty() {
                    let (written, read, args_mut) = self.scan_param_mutations(f, &pids, &pnames);
                    for (i, d) in ordered {
                        if written.contains(&d) || (args_mut && read.contains(&d)) {
                            self.captured.insert(d);
                            mapped.push((i, d));
                        }
                    }
                }
            }
            self.args_mapped.insert(fid, mapped);
        }
    }

    /// `arguments.length` / `arguments[idx]` when `MakeArguments` is elided for the enclosing function.
    pub(super) fn args_access(&mut self, n: P<Node>) -> Res<Option<EK>> {
        if n.question_dot_token().is_some() || is_write_delete_or_callee(n) {
            return Ok(None);
        }
        let Some(r) = n.expression() else { return Ok(None) };
        if !is_args_ref(self.c, r) {
            return Ok(None);
        }
        let Some(f) = this_owner(r) else { return Ok(None) };
        if !self.can_elide_args(f) {
            return Ok(None);
        }
        let all = self.tmp(f, "arguments");
        match n.kind() {
            Kind::PropertyAccessExpression if n.as_property_access_expression().name.kind() == Kind::Identifier && n.as_property_access_expression().name.text() == "length" => {
                Ok(Some(EK::Prim(Prim::ArgsLen, vec![mk(EK::Read(all))])))
            }
            Kind::ElementAccessExpression => {
                let k = self.expr(n.as_element_access_expression().argument_expression)?;
                Ok(Some(EK::Prim(Prim::ArgElem, vec![mk(EK::Read(all)), k])))
            }
            _ => Ok(None),
        }
    }

    /// `callee.apply(thisArg, arguments)` when `MakeArguments` is elided for the enclosing function.
    pub(super) fn args_apply_call(&mut self, n: P<Node>) -> Res<Option<EK>> {
        let ce = n.as_call_expression();
        let args = ce.arguments.nodes();
        if args.len() != 2 || n.question_dot_token().is_some() {
            return Ok(None);
        }
        let r = unwrap_ts_down(args[1]);
        if !is_args_ref(self.c, r) {
            return Ok(None);
        }
        let Some(f) = this_owner(r) else { return Ok(None) };
        if !self.can_elide_args(f) {
            return Ok(None);
        }
        let Some((_, target_ast, this_ast)) = self.match_apply_args_ref(r) else { return Ok(None) };
        let all = self.tmp(f, "arguments");
        let target = self.expr(target_ast)?;
        let this_e = self.expr(this_ast)?;
        let pure_this = matches!(
            &this_e.k,
            EK::This | EK::Undef | EK::Null | EK::Bool(_) | EK::Num(_) | EK::Str(_) | EK::BigInt(_) | EK::FuncRef(_) | EK::Read(Var::Local(_) | Var::Cell(_))
        );
        if pure_this {
            Ok(Some(EK::Prim(Prim::ApplyArgs, vec![target, this_e, mk(EK::Read(all))])))
        } else {
            let ft = self.tmp(n, "apfn");
            let mt = self.tmp(n, "apmt");
            let get_m = mk(EK::Get(Box::new(mk(EK::Read(ft))), Key::Name("apply".into())));
            let call = mk(EK::Prim(Prim::ApplyArgsM, vec![mk(EK::Read(ft)), mk(EK::Read(mt)), this_e, mk(EK::Read(all))]));
            Ok(Some(EK::Block(vec![HStmt::Let(ft, Some(target)), HStmt::Let(mt, Some(get_m))], Box::new(call))))
        }
    }

    /// An `arguments` reference: the object of the nearest non-arrow function.
    pub(super) fn arguments_ref(&mut self, n: P<Node>) -> Res<Option<EK>> {
        if !is_args_ref(self.c, n) {
            return Ok(None);
        }
        let Some(f) = this_owner(n) else { return Ok(None) };
        if !self.uses_args(f) || f.kind() == Kind::ClassStaticBlockDeclaration {
            return self.err(n, "`arguments` here");
        }
        Ok(Some(EK::Read(self.var_of(args_id(self.file.file_name(), f)))))
    }

    /// The parameters of function n (from params_full) when it uses `arguments`: one rest array of every argument, the
    /// declared parameters bound from it, then (when not elided) the arguments object; unchanged otherwise.
    pub(super) fn with_arguments(&mut self, n: P<Node>, ps: (Vec<Var>, Vec<HStmt>, bool)) -> Res<(Vec<Var>, Vec<HStmt>, bool)> {
        if n.kind() == Kind::ArrowFunction || !self.uses_args(n) {
            return Ok(ps);
        }
        let elide = self.can_elide_args(n);
        let (params, prologue, rest) = ps;
        let all = self.tmp(n, "arguments");
        let mut pre = Vec::new();
        let last = params.len().wrapping_sub(1);
        for (i, &p) in params.iter().enumerate() {
            let at = if rest && i == last { Prim::ArgsFrom } else { Prim::ArgAt };
            if let Var::Cell(d) = p {
                pre.push(HStmt::Cells(vec![d]));
            }
            pre.push(HStmt::Let(p, Some(mk(EK::Prim(at, vec![mk(EK::Read(all)), mk(EK::Num(i as f64))])))));
        }
        if !elide {
            let aid = args_id(self.file.file_name(), n);
            let av = self.var_of(aid);
            if let Var::Cell(d) = av {
                pre.push(HStmt::Cells(vec![d]));
            }
            pre.push(HStmt::Let(av, Some(mk(EK::Prim(Prim::MakeArguments, vec![mk(EK::Read(all))])))));
            pre.extend(prologue);
            return Ok((vec![all], pre, true));
        }
        pre.extend(prologue);
        Ok((vec![all], pre, true))
    }

    /// Emits sloppy-mode `Prim::MapArg` bindings after hoisted function declarations in `n`'s body have been instantiated.
    pub(super) fn emit_mapped_args(&self, n: P<Node>, out: &mut Vec<HStmt>) {
        let fid = self.decl(n);
        let Some(mapped) = self.args_mapped.get(&fid).cloned() else { return };
        if mapped.is_empty() {
            return;
        }
        let aid = args_id(self.file.file_name(), n);
        let av = self.var_of(aid);
        for (i, d) in mapped {
            let mk_id = |tag: &str| {
                let mut h = crate::driver::Fnv::new();
                h.field(crate::hir::id_file(self.file.file_name()).as_bytes())
                    .field(&n.pos().source_offset().unwrap_or(0).to_le_bytes())
                    .field(&i.to_le_bytes())
                    .field(tag.as_bytes());
                DeclId(u64::from_str_radix(&h.hex()[..16], 16).unwrap_or(0))
            };
            let get = HFunc {
                id: mk_id("<arg_get>"),
                kind: FnKind::Arrow,
                inst_hint: 0,
                length: 0,
                name: String::new(),
                params: vec![],
                rest: false,
                body: vec![HStmt::Return(Some(mk(EK::Read(Var::Cell(d)))))],
                captures: vec![d],
                gk: GenKind::None,
            };
            let vp = Var::Local(mk_id("<arg_set_v>"));
            let set = HFunc {
                id: mk_id("<arg_set>"),
                kind: FnKind::Arrow,
                inst_hint: 0,
                length: 1,
                name: String::new(),
                params: vec![vp],
                rest: false,
                body: vec![
                    HStmt::Expr(mk(EK::Assign(Place::Var(Var::Cell(d)), None, Box::new(mk(EK::Read(vp)))))),
                    HStmt::Return(Some(mk(EK::Undef))),
                ],
                captures: vec![d],
                gk: GenKind::None,
            };
            out.push(HStmt::Expr(mk(EK::Prim(
                Prim::MapArg,
                vec![mk(EK::Read(av)), mk(EK::Num(i as f64)), mk(EK::Func(Box::new(get))), mk(EK::Func(Box::new(set)))],
            ))));
        }
    }
}

/// A function's `length` (ExpectedArgumentCount): the parameters before the first one with a default or the rest
/// parameter; a TS `this: T` parameter is a type annotation only and does not count.
pub fn fn_length(n: P<Node>) -> u32 {
    let mut k = 0;
    for &p in n.parameters() {
        if p.name().is_some_and(|x| x.kind() == Kind::Identifier && x.text() == "this") {
            continue;
        }
        if p.initializer().is_some() || p.as_parameter_declaration().dot_dot_dot_token().is_some() {
            break;
        }
        k += 1;
    }
    k.min(0xffff)
}

/// Whether `n`, in a file that is not an ES module (CommonJS; Node runs a file without import / export as such), is strict code: inside a class or a "use strict" directive.
fn is_strict(n: P<Node>) -> bool {
    let directive = |list: &[P<Node>]| {
        list.iter()
            .take_while(|s| s.kind() == Kind::ExpressionStatement && s.expression().is_some_and(|x| x.kind() == Kind::StringLiteral))
            .any(|s| s.expression().is_some_and(|x| x.text() == "use strict"))
    };
    let mut p = Some(n);
    while let Some(x) = p {
        match x.kind() {
            Kind::ClassDeclaration | Kind::ClassExpression => return true,
            Kind::SourceFile => return directive(x.statements()),
            Kind::FunctionDeclaration | Kind::FunctionExpression | Kind::ArrowFunction | Kind::MethodDeclaration | Kind::GetAccessor | Kind::SetAccessor => {
                if x.body().is_some_and(|b| b.kind() == Kind::Block && directive(b.statements())) {
                    return true;
                }
            }
            _ => {}
        }
        p = x.parent();
    }
    true
}

impl Lower<'_> {
    /// The `length` of `n`'s function object, and bits 16-17: 1 an ordinary function of sloppy code, 2 a generator, 3 an
    /// async generator; bit 25: an async function (rt/tsn2_obj.h tsn2_closure_u; bits 18-24 are the capacity hint).
    pub(super) fn fn_word(&self, n: P<Node>) -> u32 {
        let gk = fn_kind(n);
        let sloppy = gk == GenKind::None && matches!(n.kind(), Kind::FunctionDeclaration | Kind::FunctionExpression) && (self.npm.is_cjs(self.file) || !tsrs_ast::is_external_module(self.file)) && !is_strict(n);
        let is_gen = matches!(gk, GenKind::Generator | GenKind::AsyncGen);
        fn_length(n) | ((sloppy || gk == GenKind::AsyncGen) as u32) << 16 | (is_gen as u32) << 17 | ((gk == GenKind::Async) as u32) << 25
    }
}
