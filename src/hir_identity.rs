//! Stable declaration sites. Only the single-threaded AST -> HIR phase accesses
//! this index. Pointers are lookup keys only and never enter a symbol hash.
use super::{declpath, FxHashMap, Kind, Node, P, SourceFile};
use std::cell::RefCell;

type Sites = FxHashMap<P<Node>, u64>;
thread_local! {
    static SITES: RefCell<Sites> = RefCell::default();
}

pub(crate) struct Index(Sites);

impl Drop for Index {
    fn drop(&mut self) {
        SITES.set(std::mem::take(&mut self.0));
    }
}

// Build the whole program before looking up any cross-module bindings. Each
// parent counts equal segments in lexical order, independently of resolution.
pub(crate) fn index(files: &[P<SourceFile>]) -> Index {
    let mut sites = Sites::default();
    for file in files {
        visit(file.as_node(), 0, &mut FxHashMap::default(), &mut sites);
    }
    Index(SITES.replace(sites))
}

type Counts = FxHashMap<(u16, Option<String>), u32>;

fn visit(n: P<Node>, parent: u64, counts: &mut Counts, sites: &mut Sites) {
    let k = n.kind();
    let scope = declpath::is_scope(k) || k == Kind::ModuleDeclaration;
    let binding = matches!(k, Kind::VariableDeclaration | Kind::Parameter | Kind::BindingElement | Kind::EnumDeclaration | Kind::PropertyDeclaration);
    let site = matches!(k, Kind::TaggedTemplateExpression | Kind::MetaProperty | Kind::CallExpression);
    let mut nested = FxHashMap::default();
    let (parent, counts) = if scope || binding || site {
        let name = if site { None } else { declpath::own(n) };
        let mut h = crate::driver::Fnv::new();
        h.field(&parent.to_le_bytes()).field(&(k as u16).to_le_bytes());
        // A literal empty property name and an unnamed scope are distinct.
        if let Some(s) = &name {
            h.field(s.as_bytes());
        }
        let ordinal = counts.entry((k as u16, name)).or_default();
        h.field(&ordinal.to_le_bytes());
        *ordinal += 1;
        let key = h.fold64();
        sites.insert(n, key);
        if scope { (key, &mut nested) } else { (parent, counts) }
    } else {
        (parent, counts)
    };
    n.for_each_child(&mut |c| {
        visit(c, parent, counts, sites);
        false
    });
}

// Non-declaration nodes (e.g. destructuring temporaries) use their structural
// path from the closest indexed ancestor. No trivia or source offsets.
pub(super) fn key(mut n: P<Node>) -> u64 {
    SITES.with_borrow(|sites| {
        if let Some(&key) = sites.get(&n) {
            return key;
        }
        let mut h = crate::driver::Fnv::new();
        h.field(b"<temporary>");
        while let Some(p) = n.parent() {
            let mut slot = 0u32;
            p.for_each_child(&mut |c| {
                if c == n { return true; }
                slot += 1;
                false
            });
            h.field(&slot.to_le_bytes());
            if let Some(key) = sites.get(&p) {
                h.field(&key.to_le_bytes());
                break;
            }
            n = p;
        }
        h.fold64()
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn ids(source: &str) -> Vec<u64> {
        let opts = tsrs_ast::SourceFileParseOptions {
            file_name: "/test.ts".into(),
            path: tsrs_core::tspath::Path::new("/test.ts"),
            external_module_indicator_options: Default::default(),
        };
        let f = tsrs_parser::parse_source_file(opts, source, tsrs_core::ScriptKind::TS);
        let _index = index(&[f]);
        fn walk(n: P<Node>, out: &mut Vec<u64>) {
            if SITES.with_borrow(|s| s.contains_key(&n)) {
                out.push(crate::hir::decl_id("/test.ts", n).0);
            }
            n.for_each_child(&mut |c| {
                walk(c, out);
                false
            });
        }
        let mut out = vec![];
        walk(f.as_node(), &mut out);
        out
    }

    #[test]
    fn lexical_sites_ignore_trivia_and_unrelated_declarations() {
        let source = r#"
            const g = 1;
            function f(x: number) {
                if (x) { const g = () => x; }
                else   { const g = () => x; }
                return [() => g, () => g];
            }
            class C { m() {} static m() {} get x() { return g; } set x(v: number) {} }
            const obj = { "": () => 1, "a.b": () => 2 };
            tag`s`; tag`s`;
        "#;
        let base = ids(source);
        assert!(base.len() > 15);
        assert_eq!(base.iter().collect::<std::collections::HashSet<_>>().len(), base.len());
        assert_eq!(ids(&source.replace("1;", "100000; // different length")), base);
        assert_eq!(&ids(&format!("function unrelated() {{}}\n{source}"))[1..], base);
    }
}
