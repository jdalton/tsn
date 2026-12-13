//! Collect-all mode (`TSN_V2_COLLECT=1`): instead of stopping at the first construct v2 does not support, record
//! each refusal and keep lowering, so one build lists every site (the developer is an agent: report everything at once).
//! Recovery points are statements (hir.rs stmt_list) and imports (mod.rs module_order); a refused statement is
//! dropped, so the build never produces C in this mode once anything was recorded.
use std::sync::Mutex;
use std::sync::OnceLock;

static SITES: Mutex<Vec<String>> = Mutex::new(Vec::new());

pub fn collecting() -> bool {
    static ON: OnceLock<bool> = OnceLock::new();
    *ON.get_or_init(|| std::env::var("TSN_V2_COLLECT").is_ok_and(|v| v != "0" && !v.is_empty()))
}

/// At a recovery point: in collect mode record the refusal and continue, otherwise pass it on.
pub fn recover(r: Result<(), String>) -> Result<(), String> {
    match r {
        Err(e) if collecting() => {
            SITES.lock().unwrap().push(e);
            Ok(())
        }
        r => r,
    }
}

thread_local! { static PANIC: std::cell::RefCell<String> = const { std::cell::RefCell::new(String::new()) }; }

/// Collect mode only: a compiler crash inside a recovery point is one more site, not the end of the build. Replaces
/// the process-wide "internal compiler error, exit 2" hook by one that remembers the message for `guard`.
pub fn install_panic_capture() {
    if collecting() {
        std::panic::set_hook(Box::new(|info| {
            let loc = info.location().map(|l| format!(" at {}:{}", l.file().rsplit("crates/").next().unwrap_or(l.file()), l.line())).unwrap_or_default();
            let msg = info.payload().downcast_ref::<&str>().map(|s| s.to_string()).or_else(|| info.payload().downcast_ref::<String>().cloned()).unwrap_or_default();
            PANIC.with(|p| *p.borrow_mut() = format!("{msg}{loc}"));
        }));
    }
}

/// Run `f` at a recovery point; in collect mode a panic becomes the refusal "`at`: v2: internal compiler error: …".
/// The lowering state may be left half-updated by the unwinding, which collect mode accepts (its counts are bounds).
pub fn guard<T>(at: impl FnOnce() -> String, f: impl FnOnce() -> Result<T, String>) -> Result<T, String> {
    if !collecting() {
        return f();
    }
    match std::panic::catch_unwind(std::panic::AssertUnwindSafe(f)) {
        Ok(r) => r,
        Err(_) => Err(format!("{}: v2: internal compiler error: {}", at(), PANIC.with(|p| p.borrow().clone()))),
    }
}

/// The sites recorded so far, as a report: every site (sorted), then a tally by reason (the text after "v2: ").
pub fn report() -> Option<String> {
    let mut sites = SITES.lock().unwrap().clone();
    if sites.is_empty() {
        return None;
    }
    sites.sort();
    sites.dedup();
    let mut tally: std::collections::BTreeMap<&str, usize> = Default::default();
    for s in &sites {
        *tally.entry(s.split_once("v2: ").map_or(s.as_str(), |x| x.1).split(" — ").next().unwrap()).or_default() += 1;
    }
    let mut t: Vec<_> = tally.into_iter().collect();
    t.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(b.0)));
    let mut out = format!("{} unsupported sites (collect mode)\n", sites.len());
    for s in &sites {
        out.push_str(s);
        out.push('\n');
    }
    out.push_str("tally:\n");
    for (k, n) in t {
        out.push_str(&format!("{n:6}  {k}\n"));
    }
    Some(out)
}
