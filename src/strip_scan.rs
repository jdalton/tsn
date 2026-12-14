//! What per-method stripping needs to know of the program (src/emit_c.rs `method_inits`, rt/tsn2_mtab.h): the names it
//! may use a built-in method by, and whether it may reach one by a name only known at run time.
//!
//! - names: every identifier-like word of the compiled sources (code, strings and comments alike: `s.trim()`,
//!   `s["trim"]`, `const m = "trim"`), and the string literal types of computed keys (`o[k]` with `k: "a" | "b"`).
//! - dynamic: a computed key whose type is not a number, a symbol or string literals (`s[k]` with `k: string`, any key in
//!   JavaScript, which has no types here) read from a value that may be a built-in one — a primitive, an array, a
//!   function or object a .d.ts describes (the library's types: String, Map, …), a user type that inherits a property a
//!   .d.ts declares (`class X extends Map`), `any` / `unknown` / `object`, a type parameter without such a constraint.
//!   The same for `k in o` and a computed key of a destructuring pattern. A plain object type, a class of the program, a
//!   dictionary type (`Record<string, T>`, an index signature) is not: its prototype chain ends at Object.prototype,
//!   whose methods are always installed.
use rustc_hash::FxHashSet;
use tsrs_ast::{Kind, Node, SourceFile};
use tsrs_checker::{Checker, TypeFlags};
use tsrs_core::P;

pub struct Scan {
    pub names: FxHashSet<String>,
    pub dynamic: bool,
}

pub fn scan(c: &mut Checker, files: &[P<SourceFile>]) -> Scan {
    let mut s = Scan { names: FxHashSet::default(), dynamic: false };
    for &f in files {
        if f.is_declaration_file() {
            continue;
        }
        words(f.text(), &mut s.names);
        if !s.dynamic {
            let js = super::npm::is_js(f);
            walk(c, f.as_node(), js, &mut s);
        }
    }
    s
}

fn words(t: &str, out: &mut FxHashSet<String>) {
    let b = t.as_bytes();
    let w = |c: u8| c.is_ascii_alphanumeric() || c == b'_' || c == b'$';
    let mut i = 0;
    while i < b.len() {
        if w(b[i]) {
            let s = i;
            while i < b.len() && w(b[i]) {
                i += 1;
            }
            if !b[s].is_ascii_digit() && !out.contains(&t[s..i]) {
                out.insert(t[s..i].to_string());
            }
        } else {
            i += 1;
        }
    }
}

fn walk(c: &mut Checker, n: P<Node>, js: bool, s: &mut Scan) {
    if s.dynamic {
        return;
    }
    let found = match n.kind() {
        Kind::ElementAccessExpression => {
            let ea = n.as_element_access_expression();
            dyn_key(c, ea.argument_expression, js, s) && recv_may_be_builtin(c, ea.expression, js)
        }
        Kind::BinaryExpression if n.as_binary_expression().operator_token.kind() == Kind::InKeyword => {
            let b = n.as_binary_expression();
            b.left.kind() != Kind::PrivateIdentifier && dyn_key(c, b.left, js, s) && recv_may_be_builtin(c, b.right.get(), js)
        }
        // an own-property query by a computed key: `Object.getOwnPropertyDescriptor(o, k)`, `Object.hasOwn(o, k)`,
        // `o.hasOwnProperty(k)`, `o.propertyIsEnumerable(k)`, `….hasOwnProperty.call(o, k)`
        Kind::CallExpression => match own_query(n) {
            Some((o, k)) => dyn_key(c, k, js, s) && recv_may_be_builtin(c, o, js),
            None => false,
        },
        // `const { [k]: v } = o` (the value is not at hand here: any such key counts)
        Kind::ComputedPropertyName if n.parent().is_some_and(|p| p.kind() == Kind::BindingElement) => dyn_key(c, n.expression().unwrap(), js, s),
        _ => false,
    };
    if found {
        s.dynamic = true;
        // TSN_V2_METHODS=why: which expression keeps every built-in method
        if std::env::var("TSN_V2_METHODS").is_ok_and(|v| v == "why") {
            if let Some(f) = tsrs_ast::get_source_file_of_node(n) {
                let t = f.text();
                let a = crate::diag::skip_trivia(t, n.pos().source_offset().unwrap_or(0) as usize).min(t.len());
                let b = (n.end().source_offset().unwrap_or(0) as usize).clamp(a, t.len());
                eprintln!("tsn: every built-in method is kept: `{}` in {}", t.get(a..b).unwrap_or("?").chars().take(80).collect::<String>(), f.file_name());
            }
        }
        return;
    }
    n.for_each_child(&mut |ch| {
        walk(c, ch, js, s);
        s.dynamic
    });
}

/// the object and key of an own-property query (see `walk`)
fn own_query(n: P<Node>) -> Option<(P<Node>, P<Node>)> {
    let call = n.as_call_expression();
    let args = call.arguments.nodes();
    let callee = call.expression.get();
    if callee.kind() != Kind::PropertyAccessExpression {
        return None;
    }
    let pa = callee.as_property_access_expression();
    let name = pa.name.text();
    match name {
        "getOwnPropertyDescriptor" | "hasOwn" if args.len() >= 2 => Some((args[0], args[1])),
        "hasOwnProperty" | "propertyIsEnumerable" if !args.is_empty() => Some((pa.expression, args[0])),
        "call" if args.len() >= 2 => {
            let f = pa.expression.get();
            (f.kind() == Kind::PropertyAccessExpression && matches!(f.as_property_access_expression().name.text(), "hasOwnProperty" | "propertyIsEnumerable"))
                .then(|| (args[0], args[1]))
        }
        _ => None,
    }
}

/// a key not known to be a number, a symbol or one of some strings (those strings go into the names)
fn dyn_key(c: &mut Checker, k: P<Node>, js: bool, s: &mut Scan) -> bool {
    match k.kind() {
        Kind::NumericLiteral | Kind::StringLiteral | Kind::NoSubstitutionTemplateLiteral => return false,
        _ if js => return true,
        _ => {}
    }
    let t = c.get_type_at_location(k);
    !key_type_ok(t, &mut s.names, 0)
}

fn key_type_ok(t: P<tsrs_checker::Type>, names: &mut FxHashSet<String>, depth: u32) -> bool {
    let f = t.flags();
    if depth > 8 {
        return false;
    }
    if f.intersects(TypeFlags::Union) {
        return t.types().iter().all(|&m| key_type_ok(m, names, depth + 1));
    }
    if f.intersects(TypeFlags::StringLiteral) {
        return match t.as_literal_type().value() {
            Some(tsrs_checker::LiteralValue::String(v)) => {
                names.insert(v.to_string());
                true
            }
            _ => false,
        };
    }
    f.intersects(TypeFlags::NumberLike | TypeFlags::ESSymbolLike | TypeFlags::Undefined | TypeFlags::Null | TypeFlags::Never)
        && !f.intersects(TypeFlags::Any | TypeFlags::Unknown)
}

fn recv_may_be_builtin(c: &mut Checker, r: P<Node>, js: bool) -> bool {
    if js {
        return true;
    }
    let t = c.get_type_at_location(r);
    type_may_be_builtin(c, t, 0)
}

fn in_dts(d: P<Node>) -> bool {
    tsrs_ast::get_source_file_of_node(d).is_some_and(|f| f.is_declaration_file())
}

fn type_may_be_builtin(c: &mut Checker, t: P<tsrs_checker::Type>, depth: u32) -> bool {
    let f = t.flags();
    if depth > 8 {
        return true;
    }
    if f.intersects(TypeFlags::Union | TypeFlags::Intersection) {
        return t.types().iter().any(|&m| type_may_be_builtin(c, m, depth + 1));
    }
    if f.intersects(TypeFlags::Undefined | TypeFlags::Null | TypeFlags::Never | TypeFlags::Void) {
        return false;
    }
    if f.intersects(TypeFlags::Any | TypeFlags::Unknown | TypeFlags::NonPrimitive | TypeFlags::Primitive) {
        return true;
    }
    if !f.intersects(TypeFlags::Object) {
        // a type parameter, an indexed access, a conditional type…: what its constraint allows
        return match c.get_base_constraint_of_type_exported(t) {
            Some(b) if b != t => type_may_be_builtin(c, b, depth + 1),
            _ => true,
        };
    }
    if c.is_array_type_exported(t) || tsrs_checker::is_tuple_type_exported(t) {
        return true;
    }
    // a dictionary (`Record<string, T>`, `{ [k: string]: T }`, process.env): a plain object
    if c.get_index_infos_of_type_exported(t).iter().any(|i| i.key_type().flags().intersects(TypeFlags::String)) {
        return false;
    }
    // a type the library describes (String, Map, ArrayConstructor, a package's .d.ts)
    if let Some(sym) = t.symbol()
        && !sym.declarations().is_empty()
        && sym.declarations().iter().all(|&d| in_dts(d))
    {
        return true;
    }
    // one of the program's: built-in only through what it inherits from a described type (`extends Map`)
    let props = c.get_properties_of_type_exported(t);
    props.iter().any(|p| !p.declarations().is_empty() && p.declarations().iter().all(|&d| in_dts(d)))
}
