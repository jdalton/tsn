//! Function source text for `Function.prototype.toString` (docs/design-v2-ir.md §1.6).
//!
//! Each module's text is kept once (`Blob`); each function lowered from source records its span in it (`FnSrc`). The
//! link stage (emit_c_fnsrc.rs) embeds the blob and one entry per function; the runtime (rt/tsn2_fnsrc.h) slices.
//! TypeScript files keep the text Node's type stripping gives: the erased syntax becomes spaces (newlines kept), so every
//! offset stays the same. Functions holding syntax that is not erasable are refused by name, never shown unstripped.
use super::{DeclId, Lower, Module};
use tsrs_ast::{Kind, ModifierFlags, Node, SourceFile};
use tsrs_core::P;

/// entry kinds: the span's text, the native form, or a refusal naming `REFUSED[kind]`
pub const SRC_SLICE: u8 = 0;
pub const SRC_NATIVE: u8 = 1;
pub const REFUSED: &[&str] = &["", "", "a TypeScript enum", "a TypeScript namespace", "a parameter property", "a decorator", "a `<T>x` type assertion"];

/// a module's (stripped) source text, named by its content hash
#[derive(Clone)]
pub struct Blob {
    pub hash: u64,
    pub text: std::sync::Arc<str>,
}

impl std::fmt::Debug for Blob {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "Blob({:016x})", self.hash)
    }
}

impl Blob {
    pub fn cname(&self) -> String {
        format!("sb_{:016x}", self.hash)
    }
}

/// one function's span in its module's blob
#[derive(Clone, Copy, Debug)]
pub struct FnSrc {
    pub id: DeclId,
    pub start: u32,
    pub end: u32,
    pub kind: u8,
}

/// `TSN_V2_FN_SOURCE=none`: no blobs, no entries (toString of a user function throws, naming the flag)
pub fn off() -> bool {
    std::env::var("TSN_V2_FN_SOURCE").is_ok_and(|v| v == "none")
}

impl Lower<'_> {
    /// Function `id` was lowered from node `n` (a function-like or class node).
    pub(super) fn note_src(&mut self, id: DeclId, n: P<Node>) {
        self.fsrc.push((id, n));
    }
}

/// lib/js, and lib/node files whose first line is `// @native`: built-ins that are native in Node
fn native_file(file: P<SourceFile>, text: &str) -> bool {
    let root = super::super::nodelib::lib_root();
    let name = file.file_name();
    name.starts_with(&root) && (name[root.len()..].starts_with("js/") || text.lines().next().is_some_and(|l| l.trim() == "// @native"))
}

fn is_ts(name: &str) -> bool {
    (name.ends_with(".ts") || name.ends_with(".mts") || name.ends_with(".cts") || name.ends_with(".tsx")) && !name.ends_with(".d.ts")
}

/// The module's blob and its functions' entries (end of lowering).
pub(super) fn finish(l: &mut Lower, m: &mut Module) {
    let mut nodes = std::mem::take(&mut l.fsrc);
    nodes.sort_by_key(|(id, _)| *id);
    nodes.dedup_by_key(|(id, _)| *id);
    m.decls = super::declpath::paths(&nodes, l.file.text());
    if nodes.is_empty() || off() {
        return;
    }
    nodes.sort_by_key(|(id, _)| *id);
    nodes.dedup_by_key(|(id, _)| *id);
    let file = l.file;
    let text = file.text();
    if native_file(file, text) {
        m.fsrc = nodes.iter().map(|&(id, _)| FnSrc { id, start: 0, end: 0, kind: SRC_NATIVE }).collect();
        return;
    }
    let (erased, bad) = if is_ts(file.file_name()) { strip_ranges(file.as_node(), text) } else { (Vec::new(), Vec::new()) };
    let mut b = text.as_bytes().to_vec();
    for (s, e) in erased {
        for c in &mut b[s.min(text.len())..e.min(text.len())] {
            if *c != b'\n' && *c != b'\r' {
                *c = b' ';
            }
        }
    }
    let stripped = String::from_utf8(b).unwrap_or_else(|e| String::from_utf8_lossy(e.as_bytes()).into_owned());
    m.fsrc = nodes
        .iter()
        .map(|&(id, n)| {
            let (s, e) = span(n, text);
            let kind = bad.iter().find(|&&(bs, be, _)| bs < e && be > s).map_or(SRC_SLICE, |b| b.2);
            FnSrc { id, start: s as u32, end: e as u32, kind }
        })
        .collect();
    let mut h = crate::driver::Fnv::new();
    h.field(stripped.as_bytes());
    m.src = Some(Blob { hash: u64::from_str_radix(&h.hex()[..16], 16).unwrap_or(0), text: stripped.into() });
}

fn start(text: &str, x: P<Node>) -> usize {
    crate::diag::skip_trivia(text, x.pos().source_offset().unwrap_or(0) as usize)
}
fn end(x: P<Node>) -> usize {
    x.end().source_offset().unwrap_or(0) as usize
}

/// The text V8 shows for function node `n`: from its first token after the modifiers other than `async`
/// (`export`, `default`, `static`, access modifiers…) to its end.
fn span(n: P<Node>, text: &str) -> (usize, usize) {
    let mut s = start(text, n);
    for &m in n.modifier_nodes() {
        if m.kind() == Kind::AsyncKeyword {
            break;
        }
        s = crate::diag::skip_trivia(text, end(m));
    }
    (s, end(n).max(s))
}

/// `<…>` around a type parameter / argument list
fn angle(text: &str, list: &[P<Node>], out: &mut Vec<(usize, usize)>) {
    let (Some(&f), Some(&l)) = (list.first(), list.last()) else { return };
    let (fs, le) = (start(text, f), end(l));
    if let (Some(lt), Some(gt)) = (text[..fs].rfind('<'), text[le..].find('>')) {
        out.push((lt, le + gt + 1));
    }
}

/// Byte ranges Node's type stripping erases, and ranges of TypeScript syntax that is not erasable (with its REFUSED index).
pub fn strip_ranges(root: P<Node>, text: &str) -> (Vec<(usize, usize)>, Vec<(usize, usize, u8)>) {
    fn walk(n: P<Node>, text: &str, out: &mut Vec<(usize, usize)>, bad: &mut Vec<(usize, usize, u8)>) {
        let whole = (start(text, n), end(n));
        let ambient = tsrs_ast::has_syntactic_modifier(n, ModifierFlags::Ambient);
        match n.kind() {
            Kind::InterfaceDeclaration | Kind::TypeAliasDeclaration | Kind::IndexSignature => {
                out.push(whole);
                return;
            }
            Kind::ImportDeclaration | Kind::ImportEqualsDeclaration | Kind::ExportDeclaration | Kind::ExportAssignment => return,
            Kind::EnumDeclaration | Kind::ModuleDeclaration => {
                if ambient {
                    out.push(whole);
                } else {
                    bad.push((whole.0, whole.1, if n.kind() == Kind::EnumDeclaration { 2 } else { 3 }));
                }
                return;
            }
            Kind::Decorator => {
                bad.push((whole.0, whole.1, 5));
                return;
            }
            Kind::TypeAssertionExpression => {
                bad.push((whole.0, whole.1, 6));
                return;
            }
            Kind::FunctionDeclaration | Kind::MethodDeclaration | Kind::Constructor if n.body().is_none() => {
                out.push(whole);
                return;
            }
            Kind::VariableStatement | Kind::ClassDeclaration | Kind::FunctionDeclaration if ambient => {
                out.push(whole);
                return;
            }
            Kind::PropertyDeclaration if ambient || tsrs_ast::has_syntactic_modifier(n, ModifierFlags::Abstract) => {
                out.push(whole);
                return;
            }
            Kind::HeritageClause if n.as_heritage_clause().token == Kind::ImplementsKeyword => {
                out.push(whole);
                return;
            }
            Kind::Parameter => {
                if tsrs_ast::get_combined_modifier_flags(n).intersects(ModifierFlags::ParameterPropertyModifier) {
                    bad.push((whole.0, whole.1, 4));
                    return;
                }
                if n.name().is_some_and(|x| x.kind() == Kind::ThisKeyword || (x.kind() == Kind::Identifier && x.text() == "this")) {
                    // `this: T` and its comma
                    let e = whole.1;
                    let after = crate::diag::skip_trivia(text, e);
                    out.push((whole.0, if text[after..].starts_with(',') { after + 1 } else { e }));
                    return;
                }
                if let Some(q) = n.question_token() {
                    out.push((start(text, q), end(q)));
                }
            }
            Kind::AsExpression | Kind::SatisfiesExpression => {
                let e = n.expression().unwrap();
                out.push((end(e), end(n)));
                walk(e, text, out, bad);
                return;
            }
            Kind::NonNullExpression => out.push((end(n) - 1, end(n))),
            Kind::MethodDeclaration | Kind::PropertyDeclaration => {
                if let Some(q) = n.postfix_token() {
                    out.push((start(text, q), end(q)));
                }
            }
            Kind::VariableDeclaration => {
                if let Some(q) = n.as_variable_declaration().exclamation_token() {
                    out.push((start(text, q), end(q)));
                }
            }
            _ => {}
        }
        for &m in n.modifier_nodes() {
            if matches!(m.kind(), Kind::PublicKeyword | Kind::PrivateKeyword | Kind::ProtectedKeyword | Kind::ReadonlyKeyword | Kind::OverrideKeyword | Kind::AbstractKeyword | Kind::DeclareKeyword) {
                out.push((start(text, m), end(m)));
            }
        }
        match n.kind() {
            Kind::FunctionDeclaration | Kind::FunctionExpression | Kind::ArrowFunction | Kind::MethodDeclaration | Kind::Constructor | Kind::GetAccessor | Kind::SetAccessor | Kind::ClassDeclaration | Kind::ClassExpression => {
                angle(text, n.type_parameters(), out)
            }
            Kind::CallExpression | Kind::NewExpression | Kind::TaggedTemplateExpression | Kind::ExpressionWithTypeArguments => angle(text, n.type_arguments(), out),
            _ => {}
        }
        if let Some(t) = n.type_node()
            && !matches!(n.kind(), Kind::AsExpression | Kind::SatisfiesExpression | Kind::TypeAliasDeclaration | Kind::TypeAssertionExpression)
        {
            // `: T`, from the colon
            let ts = start(text, t);
            let colon = text[..ts].rfind(':').unwrap_or(ts);
            out.push((colon, end(t)));
        }
        let mut kids = Vec::new();
        n.for_each_child(&mut |c| {
            kids.push(c);
            false
        });
        for c in kids {
            // `extends Base<T>`: the expression is code, its type arguments are erased
            if tsrs_ast::is_type_node(c) && c.kind() != Kind::ExpressionWithTypeArguments {
                continue;
            }
            if n.kind() == Kind::ExpressionWithTypeArguments && tsrs_ast::is_type_node(c) {
                continue;
            }
            walk(c, text, out, bad);
        }
    }
    let (mut out, mut bad) = (Vec::new(), Vec::new());
    walk(root, text, &mut out, &mut bad);
    (out, bad)
}
