//! Fix-its: concrete text edits for diagnostics whose rewrite is mechanical (`fix` in the JSON, `= fix:` lines in the human form).
//! Each fixer looks at the compiler's original message (which template it is) and the source text of the diagnostic's range, and
//! only proposes an edit when the rewrite keeps the program's meaning exactly (e.g. the left side of `||=` is a plain variable or
//! property path, so evaluating it twice is the same as once). Otherwise no fix is given.
use super::{Diag, Edit, Span};

fn abs(file: &str) -> String {
    if file.starts_with('/') { file.to_string() } else { std::env::current_dir().map(|d| d.join(file).display().to_string()).unwrap_or(file.to_string()) }
}

fn is_path(s: &str) -> bool {
    !s.is_empty()
        && s.split('.').all(|p| {
            let mut cs = p.chars();
            cs.next().is_some_and(|c| c.is_ascii_alphabetic() || c == '_' || c == '$') && cs.all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '$')
        })
        && !matches!(s, "this" | "await")
}

/// `a ||= await f()` → `if (!a) a = await f()` (and `&&=`, `??=`): await on the right of a logical assignment.
fn logical_assign_await(text: &str, s: &Span) -> Option<Edit> {
    let src = &text[s.start_byte..s.end_byte];
    let (op, at) = ["||=", "&&=", "??="].iter().filter_map(|op| src.find(op).map(|i| (*op, i))).min_by_key(|x| x.1)?;
    let lhs = src[..at].trim();
    let rhs = src[at + 3..].trim().trim_end_matches(';').trim_end();
    if !is_path(lhs) || !rhs.starts_with("await ") || rhs.contains('\n') {
        return None;
    }
    // the range must be a whole expression statement (an `if` cannot replace an expression used as a value)
    let line_start = text[..s.start_byte].rfind('\n').map(|i| i + 1).unwrap_or(0);
    if !text[line_start..s.start_byte].trim().is_empty() {
        return None;
    }
    let after = text[s.end_byte..].trim_start_matches([' ', '\t']);
    if !(src.trim_end().ends_with(';') || after.starts_with(';') || after.starts_with('\n') || after.is_empty()) {
        return None;
    }
    let cond = match op {
        "||=" => format!("!{lhs}"),
        "&&=" => lhs.to_string(),
        _ => format!("{lhs} === null || {lhs} === undefined"),
    };
    let semi = if src.trim_end().ends_with(';') { ";" } else { "" };
    Some(Edit { span: s.clone(), text: format!("if ({cond}) {lhs} = {rhs}{semi}") })
}

/// `import { T } from "./m.js"` where T is only a type → `import { type T } from "./m.js"`.
fn import_type(text: &str, s: &Span, name: &str) -> Option<Edit> {
    let ls = text[..s.start_byte].rfind('\n').map(|i| i + 1).unwrap_or(0);
    let le = text[s.start_byte..].find(';').map(|i| s.start_byte + i).unwrap_or(text.len());
    let stmt = &text[ls..le];
    if !(stmt.trim_start().starts_with("import") || stmt.trim_start().starts_with("export")) {
        return None;
    }
    let open = stmt.find('{')?;
    let close = stmt[open..].find('}')? + open;
    let inner = &stmt[open + 1..close];
    let mut off = 0;
    for part in inner.split(',') {
        let t = part.trim_start();
        let lead = part.len() - t.len();
        let first = t.split_whitespace().next().unwrap_or("");
        if first == name {
            let at = ls + open + 1 + off + lead;
            let span = super::span_bytes(&abs(&s.file), at, at)?;
            return Some(Edit { span, text: "type ".into() });
        }
        off += part.len() + 1;
    }
    None
}

/// Add the fix-its that apply to `d` (its compiler-original text is `orig`).
pub fn suggest(d: &mut Diag, orig: &str) {
    let Some(s) = d.span.clone() else { return };
    let Some(text) = super::file_text(&abs(&s.file)) else { return };
    if s.end_byte > text.len() || s.start_byte > s.end_byte {
        return;
    }
    let fix = if orig.starts_with("&&=、||=、??= 右边的 await 还不支持") || orig.starts_with("这种 += await … 的写法还不支持") {
        logical_assign_await(&text, &s)
    } else if let Some(name) = orig.split_once(" 只是类型：导入或导出它要写 type").map(|x| x.0) {
        import_type(&text, &s, name.trim())
    } else {
        None
    };
    if let Some(f) = fix {
        d.fix.push(f);
    }
}
