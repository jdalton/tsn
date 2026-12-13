//! Globals the program replaces (`globalThis.fetch = f`; REPORT-v2pi §32). A global a lib module implements (nodelib::GLOBALS) is
//! that module's variable, read directly — unless the program may assign it: then the program's own code reads it from the global
//! object like any other global (`EK::Global`). Built-in modules keep the built-in one, as Node's do.
//! Which globals: `replaced`, from the source text (an assignment to the name on something that may be the global object). What
//! that cannot see (a computed name, an alias from another module) stops the program when it happens, never goes wrong silently:
//! `watch` marks the globals read directly (rt/tsn2_gwatch.h).
use super::super::nodelib::{self, GLOBALS};
use super::*;

const WORDS: &[&str] = &["globalThis", "global", "self", "window"];

struct Scan<'a> {
    text: &'a str,
    root: P<Node>,
    /// the file names the global object somehow
    file: Option<bool>,
    out: &'a mut FxHashSet<&'static str>,
    /// the declarations surely_global is inside (`var g = g || {}` names itself)
    visiting: Vec<P<Node>>,
}

/// The GLOBALS that code of these files may replace.
pub fn replaced(files: &[P<SourceFile>]) -> FxHashSet<&'static str> {
    let mut out = FxHashSet::default();
    for f in files {
        let before = out.len();
        let mut s = Scan { text: f.text(), root: f.as_node(), file: None, out: &mut out, visiting: Vec::new() };
        s.walk(f.as_node());
        if out.len() > before && crate::prof::on() {
            let mut l: Vec<&str> = out.iter().copied().collect();
            l.sort();
            eprintln!("[prof-v2] globals replaced, with {}: {}", f.file_name(), l.join(" "));
        }
    }
    out
}

fn global(name: &str) -> Option<&'static str> {
    GLOBALS.iter().find(|g| g.0 == name).map(|g| g.0)
}

fn strip(mut e: P<Node>) -> P<Node> {
    while matches!(e.kind(), Kind::ParenthesizedExpression | Kind::AsExpression | Kind::SatisfiesExpression | Kind::NonNullExpression | Kind::TypeAssertionExpression) {
        match e.expression() {
            Some(x) => e = x,
            None => break,
        }
    }
    e
}

fn literal(e: P<Node>) -> Option<String> {
    matches!(e.kind(), Kind::StringLiteral | Kind::NoSubstitutionTemplateLiteral).then(|| e.text().to_string())
}

/// `var x = x`
fn named_like(i: P<Node>, d: P<Node>) -> bool {
    d.name().is_some_and(|n| n.kind() == Kind::Identifier && n.text() == i.text())
}

/// A key that is a symbol: `Symbol.for("x")`, or a variable that was given one
fn symbol_key(k: P<Node>) -> bool {
    match k.kind() {
        Kind::CallExpression => {
            let c = k.as_call_expression().expression;
            (c.kind() == Kind::Identifier && c.text() == "Symbol") || (c.kind() == Kind::PropertyAccessExpression && c.expression().is_some_and(|x| x.kind() == Kind::Identifier && x.text() == "Symbol"))
        }
        Kind::PropertyAccessExpression => k.expression().is_some_and(|x| x.kind() == Kind::Identifier && x.text() == "Symbol"),
        Kind::Identifier => names::lexical_lookup(k, k.text()).filter(|d| d.kind() == Kind::VariableDeclaration).and_then(|d| d.initializer()).is_some_and(|i| {
            let i = strip(i);
            i.kind() != Kind::Identifier && symbol_key(i)
        }),
        _ => false,
    }
}

/// An identifier under `n` is one of WORDS, or has "global" in it
fn names_global(n: P<Node>) -> bool {
    if n.kind() == Kind::Identifier && (WORDS.contains(&n.text()) || n.text().to_ascii_lowercase().contains("global")) {
        return true;
    }
    let mut found = false;
    n.for_each_child(&mut |c| {
        found |= names_global(c);
        found
    });
    found
}

impl Scan<'_> {
    fn walk(&mut self, n: P<Node>) {
        match n.kind() {
            Kind::BinaryExpression if tsrs_ast::is_assignment_operator(n.as_binary_expression().operator_token.kind()) => self.target(n.as_binary_expression().left),
            Kind::DeleteExpression => n.expression().into_iter().for_each(|e| self.target(e)),
            Kind::ForOfStatement | Kind::ForInStatement => n.initializer().filter(|i| i.kind() != Kind::VariableDeclarationList).into_iter().for_each(|e| self.target(e)),
            Kind::CallExpression => self.call(n),
            _ => {}
        }
        n.for_each_child(&mut |c| {
            self.walk(c);
            false
        });
    }

    /// something assigns to / deletes `e`
    fn target(&mut self, e: P<Node>) {
        let e = strip(e);
        match e.kind() {
            Kind::Identifier => {
                if let Some(g) = global(e.text())
                    && names::lexical_lookup(e, g).is_none()
                {
                    self.out.insert(g);
                }
            }
            Kind::PropertyAccessExpression => {
                let pa = e.as_property_access_expression();
                if let Some(g) = global(pa.name.text())
                    && !self.out.contains(g)
                    && self.is_global(pa.expression)
                {
                    self.out.insert(g);
                }
            }
            Kind::ElementAccessExpression => {
                let ea = e.as_element_access_expression();
                self.keyed(ea.expression, ea.argument_expression);
            }
            Kind::ArrayLiteralExpression | Kind::ObjectLiteralExpression => {
                e.for_each_child(&mut |c| {
                match c.kind() {
                    Kind::PropertyAssignment => self.target(c.as_property_assignment().initializer()),
                    Kind::ShorthandPropertyAssignment => c.name().into_iter().for_each(|x| self.target(x)),
                    Kind::SpreadElement | Kind::SpreadAssignment => c.expression().into_iter().for_each(|x| self.target(x)),
                    _ => self.target(c),
                }
                false
            });
            }
            _ => {}
        }
    }

    /// a write of property `key` of `recv`
    fn keyed(&mut self, recv: P<Node>, key: P<Node>) {
        match literal(strip(key)) {
            Some(k) => {
                if let Some(g) = global(&k)
                    && !self.out.contains(g)
                    && self.is_global(recv)
                {
                    self.out.insert(g);
                }
            }
            // a computed name of the global object itself: every global this file spells as a string or a property name
            None if self.surely_global(recv) && !symbol_key(strip(key)) => self.all(),
            None => {}
        }
    }

    fn all(&mut self) {
        fn walk(n: P<Node>, out: &mut FxHashSet<&'static str>) {
            let name = match n.kind() {
                Kind::StringLiteral | Kind::NoSubstitutionTemplateLiteral => global(n.text()),
                Kind::PropertyAssignment | Kind::ShorthandPropertyAssignment | Kind::MethodDeclaration | Kind::GetAccessor => n.name().filter(|x| x.kind() == Kind::Identifier).and_then(|x| global(x.text())),
                _ => None,
            };
            out.extend(name);
            n.for_each_child(&mut |c| {
                walk(c, out);
                false
            });
        }
        walk(self.root, self.out);
    }

    /// Object.defineProperty(o, "x", …), Reflect.set(o, "x", v), Object.assign(o, …), Object.defineProperties(o, …)
    fn call(&mut self, n: P<Node>) {
        let c = n.as_call_expression();
        if c.expression.kind() != Kind::PropertyAccessExpression {
            return;
        }
        let args = c.arguments.nodes();
        match c.expression.as_property_access_expression().name.text() {
            "defineProperty" | "set" | "deleteProperty" if args.len() >= 2 => self.keyed(args[0], args[1]),
            "assign" | "defineProperties" if args.len() >= 2 && self.surely_global(args[0]) => self.all(),
            _ => {}
        }
    }

    /// `e` is the global object under one of its names (or a variable that was given one of them)
    fn surely_global(&mut self, e: P<Node>) -> bool {
        let e = strip(e);
        match e.kind() {
            Kind::Identifier => match names::lexical_lookup(e, e.text()) {
                None => WORDS.contains(&e.text()),
                // (a declaration met again inside its own initializer: what it holds before that, undefined, is not the global object)
                Some(d) if d.kind() == Kind::VariableDeclaration && !self.visiting.contains(&d) => {
                    self.visiting.push(d);
                    let r = d.initializer().is_some_and(|i| strip(i).kind() != Kind::Identifier || !named_like(strip(i), d)) && d.initializer().is_some_and(|i| self.surely_global(i));
                    self.visiting.pop();
                    r
                }
                Some(_) => false,
            },
            Kind::ConditionalExpression => {
                let c = e.as_conditional_expression();
                self.surely_global(c.when_true) || self.surely_global(c.when_false)
            }
            Kind::BinaryExpression if matches!(e.as_binary_expression().operator_token.kind(), Kind::BarBarToken | Kind::QuestionQuestionToken | Kind::AmpersandAmpersandToken) => {
                let b = e.as_binary_expression();
                self.surely_global(b.left) || self.surely_global(b.right.get())
            }
            Kind::ElementAccessExpression | Kind::ArrayLiteralExpression => names_global(e),
            _ => false,
        }
    }

    /// `e` may be the global object
    fn is_global(&mut self, e: P<Node>) -> bool {
        let e = strip(e);
        match e.kind() {
            Kind::Identifier => match names::lexical_lookup(e, e.text()) {
                None => WORDS.contains(&e.text()),
                Some(d) => match d.kind() {
                    Kind::VariableDeclaration => match d.initializer() {
                        Some(i) => names_global(i),
                        None => self.file_names(),
                    },
                    Kind::Parameter | Kind::BindingElement | Kind::ImportSpecifier | Kind::ImportClause | Kind::NamespaceImport => self.file_names(),
                    _ => false,
                },
            },
            Kind::PropertyAccessExpression | Kind::CallExpression | Kind::ConditionalExpression | Kind::BinaryExpression | Kind::ElementAccessExpression => names_global(e),
            _ => false,
        }
    }

    fn file_names(&mut self) -> bool {
        let t = self.text;
        *self.file.get_or_insert_with(|| WORDS.iter().any(|w| nodelib::mentions(t, w)))
    }
}

/// At the end of each module that implements globals the program reads directly: they are marked (tsn2_gwatch.h).
pub fn watch(mods: &mut [Module], lib: &nodelib::Lib) {
    let mut bound: Vec<&'static str> = mods.iter().flat_map(|m| m.bound.iter().copied()).collect();
    bound.sort();
    bound.dedup();
    let e = |k: EK| HExpr { k, ty: HTy::Other };
    for m in mods {
        let names: Vec<&str> = bound.iter().copied().filter(|b| GLOBALS.iter().any(|g| g.0 == *b && lib.files.get(g.1).is_some_and(|f| f.file_name() == m.path))).collect();
        if !names.is_empty() {
            let call = EK::Call(Callee::Native("__tsn2_global_watch".into(), 1), vec![e(EK::Str(names.join(" ")))]);
            m.init.push(HStmt::Expr(e(call)));
        }
    }
}
