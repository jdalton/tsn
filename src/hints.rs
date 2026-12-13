//! AGO hints for v2 (docs/ago-v2.md): facts about a program's typical run that an agent writes (or tools/ago-profile.sh
//! generates) instead of the user running a training build. TypeScript declaration syntax, functions addressed by their
//! declaration path (hir_declpath.rs), the facts as JSDoc tags:
//!
//! ```ts
//! /** @source fnv64:0123456789abcdef */             // content hash of the module the block names (stale: fuzzy matching)
//! declare module "src/index.ts" {                     // module path relative to the package root
//!   /** @hot @calls 1e6 */ function parse(s: string): void;   // heat, entry count's order of magnitude, parameter kinds
//!   /** @cold */ function fail(msg): void;
//!   class Colord {
//!     /** @hot @loop +4 1e3 @unlikely +9 */ lighten(amount): void;   // a loop / branch at a line relative to the declaration
//!     /** @shape +2 Colord @target +5 clamp */ mix(c, w): void;      // an access's usual class, a call's usual target
//!   }
//!   namespace parse { /** @hot */ function $0(): void; }             // inside parse: its first unnamed function
//! }
//! ```
//!
//! Files: `<module without .ts>.tsn-hints` next to a module (its own declarations, no `declare module`), and per package
//! `<dir>/<name>@<version>.tsn-hints` or `<dir>/<name>@<version>/index.tsn-hints` for each directory of `TSN_V2_HINTS`
//! (colon-separated). A line or tag not understood is a note, never an error.
//!
//! A hint is speculation, never proof: parameter kinds give a specialized clone behind an entry check (predict.rs), heat
//! changes inlining and code placement (src/heat.rs). A wrong or stale hint can only cost time.
use super::heat::Heat;
use super::hir;
use std::collections::BTreeMap;

/// A fact about a point inside a function: at `line` lines after the declaration's first line (column `col`, 0 = any).
#[derive(Debug, Clone, PartialEq)]
pub struct Inner {
    pub line: u32,
    pub col: u32,
    pub what: InnerKind,
}

#[derive(Debug, Clone, PartialEq)]
pub enum InnerKind {
    /// a loop: about this many iterations per entry of the function
    Loop(f64),
    /// a branch: its condition is usually true (true) / false (false)
    Likely(bool),
    /// a property access / method call: the receiver is usually an instance of this class (or `{a,b}`: a literal with these keys)
    Shape(String),
    /// a call: usually this function (declaration path)
    Target(String),
}

/// One hinted declaration.
#[derive(Debug, Clone, Default)]
pub struct Item {
    /// module path (as the program names it)
    pub module: String,
    /// declaration path (hir_declpath.rs)
    pub path: String,
    /// parameter names as written (None: no parameter list)
    pub params: Option<Vec<String>>,
    /// per parameter: hinted primitive kinds (predict.rs P_* bits), 0 = no hint
    pub kinds: Vec<u8>,
    pub heat: Option<Heat>,
    /// entries per run, order of magnitude
    pub calls: Option<f64>,
    pub inner: Vec<Inner>,
    /// the module's text is the one the hints were written for (no `@source`, or it matches)
    pub exact: bool,
    /// file:line
    pub at: String,
}

#[derive(Default, Debug, Clone)]
pub struct Hints {
    pub items: Vec<Item>,
    /// files read
    pub files: Vec<String>,
    /// hint lines not understood (file:line: reason)
    pub notes: Vec<String>,
}

/// Hints resolved to functions.
#[derive(Default, Debug, Clone)]
pub struct Resolved {
    /// parameter kinds (predict.rs: specialized clones)
    pub by_func: BTreeMap<hir::DeclId, Vec<u8>>,
    /// parameters' annotated primitive kinds (hir_declpath.rs `ptys`; functions with at least one): the declared-kind
    /// clones (predict.rs `pspec`), filled whatever the hint files say
    pub declared: BTreeMap<hir::DeclId, Vec<u8>>,
    /// the functions of lib (the runtime's TypeScript part): no declared / inferred-kind clones
    pub lib: std::collections::BTreeSet<hir::DeclId>,
    /// heat (explicit, or from `@calls`)
    pub heat: BTreeMap<hir::DeclId, Heat>,
    pub calls: BTreeMap<hir::DeclId, f64>,
    /// points inside functions: (source offset of the declaration, the module's line starts index) resolved by heat.rs
    pub inner: BTreeMap<hir::DeclId, Vec<Inner>>,
    /// hints naming nothing (module path, function: reason)
    pub ignored: Vec<String>,
    /// how many hints matched only by name + parameters (the module changed)
    pub fuzzy: usize,
}

fn kind_bits(t: &str) -> Option<u8> {
    let mut bits = 0;
    for part in t.split('|').map(str::trim) {
        bits |= match part {
            "number" => super::predict::P_NUM,
            "boolean" => super::predict::P_BOOL,
            "string" => super::predict::P_STR,
            "undefined" => super::predict::P_UNDEF,
            "null" => super::predict::P_NULL,
            _ => return None,
        };
    }
    Some(bits)
}

/// FNV-1a 64 of a module's text (the `@source` tag; tools/ago-profile.py computes the same)
pub fn fnv64(b: &[u8]) -> u64 {
    let mut h: u64 = 0xcbf29ce484222325;
    for &x in b {
        h ^= x as u64;
        h = h.wrapping_mul(0x100000001b3);
    }
    h
}

/// `1e6`, `1000`, `~1e3`
fn magnitude(s: &str) -> Option<f64> {
    s.trim().trim_start_matches('~').parse::<f64>().ok().filter(|x| x.is_finite() && *x >= 0.0)
}

/// `+12` / `+12:5` / `12` → (line offset, column)
fn position(s: &str) -> Option<(u32, u32)> {
    let s = s.trim().trim_start_matches('+');
    let (l, c) = s.split_once(':').unwrap_or((s, "0"));
    Some((l.parse().ok()?, c.parse().ok()?))
}

/// The tags of a doc comment's text (`@hot @calls 1e6 @loop +3 1e4 …`) into `it`; unknown ones are notes.
fn tags(doc: &str, it: &mut Item, note: &mut dyn FnMut(String)) {
    for t in doc.split('@').skip(1) {
        let w: Vec<&str> = t.split_whitespace().map(|w| w.trim_end_matches(['*', '/'])).filter(|w| !w.is_empty()).collect();
        let Some(&tag) = w.first() else { continue };
        let pos = |i: usize| w.get(i).and_then(|x| position(x));
        let mut inner = |p: Option<(u32, u32)>, what: Option<InnerKind>| match (p, what) {
            (Some((line, col)), Some(what)) => it.inner.push(Inner { line, col, what }),
            _ => note(format!("`@{}`: expected a position (+line[:col]) and a value", t.trim())),
        };
        match tag {
            "hot" => it.heat = Some(Heat::Hot),
            "warm" => it.heat = Some(Heat::Warm),
            "cold" => it.heat = Some(Heat::Cold),
            "calls" => match w.get(1).and_then(|x| magnitude(x)) {
                Some(n) => it.calls = Some(n),
                None => note("`@calls`: expected a number".into()),
            },
            "loop" => inner(pos(1), w.get(2).and_then(|x| magnitude(x)).map(InnerKind::Loop)),
            "likely" => inner(pos(1), Some(InnerKind::Likely(true))),
            "unlikely" => inner(pos(1), Some(InnerKind::Likely(false))),
            "shape" => inner(pos(1), (w.len() > 2).then(|| InnerKind::Shape(w[2..].join(" ")))),
            "target" => inner(pos(1), w.get(2).map(|s| InnerKind::Target(s.to_string()))),
            "source" | "generated" | "param" | "returns" => {}
            _ => note(format!("unknown tag `@{tag}`")),
        }
    }
}

/// The text between the first `(` and its matching `)`, and the rest after it.
fn paren(s: &str) -> Option<(&str, &str)> {
    let open = s.find('(')?;
    let mut d = 0;
    for (i, c) in s[open..].char_indices() {
        match c {
            '(' => d += 1,
            ')' => {
                d -= 1;
                if d == 0 {
                    return Some((&s[open + 1..open + i], &s[open + i + 1..]));
                }
            }
            _ => {}
        }
    }
    None
}

/// split at top-level commas
fn commas(s: &str) -> Vec<&str> {
    let (mut out, mut d, mut at) = (Vec::new(), 0i32, 0);
    for (i, c) in s.char_indices() {
        match c {
            '(' | '[' | '{' | '<' => d += 1,
            ')' | ']' | '}' | '>' => d -= 1,
            ',' if d == 0 => {
                out.push(&s[at..i]);
                at = i + 1;
            }
            _ => {}
        }
    }
    out.push(&s[at..]);
    out.into_iter().map(str::trim).filter(|p| !p.is_empty()).collect()
}

fn strip_mods(mut s: &str) -> &str {
    loop {
        let t = ["export ", "declare ", "default ", "abstract ", "public ", "private ", "protected ", "readonly ", "async ", "override "].iter().find_map(|m| s.strip_prefix(m));
        match t {
            Some(r) => s = r.trim_start(),
            None => return s,
        }
    }
}

/// The text with each scope brace (`declare module "x" {`, `class C {`, `namespace n {` and their `}`) ending its line, so that
/// `namespace f { function $0(): void; }` is three lines. Braces of types and in comments / strings stay. (Line numbers of
/// notes count the new lines: only one-line scopes add lines.)
fn scope_lines(text: &str) -> String {
    let b: Vec<char> = text.chars().collect();
    let mut out = String::with_capacity(text.len() + 16);
    let (mut i, mut paren) = (0, 0i32);
    let mut braces: Vec<bool> = Vec::new();
    let mut line = String::new();
    while i < b.len() {
        let c = b[i];
        if c == '/' && b.get(i + 1) == Some(&'*') {
            let e = (i + 2..b.len().saturating_sub(1)).find(|&k| b[k] == '*' && b[k + 1] == '/').map_or(b.len(), |k| k + 2);
            let t: String = b[i..e].iter().collect();
            out.push_str(&t);
            line.push_str(&" ".repeat(t.chars().count()));
            i = e;
            continue;
        }
        if c == '/' && b.get(i + 1) == Some(&'/') {
            while i < b.len() && b[i] != '\n' {
                out.push(b[i]);
                i += 1;
            }
            continue;
        }
        if c == '"' || c == '\'' {
            let e = (i + 1..b.len()).find(|&k| b[k] == c || b[k] == '\n').map_or(b.len(), |k| k + 1);
            let t: String = b[i..e].iter().collect();
            out.push_str(&t);
            line.push_str(&t);
            i = e;
            continue;
        }
        match c {
            '\n' => line.clear(),
            '(' => paren += 1,
            ')' => paren -= 1,
            '{' => {
                let head = strip_mods(line.trim());
                let scope = paren == 0 && (head.starts_with("module ") || head.starts_with("class ") || head.starts_with("namespace "));
                braces.push(scope);
                if scope {
                    out.push_str("{\n");
                    line.clear();
                    i += 1;
                    continue;
                }
            }
            '}' => {
                if braces.pop() == Some(true) {
                    out.push_str("\n}\n");
                    line.clear();
                    i += 1;
                    continue;
                }
            }
            _ => {}
        }
        out.push(c);
        line.push(c);
        i += 1;
    }
    out
}

enum Scope {
    Module(String, bool),
    Seg(String),
}

/// Parse a hint file. `module`: the module of a file next to a module (None: a package file, whose `declare module "<rel>"`
/// names map through `resolve_module` to the program's module paths and their texts' hashes).
pub fn parse(text: &str, file: &str, module: Option<(&str, u64)>, resolve_module: &dyn Fn(&str) -> Option<(String, u64)>, out: &mut Hints) {
    let text = &scope_lines(text);
    let mut stack: Vec<Scope> = Vec::new();
    if let Some((m, _)) = module {
        stack.push(Scope::Module(m.to_string(), true));
    }
    let mut doc = String::new();
    let mut in_doc = false;
    let src_of = |t: &str| t.split("@source").nth(1).and_then(|x| x.split_whitespace().next()).and_then(|x| u64::from_str_radix(x.trim_start_matches("fnv64:").trim_end_matches(['*', '/']), 16).ok());
    // a module file's `@source`: anywhere in it
    let file_source: Option<u64> = if module.is_some() { src_of(text) } else { None };
    for (ln, raw) in text.lines().enumerate() {
        let at = format!("{file}:{}", ln + 1);
        let mut notes: Vec<String> = Vec::new();
        // doc comments (possibly over several lines) are collected; `//` comments dropped
        let mut code = String::new();
        let mut rest = raw;
        loop {
            if in_doc {
                match rest.find("*/") {
                    Some(e) => {
                        doc.push(' ');
                        doc.push_str(&rest[..e]);
                        rest = &rest[e + 2..];
                        in_doc = false;
                    }
                    None => {
                        doc.push(' ');
                        doc.push_str(rest);
                        rest = "";
                        break;
                    }
                }
            } else if let Some(s) = rest.find("/*") {
                if let Some(c) = rest.find("//")
                    && c < s
                {
                    code.push_str(&rest[..c]);
                    rest = "";
                    break;
                }
                code.push_str(&rest[..s]);
                rest = &rest[s + 2..];
                in_doc = true;
            } else {
                code.push_str(rest.split("//").next().unwrap_or(""));
                break;
            }
        }
        let _ = rest;
        let l = code.trim();
        if l.is_empty() {
            continue;
        }
        let in_class = matches!(stack.last(), Some(Scope::Seg(s)) if s.starts_with('\u{1}'));
        let segs = || stack.iter().filter_map(|s| if let Scope::Seg(x) = s { Some(x.trim_start_matches('\u{1}').to_string()) } else { None }).collect::<Vec<_>>();
        let cur_module = stack.iter().rev().find_map(|s| if let Scope::Module(m, e) = s { Some((m.clone(), *e)) } else { None });
        let s = strip_mods(l);
        let closes = |s: &str| s.matches('{').count() as i32 - s.matches('}').count() as i32;
        if l.starts_with('}') {
            for _ in 0..l.matches('}').count() {
                stack.pop();
            }
            doc.clear();
            continue;
        }
        if let Some(r) = s.strip_prefix("module ") {
            let name = r.trim().trim_end_matches('{').trim().trim_matches(['"', '\'']);
            let src = src_of(&doc);
            let m = match resolve_module(name) {
                Some((path, h)) => {
                    let exact = src.is_none_or(|s| s == h);
                    if !exact {
                        notes.push(format!("module \"{name}\": changed since the hints were written (fuzzy matching by name and parameters)"));
                    }
                    Scope::Module(path, exact)
                }
                None => {
                    notes.push(format!("module \"{name}\": not part of this program (its hints skipped)"));
                    Scope::Module(String::new(), false)
                }
            };
            doc.clear();
            if closes(r) > 0 {
                stack.push(m);
            }
            out.notes.extend(notes.into_iter().map(|n| format!("{at}: {n}")));
            continue;
        }
        let head = |r: &str| r.trim().split(|c: char| c.is_whitespace() || c == '{' || c == '<').next().unwrap_or("").to_string();
        if let Some(r) = s.strip_prefix("class ") {
            if closes(r) > 0 {
                stack.push(Scope::Seg(format!("\u{1}{}", head(r))));
            }
            doc.clear();
            continue;
        }
        if let Some(r) = s.strip_prefix("namespace ") {
            if closes(r) > 0 {
                stack.push(Scope::Seg(head(r)));
            }
            doc.clear();
            continue;
        }
        // a function / method declaration
        let decl = if let Some(r) = s.strip_prefix("function") {
            Some(r.trim_start_matches('*').trim())
        } else if in_class {
            Some(s)
        } else {
            None
        };
        let parsed = decl.and_then(|r| {
            let (ps, _) = paren(r)?;
            let name = r[..r.find('(')?].trim().trim_end_matches('?');
            (!name.is_empty()).then(|| (name.to_string(), ps))
        });
        match (parsed, cur_module) {
            (Some(_), None) => notes.push("a declaration outside `declare module`".into()),
            (Some((_, _)), Some((m, _))) if m.is_empty() => {}
            (Some((name, ps)), Some((m, exact))) => {
                let mut path = segs();
                path.push(name);
                let mut it = Item { module: m, path: path.join("."), exact, at: at.clone(), ..Default::default() };
                let mut pnames = Vec::new();
                for p in commas(ps) {
                    let (n, t) = p.split_once(':').map(|(a, b)| (a, Some(b))).unwrap_or((p, None));
                    let n = n.trim().trim_start_matches("...").trim_end_matches('?').trim();
                    pnames.push(n.to_string());
                    it.kinds.push(match t.map(str::trim) {
                        None | Some("any") | Some("unknown") => 0,
                        Some(t) => kind_bits(t).unwrap_or_else(|| {
                            notes.push(format!("parameter `{p}`: only number/boolean/string/undefined/null kinds"));
                            0
                        }),
                    });
                }
                it.params = Some(pnames);
                tags(&doc, &mut it, &mut |n| notes.push(n));
                out.items.push(it);
            }
            (None, _) => notes.push("not a hint (only `declare module`, `class`, `namespace`, functions and methods mean something)".into()),
        }
        doc.clear();
        out.notes.extend(notes.into_iter().map(|n| format!("{at}: {n}")));
    }
    // a module file's own `@source` (first doc comment of the file)
    if let Some((m, h)) = module
        && let Some(src) = file_source
        && src != h
    {
        out.notes.push(format!("{file}: {m} changed since the hints were written (fuzzy matching by name and parameters)"));
        for it in out.items.iter_mut().filter(|it| it.module == m) {
            it.exact = false;
        }
    }
}

/// The package a module belongs to: (directory, name, version) of the nearest package.json with both.
fn package_of(module: &str) -> Option<(std::path::PathBuf, String, String)> {
    let mut d = std::path::Path::new(module).parent();
    while let Some(dir) = d {
        if let Ok(t) = std::fs::read_to_string(dir.join("package.json"))
            && let Some(o) = super::resolve::json::parse(&t)
            && let (Some(n), Some(v)) = (o.get("name").and_then(|x| x.as_str()), o.get("version").and_then(|x| x.as_str()))
        {
            return Some((dir.to_path_buf(), n.to_string(), v.to_string()));
        }
        d = dir.parent();
    }
    None
}

/// The hint directories (TSN_V2_HINTS, colon-separated).
pub fn dirs() -> Vec<std::path::PathBuf> {
    std::env::var("TSN_V2_HINTS").unwrap_or_default().split(':').filter(|s| !s.is_empty()).map(std::path::PathBuf::from).collect()
}

/// The file name of a package's hints in a hint directory: `<name>@<version>.tsn-hints` (a scoped name's `/` as `__`).
pub fn package_file(name: &str, version: &str) -> String {
    format!("{}@{version}", name.replace('/', "__"))
}

/// Read the hint files of the program's modules: next to each module, and each package's in the hint directories.
pub fn load(modules: &[String]) -> Result<Hints, String> {
    let mut h = Hints::default();
    let hash = |m: &str| std::fs::read(m).map(|b| fnv64(&b)).unwrap_or(0);
    let none = |_: &str| None;
    for m in modules {
        let base = m.strip_suffix(".ts").or_else(|| m.strip_suffix(".tsx")).or_else(|| m.strip_suffix(".js")).or_else(|| m.strip_suffix(".mjs")).unwrap_or(m);
        let path = format!("{base}.tsn-hints");
        if let Ok(text) = std::fs::read_to_string(&path) {
            parse(&text, &path, Some((m, hash(m))), &none, &mut h);
            h.files.push(path);
        }
    }
    let dirs = dirs();
    if dirs.is_empty() {
        return Ok(h);
    }
    let mut pkgs: BTreeMap<(String, String), std::path::PathBuf> = BTreeMap::new();
    for m in modules {
        if let Some((d, n, v)) = package_of(m) {
            pkgs.entry((n, v)).or_insert(d);
        }
    }
    let known: std::collections::BTreeSet<&str> = modules.iter().map(|s| s.as_str()).collect();
    for ((n, v), root) in &pkgs {
        let stem = package_file(n, v);
        let found = dirs.iter().flat_map(|d| [d.join(format!("{stem}.tsn-hints")), d.join(&stem).join("index.tsn-hints")]).find(|p| p.is_file());
        let Some(p) = found else { continue };
        let Ok(text) = std::fs::read_to_string(&p) else { continue };
        let ps = p.to_string_lossy().to_string();
        let res = |rel: &str| {
            let abs = root.join(rel);
            let abs = abs.to_string_lossy().to_string();
            known.contains(abs.as_str()).then(|| (abs.clone(), hash(&abs)))
        };
        parse(&text, &ps, None, &res, &mut h);
        h.files.push(ps);
    }
    Ok(h)
}

/// Resolve hints to the modules' functions: by declaration path; for a changed module (or a path that names nothing) by the
/// last segment and the parameter names when exactly one function has both.
pub fn resolve(h: &Hints, mods: &[hir::Module]) -> Resolved {
    let mut r = Resolved::default();
    let lib = super::nodelib::lib_root();
    for m in mods {
        let in_lib = m.path.starts_with(&lib);
        for d in &m.decls {
            if in_lib {
                r.lib.insert(d.id);
            } else if d.ptys.iter().any(|&k| k != 0) {
                r.declared.insert(d.id, d.ptys.clone());
            }
        }
    }
    for it in &h.items {
        let Some(m) = mods.iter().find(|m| m.path == it.module) else {
            r.ignored.push(format!("{}: {}: module not compiled", it.at, it.path));
            continue;
        };
        let exact = if it.exact { m.decls.iter().find(|d| d.path == it.path) } else { None };
        let d = exact.or_else(|| {
            let last = it.path.rsplit('.').next().unwrap_or(&it.path);
            let mut c = m.decls.iter().filter(|d| d.path.rsplit('.').next() == Some(last) && it.params.as_ref().is_none_or(|p| p == &d.params));
            let one = c.next();
            if c.next().is_some() { None } else { one }
        });
        let Some(d) = d else {
            r.ignored.push(format!("{}: {}: no such function{}", it.at, it.path, if it.exact { "" } else { " (by name and parameters)" }));
            continue;
        };
        if exact.is_none() {
            r.fuzzy += 1;
        }
        if it.kinds.iter().any(|&k| k != 0) {
            match m.funcs.iter().find(|f| f.id == d.id) {
                Some(f) if f.params.len() < it.kinds.len() => r.ignored.push(format!("{}: {}: {} hinted parameters, the function has {}", it.at, it.path, it.kinds.len(), f.params.len())),
                _ => {
                    let mut k = it.kinds.clone();
                    k.resize(d.params.len().max(k.len()), 0);
                    if let Some(f) = m.funcs.iter().find(|f| f.id == d.id) {
                        k.truncate(f.params.len());
                    }
                    r.by_func.insert(d.id, k);
                }
            }
        }
        if let Some(c) = it.calls {
            r.calls.insert(d.id, c);
        }
        if let Some(x) = it.heat.or(it.calls.map(Heat::of_calls)) {
            r.heat.insert(d.id, x);
        }
        if !it.inner.is_empty() {
            r.inner.entry(d.id).or_default().extend(it.inner.iter().cloned());
        }
    }
    r
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::predict::{P_NUM, P_STR};
    #[test]
    fn parse_module_file() {
        let mut h = Hints::default();
        parse("// c\nfunction scale(x: number, k): void;\n/** @cold */\nfunction f(a: number | string, b: Foo);\nlet x: number;\n", "f.tsn-hints", Some(("m.ts", 1)), &|_| None, &mut h);
        assert_eq!(h.items.len(), 2);
        assert_eq!(h.items[0].path, "scale");
        assert_eq!(h.items[0].kinds, vec![P_NUM, 0]);
        assert_eq!(h.items[1].kinds, vec![P_NUM | P_STR, 0]);
        assert_eq!(h.items[1].heat, Some(Heat::Cold));
        assert_eq!(h.items[0].heat, None);
        assert_eq!(h.notes.len(), 2, "{:?}", h.notes);
    }
    #[test]
    fn parse_package_file() {
        let mut h = Hints::default();
        let text = "/** @source fnv64:00000000000000ff */\ndeclare module \"src/a.ts\" {\n  /** @hot @calls 1e6\n   * @loop +3 1e4 @unlikely +7:5 */\n  function parse(s: string, ...rest): void;\n  class C {\n    /** @shape +2 Point @target +4 clamp */ m(a): void;\n    static s(): void;\n    get x(): number;\n    constructor(p);\n  }\n  namespace parse { /** @cold */ function $0(): void; }\n  /** @bogus */ function g(): void;\n}\ndeclare module \"src/gone.ts\" {\n  function z(): void;\n}\n";
        parse(text, "p.tsn-hints", None, &|r| (r == "src/a.ts").then(|| ("/p/src/a.ts".to_string(), 0xff)), &mut h);
        let paths: Vec<&str> = h.items.iter().map(|i| i.path.as_str()).collect();
        assert_eq!(paths, vec!["parse", "C.m", "C.static s", "C.get x", "C.constructor", "parse.$0", "g"]);
        assert!(h.items.iter().all(|i| i.module == "/p/src/a.ts" && i.exact));
        assert_eq!(h.items[0].heat, Some(Heat::Hot));
        assert_eq!(h.items[0].calls, Some(1e6));
        assert_eq!(h.items[0].kinds, vec![P_STR, 0]);
        assert_eq!(h.items[0].params, Some(vec!["s".to_string(), "rest".to_string()]));
        assert_eq!(h.items[0].inner, vec![Inner { line: 3, col: 0, what: InnerKind::Loop(1e4) }, Inner { line: 7, col: 5, what: InnerKind::Likely(false) }]);
        assert_eq!(h.items[1].inner, vec![Inner { line: 2, col: 0, what: InnerKind::Shape("Point".into()) }, Inner { line: 4, col: 0, what: InnerKind::Target("clamp".into()) }]);
        assert_eq!(h.items[5].heat, Some(Heat::Cold));
        assert_eq!(h.notes.len(), 2, "{:?}", h.notes); // @bogus, src/gone.ts
    }
    #[test]
    fn stale_module() {
        let mut h = Hints::default();
        parse("/** @source fnv64:1 */\ndeclare module \"a.ts\" {\n  function f(x): void;\n}\n", "p", None, &|_| Some(("/a.ts".to_string(), 2)), &mut h);
        assert!(!h.items[0].exact);
    }
}
