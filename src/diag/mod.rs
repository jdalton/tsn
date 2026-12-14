//! Diagnostics: stable codes, source locations, code frames, JSON (docs/REPORT-dx.md, docs/unsupported.md).
//!
//! The code generator reports problems as message strings (codegen/generr.rs). Their positions are carried inside the text as
//! markers `⟦<absolute path>:<start byte>-<end byte>⟧` (or `⟦<path>:L<line>⟧` when only the line is known), written next to the
//! old human-readable position (`第 3 行附近`, `〔main.ts 第 3 行〕`) by `Gen::cur_pos`, `Gen::where_in` and the expression-level
//! wrapper in codegen.rs. At the driver boundary (main.rs) every message goes through `Diag::from_compiler`: the positions are
//! taken out, the message is matched against the catalog (catalog.rs, src/diag/catalog.tsv) for its stable code and English text,
//! and the result is rendered as a code frame (`Report::finish`, like rustc / tsc) or as JSON (`--format json`).
//!
//! Output is deterministic: diagnostics are deduplicated by (code, location, message), sorted by (file, line, column, severity,
//! code, message), and capped by `--max-errors` (default 200) with a count line.
pub mod catalog;
pub mod check;
pub mod fixit;

use std::collections::HashMap;
use std::fmt::Write as _;
use std::sync::Mutex;

pub const MO: char = '⟦';
pub const MC: char = '⟧';

/// A position marker for a byte range of a file (see the module comment).
pub fn marker(path: &str, start: usize, end: usize) -> String {
    format!("{MO}{path}:{start}-{end}{MC}")
}

/// A position marker for a line (1-based) of a file.
pub fn marker_line(path: &str, line: usize) -> String {
    format!("{MO}{path}:L{line}{MC}")
}

/// The text without position markers (for messages that end up in generated code, which must not depend on paths).
pub fn strip_markers(s: &str) -> String {
    if !s.contains(MO) {
        return s.to_string();
    }
    let mut o = String::with_capacity(s.len());
    let mut rest = s;
    while let Some(i) = rest.find(MO) {
        o.push_str(&rest[..i]);
        match rest[i..].find(MC) {
            Some(j) => rest = &rest[i + j + MC.len_utf8()..],
            None => {
                rest = &rest[i..];
                break;
            }
        }
    }
    o.push_str(rest);
    o
}

/// The first byte at or after `pos` that is not whitespace or a comment (node positions include leading trivia).
pub fn skip_trivia(text: &str, mut pos: usize) -> usize {
    let b = text.as_bytes();
    pos = pos.min(b.len());
    loop {
        while pos < b.len() && b[pos].is_ascii_whitespace() {
            pos += 1;
        }
        if b[pos..].starts_with(b"//") {
            while pos < b.len() && b[pos] != b'\n' {
                pos += 1;
            }
        } else if b[pos..].starts_with(b"/*") {
            match text[pos + 2..].find("*/") {
                Some(i) => pos += i + 4,
                None => return b.len(),
            }
        } else {
            return pos;
        }
    }
}

/// Marker for a node given its file name, file text and raw [pos, end) (leading trivia skipped).
pub fn node_marker(path: &str, text: &str, pos: usize, end: usize) -> String {
    let s = skip_trivia(text, pos);
    marker(path, s, end.max(s).min(text.len()))
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub enum Sev {
    Error,
    Warning,
    Note,
}
impl Sev {
    pub fn as_str(self) -> &'static str {
        match self {
            Sev::Error => "error",
            Sev::Warning => "warning",
            Sev::Note => "note",
        }
    }
}

/// A source range, 1-based lines and columns (columns count UTF-16 code units, like tsc, Node and LSP); `file` is relative to the
/// current directory when below it.
#[derive(Clone, Debug, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct Span {
    pub file: String,
    pub line: usize,
    pub col: usize,
    pub end_line: usize,
    pub end_col: usize,
    /// byte offsets in the file (for the code frame; not part of the JSON)
    pub start_byte: usize,
    pub end_byte: usize,
}

/// One text edit of a fix-it: replace the range with `text`.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Edit {
    pub span: Span,
    pub text: String,
}

#[derive(Clone, Debug)]
pub struct Diag {
    pub code: String,
    pub sev: Sev,
    pub span: Option<Span>,
    pub message: String,
    pub reason: Option<String>,
    pub help: Option<String>,
    pub fix: Vec<Edit>,
    /// extra context lines (`note:`), e.g. the compiler's original wording when the catalog has no translation yet
    pub notes: Vec<String>,
    /// the compiler's original message text (JSON field `orig` with TSN_DIAG_ORIG=1: for migrating old test expectations)
    pub orig: Option<String>,
}

// ---------- file texts and positions ----------

static TEXTS: Mutex<Option<HashMap<String, std::sync::Arc<String>>>> = Mutex::new(None);

fn file_text(path: &str) -> Option<std::sync::Arc<String>> {
    let mut g = TEXTS.lock().unwrap();
    let m = g.get_or_insert_with(HashMap::new);
    if let Some(t) = m.get(path) {
        return Some(t.clone());
    }
    let t = std::sync::Arc::new(std::fs::read_to_string(path).ok()?);
    m.insert(path.to_string(), t.clone());
    Some(t)
}

/// Register a file's text as the compiler saw it (so positions are computed on exactly that text).
pub fn set_file_text(path: &str, text: &str) {
    let mut g = TEXTS.lock().unwrap();
    g.get_or_insert_with(HashMap::new).entry(path.to_string()).or_insert_with(|| std::sync::Arc::new(text.to_string()));
}

pub fn display_path(path: &str) -> String {
    let cwd = std::env::current_dir().ok().map(|d| format!("{}/", d.display())).unwrap_or_default();
    path.strip_prefix(cwd.as_str()).unwrap_or(path).to_string()
}

/// (line, UTF-16 column), both 1-based, of byte offset `b`.
fn line_col(text: &str, b: usize) -> (usize, usize) {
    let mut b = b.min(text.len());
    while !text.is_char_boundary(b) {
        b -= 1;
    }
    let before = &text[..b];
    let line = before.matches('\n').count() + 1;
    let ls = before.rfind('\n').map(|i| i + 1).unwrap_or(0);
    let col = text[ls..b].encode_utf16().count() + 1;
    (line, col)
}

pub fn span_bytes(path: &str, start: usize, end: usize) -> Option<Span> {
    let text = file_text(path)?;
    let (line, col) = line_col(&text, start);
    let (end_line, end_col) = line_col(&text, end.max(start));
    Some(Span { file: display_path(path), line, col, end_line, end_col, start_byte: start.min(text.len()), end_byte: end.max(start).min(text.len()) })
}

fn span_line(path: &str, line: usize) -> Option<Span> {
    let text = file_text(path)?;
    let mut off = 0;
    for (i, l) in text.split('\n').enumerate() {
        if i + 1 == line {
            // the statement's line as computed from its raw position may be a leading comment: go to the code
            let s = skip_trivia(&text, off);
            let le = text[s..].find('\n').map(|j| s + j).unwrap_or(text.len());
            let e = s + text[s..le].trim_end().len();
            return span_bytes(path, s, e.max(s));
        }
        off += l.len() + 1;
    }
    None
}

/// Parse one marker body `<path>:<s>-<e>` or `<path>:L<line>`.
/// The span of a whole line (1-based) of a file (tsn perf: measured positions are lines).
pub fn line_span(path: &str, line: usize) -> Option<Span> {
    span_line(path, line)
}

fn parse_marker(body: &str) -> Option<Span> {
    let (path, pos) = body.rsplit_once(':')?;
    if let Some(l) = pos.strip_prefix('L') {
        return span_line(path, l.parse().ok()?);
    }
    let (s, e) = pos.split_once('-')?;
    span_bytes(path, s.parse().ok()?, e.parse().ok()?)
}

/// Split a compiler message into its text without positions and the positions it carried: (text, inner, outer) where inner are the
/// markers inside `〔…〕` (innermost expression first in practice) and outer the others (statement / declaration positions).
pub fn strip_positions(raw: &str) -> (String, Vec<String>, Vec<String>) {
    let mut out = String::new();
    let (mut inner, mut outer) = (Vec::new(), Vec::new());
    let mut depth = 0usize;
    let mut chars = raw.char_indices().peekable();
    while let Some((i, c)) = chars.next() {
        match c {
            '〔' => depth += 1,
            '〕' if depth > 0 => depth -= 1,
            MO => {
                let rest = &raw[i + c.len_utf8()..];
                if let Some(j) = rest.find(MC) {
                    let body = rest[..j].to_string();
                    if depth > 0 { inner.push(body) } else { outer.push(body) }
                    // skip to after the closing mark
                    let stop = i + c.len_utf8() + j + MC.len_utf8();
                    while chars.peek().is_some_and(|(k, _)| *k < stop) {
                        chars.next();
                    }
                }
            }
            _ if depth == 0 => out.push(c),
            _ => {}
        }
    }
    // the old position prefixes: "第 3 行附近：", "a.ts 第 3 行附近：" (repeated when wrapped)
    let mut s = out.trim().to_string();
    loop {
        let Some(i) = s.find("行附近：") else { break };
        let head = &s[..i];
        let ok = head.trim_end().ends_with(|c: char| c.is_ascii_digit()) && head.contains("第 ") && head.len() < 200;
        if !ok {
            break;
        }
        s = s[i + "行附近：".len()..].to_string();
    }
    (s.trim().to_string(), inner, outer)
}

impl Diag {
    /// A code-generation error message (see the module comment).
    pub fn from_compiler(raw: &str, sev: Sev) -> Diag {
        let (text, inner, outer) = strip_positions(raw);
        let span = inner.iter().rev().chain(outer.iter()).find_map(|b| parse_marker(b));
        let mut d = catalog::classify(&text);
        d.sev = sev;
        d.span = span;
        fixit::suggest(&mut d, &text);
        d.orig = Some(text);
        d
    }

    /// A TypeScript checker diagnostic (code TS<n>).
    pub fn typescript(code: i32, message: String, file: Option<(&str, &str)>, pos: Option<(usize, usize)>) -> Diag {
        let span = match (file, pos) {
            (Some((path, text)), Some((s, e))) => {
                set_file_text(path, text);
                span_bytes(path, s, e)
            }
            _ => None,
        };
        Diag { code: format!("TS{code}"), sev: Sev::Error, span, message, reason: None, help: None, fix: vec![], notes: vec![], orig: None }
    }

    /// A tsn diagnostic (code TSNxxxx) positioned at a byte range of a file, from a check of tsn's own (main.rs): the code's docs
    /// entry supplies the "Why:" / "Rewrite:" lines exactly as for a compiler message the catalog recognised.
    pub fn at(code: &str, message: String, file: &str, text: &str, start: usize, end: usize) -> Diag {
        set_file_text(file, text);
        let (reason, help) = catalog::code_info(code).map(|(_, r, h)| (r, h)).unwrap_or((None, None));
        Diag { code: code.to_string(), sev: Sev::Error, span: span_bytes(file, start, end), message, reason, help, fix: vec![], notes: vec![], orig: None }
    }

    /// A performance diagnostic (codegen/perfdiag.rs): severity note, positioned by a marker.
    pub fn perf(code: &str, message: String, help: String, marker: &str) -> Diag {
        let (_, inner, outer) = strip_positions(marker);
        let span = inner.iter().chain(outer.iter()).find_map(|b| parse_marker(b));
        let reason = catalog::code_info(code).and_then(|x| x.1);
        Diag { code: code.into(), sev: Sev::Note, span, message, reason, help: Some(help), fix: vec![], notes: vec![], orig: None }
    }

    pub fn plain(code: &str, sev: Sev, message: impl Into<String>) -> Diag {
        Diag { code: code.into(), sev, span: None, message: message.into(), reason: None, help: None, fix: vec![], notes: vec![], orig: None }
    }

    fn key(&self) -> (Option<Span>, String, String) {
        (self.span.clone(), self.code.clone(), self.message.clone())
    }
}

// ---------- output ----------

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Format {
    Human,
    Json,
}

pub struct Opts {
    pub format: Format,
    pub max: usize,
    pub color: bool,
    /// print to stdout (tsn check, JSON) instead of stderr
    pub stdout: bool,
    /// the verb for the count line ("check", "build")
    pub verb: &'static str,
}

impl Opts {
    /// Pull `--format json|human`, `--max-errors N`, `--color always|never|auto` out of the command line.
    pub fn take(args: &mut Vec<String>, verb: &'static str) -> Opts {
        let mut format = Format::Human;
        let mut max = 200;
        let mut color: Option<bool> = None;
        let mut i = 0;
        while i < args.len() {
            let a = args[i].clone();
            let (k, v) = match a.split_once('=') {
                Some((k, v)) if k.starts_with("--") => (k.to_string(), Some(v.to_string())),
                _ => (a.clone(), None),
            };
            let takes = matches!(k.as_str(), "--format" | "--max-errors" | "--color");
            if !takes {
                i += 1;
                continue;
            }
            let (val, n) = match v {
                Some(v) => (v, 1),
                None => (args.get(i + 1).cloned().unwrap_or_default(), 2),
            };
            match k.as_str() {
                "--format" => format = if val == "json" { Format::Json } else { Format::Human },
                "--max-errors" => max = val.parse().unwrap_or(200),
                _ => color = Some(val == "always"),
            }
            args.drain(i..(i + n).min(args.len()));
        }
        let stdout = verb == "check" || format == Format::Json;
        let tty = if stdout { std::io::IsTerminal::is_terminal(&std::io::stdout()) } else { std::io::IsTerminal::is_terminal(&std::io::stderr()) };
        let color = color.unwrap_or(tty && std::env::var_os("NO_COLOR").is_none()) && format == Format::Human;
        Opts { format, max: if max == 0 { usize::MAX } else { max }, color, stdout, verb }
    }
}

pub struct Report {
    pub diags: Vec<Diag>,
}

impl Report {
    pub fn new() -> Report {
        Report { diags: Vec::new() }
    }

    pub fn push(&mut self, d: Diag) {
        self.diags.push(d);
    }

    pub fn errors(&self) -> usize {
        self.diags.iter().filter(|d| d.sev == Sev::Error).count()
    }

    pub fn codes(&self) -> Vec<String> {
        let mut out = Vec::new();
        for d in &self.diags {
            if d.sev == Sev::Error && !out.iter().any(|c| c == &d.code) {
                out.push(d.code.clone());
                if out.len() >= 16 {
                    break;
                }
            }
        }
        out
    }

    /// Deduplicate, sort, cap, print. Returns (errors, warnings) counted before the cap.
    pub fn finish(&mut self, o: &Opts) -> (usize, usize) {
        let mut seen = std::collections::HashSet::new();
        let mut v: Vec<Diag> = std::mem::take(&mut self.diags).into_iter().filter(|d| seen.insert(d.key())).collect();
        // located diagnostics by position; unlocated ones (project-level) first
        v.sort_by(|a, b| {
            let ka = (a.span.as_ref().map(|s| (s.file.clone(), s.line, s.col, s.end_line, s.end_col)), a.sev, a.code.clone(), a.message.clone());
            let kb = (b.span.as_ref().map(|s| (s.file.clone(), s.line, s.col, s.end_line, s.end_col)), b.sev, b.code.clone(), b.message.clone());
            ka.cmp(&kb)
        });
        let errors = v.iter().filter(|d| d.sev == Sev::Error).count();
        let warnings = v.iter().filter(|d| d.sev == Sev::Warning).count();
        let total = v.len();
        let shown: Vec<&Diag> = v.iter().take(o.max).collect();
        let mut out = String::new();
        match o.format {
            Format::Json => {
                out.push_str("{\"version\":1,\"diagnostics\":[");
                for (i, d) in shown.iter().enumerate() {
                    out.push_str(if i == 0 { "\n" } else { ",\n" });
                    out.push_str(&json(d));
                }
                let _ = write!(out, "\n],\"errors\":{errors},\"warnings\":{warnings},\"omitted\":{}}}\n", total - shown.len());
            }
            Format::Human => {
                for d in &shown {
                    out.push_str(&human(d, o.color));
                    out.push('\n');
                }
                if total > shown.len() {
                    let _ = writeln!(out, "... {} more diagnostics not shown (--max-errors {}; 0 = no limit)", total - shown.len(), o.max);
                }
                if errors + warnings > 0 {
                    let plural = |n: usize, w: &str| format!("{n} {w}{}", if n == 1 { "" } else { "s" });
                    let mut parts = vec![];
                    if errors > 0 {
                        parts.push(plural(errors, "error"));
                    }
                    if warnings > 0 {
                        parts.push(plural(warnings, "warning"));
                    }
                    let head = if errors > 0 && o.verb == "build" { "could not compile: " } else { "" };
                    let _ = writeln!(out, "tsn {}: {head}{}", o.verb, parts.join(", "));
                }
            }
        }
        use std::io::Write as _;
        if o.stdout {
            let _ = std::io::stdout().write_all(out.as_bytes());
            let _ = std::io::stdout().flush();
        } else {
            let _ = std::io::stderr().write_all(out.as_bytes());
        }
        (errors, warnings)
    }
}

pub fn json_str(s: &str) -> String {
    let mut o = String::with_capacity(s.len() + 2);
    o.push('"');
    for c in s.chars() {
        match c {
            '"' => o.push_str("\\\""),
            '\\' => o.push_str("\\\\"),
            '\n' => o.push_str("\\n"),
            '\t' => o.push_str("\\t"),
            '\r' => o.push_str("\\r"),
            c if (c as u32) < 0x20 => {
                let _ = write!(o, "\\u{:04x}", c as u32);
            }
            c => o.push(c),
        }
    }
    o.push('"');
    o
}

pub fn json(d: &Diag) -> String {
    let mut o = String::from("{");
    let _ = write!(o, "\"code\":{},\"severity\":{}", json_str(&d.code), json_str(d.sev.as_str()));
    match &d.span {
        Some(s) => {
            let _ = write!(o, ",\"file\":{},\"line\":{},\"col\":{},\"end\":{{\"line\":{},\"col\":{}}}", json_str(&s.file), s.line, s.col, s.end_line, s.end_col);
        }
        None => o.push_str(",\"file\":null,\"line\":null,\"col\":null,\"end\":null"),
    }
    let _ = write!(o, ",\"message\":{}", json_str(&d.message));
    let opt = |x: &Option<String>| x.as_deref().map(json_str).unwrap_or_else(|| "null".into());
    let _ = write!(o, ",\"reason\":{},\"help\":{}", opt(&d.reason), opt(&d.help));
    if d.code.starts_with("TSN") {
        let _ = write!(o, ",\"docs\":{}", json_str(&format!("docs/unsupported.md#{}", d.code.to_lowercase())));
    }
    if d.fix.is_empty() {
        o.push_str(",\"fix\":null");
    } else {
        o.push_str(",\"fix\":[");
        for (i, e) in d.fix.iter().enumerate() {
            if i > 0 {
                o.push(',');
            }
            let _ = write!(
                o,
                "{{\"file\":{},\"line\":{},\"col\":{},\"end\":{{\"line\":{},\"col\":{}}},\"text\":{}}}",
                json_str(&e.span.file),
                e.span.line,
                e.span.col,
                e.span.end_line,
                e.span.end_col,
                json_str(&e.text)
            );
        }
        o.push(']');
    }
    if !d.notes.is_empty() {
        o.push_str(",\"notes\":[");
        o.push_str(&d.notes.iter().map(|n| json_str(n)).collect::<Vec<_>>().join(","));
        o.push(']');
    }
    if let Some(t) = &d.orig
        && std::env::var_os("TSN_DIAG_ORIG").is_some()
    {
        let _ = write!(o, ",\"orig\":{}", json_str(t));
    }
    o.push('}');
    o
}

fn paint(color: bool, code: &str, s: &str) -> String {
    if color { format!("\x1b[{code}m{s}\x1b[0m") } else { s.to_string() }
}

/// rustc-style rendering: header, location, code frame with the range underlined, reason / help / fix / docs lines.
pub fn human(d: &Diag, color: bool) -> String {
    let mut o = String::new();
    let sc = match d.sev {
        Sev::Error => "1;31",
        Sev::Warning => "1;33",
        Sev::Note => "1;36",
    };
    let _ = writeln!(o, "{}{}", paint(color, sc, &format!("{}[{}]", d.sev.as_str(), d.code)), paint(color, "1", &format!(": {}", d.message)));
    let blue = |s: &str| paint(color, "1;34", s);
    if let Some(s) = &d.span {
        let path = if s.file.starts_with('/') { s.file.clone() } else { std::env::current_dir().map(|c| c.join(&s.file).display().to_string()).unwrap_or(s.file.clone()) };
        let text = file_text(&path);
        let lnw = s.end_line.max(s.line).to_string().len();
        let pad = " ".repeat(lnw);
        let _ = writeln!(o, "{pad}{} {}:{}:{}", blue("-->"), s.file, s.line, s.col);
        if let Some(text) = text {
            let lines: Vec<&str> = text.split('\n').collect();
            let _ = writeln!(o, "{pad} {}", blue("|"));
            // at most 3 lines of a multi-line range: first, (…), last
            let mut show: Vec<usize> = vec![s.line];
            if s.end_line > s.line {
                if s.end_line > s.line + 1 {
                    show.push(0);
                }
                show.push(s.end_line);
            }
            for &ln in &show {
                if ln == 0 {
                    let _ = writeln!(o, "{}", blue(&format!("{:>lnw$} |", "...")));
                    continue;
                }
                let Some(src) = lines.get(ln - 1) else { continue };
                let src = src.trim_end_matches('\r').replace('\t', "    ");
                let _ = writeln!(o, "{} {}", blue(&format!("{ln:>lnw$} |")), src);
                // underline (columns are UTF-16 units; good enough for the frame of non-BMP text)
                let raw = lines[ln - 1].trim_end_matches('\r');
                let width = |upto: usize| -> usize {
                    let mut w = 0;
                    let mut u = 0;
                    for ch in raw.chars() {
                        if u + 1 >= upto {
                            break;
                        }
                        u += ch.len_utf16();
                        w += if ch == '\t' { 4 } else { 1 };
                    }
                    w
                };
                let (c0, c1) = if s.end_line == s.line {
                    (s.col, s.end_col.max(s.col + 1))
                } else if ln == s.line {
                    (s.col, raw.encode_utf16().count() + 1)
                } else {
                    (raw.len() - raw.trim_start().len() + 1, s.end_col)
                };
                let (a, b) = (width(c0), width(c1).max(width(c0) + 1));
                let _ = writeln!(o, "{pad} {} {}{}", blue("|"), " ".repeat(a), paint(color, sc, &"^".repeat(b - a)));
            }
            let _ = writeln!(o, "{pad} {}", blue("|"));
        }
    }
    let pad = " ".repeat(d.span.as_ref().map(|s| s.end_line.max(s.line).to_string().len()).unwrap_or(1));
    if let Some(r) = &d.reason {
        let _ = writeln!(o, "{pad} {} reason: {r}", blue("="));
    }
    if let Some(h) = &d.help {
        let _ = writeln!(o, "{pad} {} help: {h}", blue("="));
    }
    for e in &d.fix {
        let _ = writeln!(o, "{pad} {} fix: replace {}:{}:{}-{}:{} with `{}`", blue("="), e.span.file, e.span.line, e.span.col, e.span.end_line, e.span.end_col, e.text.replace('\n', "\\n"));
    }
    for n in &d.notes {
        let _ = writeln!(o, "{pad} {} note: {n}", blue("="));
    }
    if d.code.starts_with("TSN") {
        let _ = writeln!(o, "{pad} {} see: tsn explain {}", blue("="), d.code);
    }
    o
}

/// `tsn explain <code>`: the code's entry from docs/unsupported.md (built in).
pub fn explain(code: &str) -> i32 {
    let code = code.trim().to_uppercase();
    match catalog::doc_entry(&code) {
        Some(t) => {
            print!("{t}");
            if !t.ends_with('\n') {
                println!();
            }
            0
        }
        None => {
            eprintln!("tsn explain: unknown code {code} (codes: tsn explain --list)");
            1
        }
    }
}
