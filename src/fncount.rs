//! The counting build (TSN_V2_FN_COUNT=1 at build time; REPORT-v2pi.md §20): every emitted function, module inits too,
//! gets a TSN2_FNCNT entry (rt/tsn2_fncnt.h) and bumps its 32-bit counter on entry; the program dumps
//! `<fn id>\t<count>\t<module>\t<name>` at exit to $TSN_V2_FN_COUNT_OUT. The build also writes the static table
//! `<fn id>\t<module>\t<name>\t<LIR ops>\t<has loop>\t<init>\t<IC ops>\t<generic ops>\t<specialized ops>\t<named>` to
//! $TSN_V2_FN_TABLE (default fncount.tsv). The unit cache is bypassed (the LIR statistics need the LIR).
//! Inlined call sites do not count (the callee's own entry is not run).
use super::emit_c::Unit;
use super::hir;
use super::lir::{LFunc, LOp, LTerm};
use rustc_hash::FxHashMap;
use std::fmt::Write as _;
use std::sync::Mutex;

pub fn on() -> bool {
    static ON: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    *ON.get_or_init(|| std::env::var("TSN_V2_FN_COUNT").is_ok_and(|v| !v.is_empty() && v != "0"))
}

#[derive(Clone, Copy, Default)]
struct Stats {
    ops: u32,
    has_loop: bool,
    init: bool,
    ic: u32,
    generic: u32,
    opt: u32,
}

/// functions named by another function's LIR (closure creation, function object, direct call)
fn refs() -> &'static Mutex<rustc_hash::FxHashSet<hir::DeclId>> {
    static S: std::sync::OnceLock<Mutex<rustc_hash::FxHashSet<hir::DeclId>>> = std::sync::OnceLock::new();
    S.get_or_init(Default::default)
}

fn stats() -> &'static Mutex<FxHashMap<hir::DeclId, Stats>> {
    static S: std::sync::OnceLock<Mutex<FxHashMap<hir::DeclId, Stats>>> = std::sync::OnceLock::new();
    S.get_or_init(Default::default)
}

fn succs(t: &LTerm) -> Vec<u32> {
    match t {
        LTerm::Jump(b, _) => vec![*b],
        LTerm::Branch(_, a, _, b, _) => vec![*a, *b],
        LTerm::Yield(_, b) | LTerm::Await(_, b) => vec![*b],
        _ => vec![],
    }
}

/// a back edge (an edge to a block on the DFS stack) from the entry block
fn has_loop(f: &LFunc) -> bool {
    let n = f.blocks.len();
    if n == 0 {
        return false;
    }
    // 0 unseen, 1 on the stack, 2 done
    let mut st = vec![0u8; n];
    let mut stack: Vec<(usize, Vec<u32>, usize)> = vec![(0, succs(&f.blocks[0].term), 0)];
    st[0] = 1;
    while let Some(top) = stack.last_mut() {
        if top.2 < top.1.len() {
            let s = top.1[top.2] as usize;
            top.2 += 1;
            if s >= n {
                continue;
            }
            match st[s] {
                1 => return true,
                0 => {
                    st[s] = 1;
                    stack.push((s, succs(&f.blocks[s].term), 0));
                }
                _ => {}
            }
        } else {
            st[top.0] = 2;
            stack.pop();
        }
    }
    false
}

/// Record a function's LIR statistics (driver.rs compile_fn).
pub fn note(f: &LFunc) {
    if !on() {
        return;
    }
    let mut s = Stats { has_loop: has_loop(f), init: f.is_init, ..Default::default() };
    let mut named = Vec::new();
    for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
        s.ops += 1;
        match &i.op {
            LOp::MakeClosure(d, _) | LOp::FuncObj(d) | LOp::CallDirect(d, _) if *d != f.id => named.push(*d),
            LOp::EvalMods(steps) => named.extend(steps.iter().map(|s| s.func).filter(|&d| d != f.id)),
            _ => {}
        }
        match &i.op {
            LOp::GetIC(..) | LOp::SetIC(..) | LOp::CallMethodIC(..) | LOp::GlobalIC(..) => s.ic += 1,
            LOp::GetElemV(..) | LOp::SetElemV(..) | LOp::CallMethodElem(..) | LOp::Call(..) | LOp::Construct(..) | LOp::VAdd(..) | LOp::VCmp(..) | LOp::VRel(..) | LOp::VToStr(..) | LOp::Rt(..) => s.generic += 1,
            LOp::Opt(_) => s.opt += 1,
            _ => {}
        }
    }
    s.ops += f.blocks.len() as u32; // the terminators
    stats().lock().unwrap().insert(f.id, s);
    refs().lock().unwrap().extend(named);
}

fn clean(s: &str) -> String {
    s.chars().map(|c| if c == '\t' || c == '\n' || c == '\r' { ' ' } else { c }).collect()
}

fn c_str(s: &str) -> String {
    let mut o = String::from("\"");
    for b in s.bytes() {
        match b {
            b'"' => o.push_str("\\\""),
            b'\\' => o.push_str("\\\\"),
            b'\t' => o.push_str("\\t"),
            0x20..=0x7e => o.push(b as char),
            _ => {
                let _ = write!(o, "\\{:03o}", b);
            }
        }
    }
    o.push('"');
    o
}

/// Instrument the units (counter entry + increment after the opening line of each function's direct entry
/// `f_<id>(...)`) and write the static table. No-op unless TSN_V2_FN_COUNT is set.
pub fn apply(units: &mut [Unit], owner: &FxHashMap<hir::DeclId, usize>, mods: &[hir::Module]) -> Result<(), String> {
    if !on() {
        return Ok(());
    }
    let st = stats().lock().unwrap();
    let rf = refs().lock().unwrap();
    let mut table = String::new();
    for u in units.iter_mut() {
        let module = owner.get(&u.id).map(|&m| mods[m].path.as_str()).unwrap_or("?");
        let (module, name) = (clean(module), clean(&u.name));
        let id = format!("{:016x}", u.id.0);
        let s = st.get(&u.id).copied().unwrap_or_default();
        let _ = writeln!(table, "{id}\t{module}\t{name}\t{}\t{}\t{}\t{}\t{}\t{}\t{}", s.ops, s.has_loop as u8, s.init as u8, s.ic, s.generic, s.opt, rf.contains(&u.id) as u8);
        let head = format!(" f_{id}(");
        let Some(at) = u.text.lines().scan(0usize, |off, l| {
            let o = *off;
            *off += l.len() + 1;
            Some((o, l))
        })
        .find(|(_, l)| l.starts_with("TSN2_UFN ") && l.contains(&head) && l.contains('{'))
        // (on the head's own line, the position tables count the body's lines (emit_c_srcpos.rs); right after its `{`: the
        // line may end with a `// name` comment)
        .map(|(o, l)| o + l.find('{').map_or(l.len(), |b| b + 1)) else {
            continue;
        };
        const FNCNT_SEC: &str = if cfg!(target_os = "macos") { "__DATA,tsn2_fncnt" } else { "tsn2_fncnt" };
        let entry = format!(
            " {{ static TsnFnCnt2 fc_ __attribute__((section(\"{FNCNT_SEC}\"), used, aligned(8))) = {{ 0, 0, 0x{id}ull, {} }}; fc_.n++;{} }}",
            c_str(&format!("{module}\t{name}")),
            if s.init { " tsn2_fncnt_init(&fc_);" } else { "" }
        );
        u.text.insert_str(at.min(u.text.len()), &entry);
    }
    let path = std::env::var("TSN_V2_FN_TABLE").ok().filter(|p| !p.is_empty()).unwrap_or_else(|| "fncount.tsv".into());
    std::fs::write(&path, table).map_err(|e| format!("cannot write {path}: {e}"))
}
