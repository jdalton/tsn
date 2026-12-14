//! The order of the program's functions in the executable (split emission; REPORT-v2pi §25): `order.ld`, which the
//! generated Makefile gives the linker (GNU ld's --section-ordering-file; every function has its own section). A page
//! fault in mapped code brings in the 64 KB around it, so code that runs at startup costs the least memory when it is
//! contiguous:
//!   1. TSN_V2_ORDER=<file> (optional): the functions a profile entered — the output of a counting build
//!      (TSN_V2_FN_COUNT, rt/tsn2_fncnt.h) — module inits in the order they ran, then the rest by entry count
//!   2. the module inits main reaches by direct calls (require() of a CommonJS module is one), in the order they run
//!   3. the functions those inits may call (direct calls, and the solver's call graph), nearest first
//!   4. the units' copies of small runtime functions
//! The rest stays where the linker puts it: module by module. Only the order of code depends on this file, and no C text
//! does (a program's units do not change when the order does).
use super::super::hir::DeclId;
use super::Unit;
use rustc_hash::{FxHashMap, FxHashSet};
use std::collections::VecDeque;
use std::fmt::Write;

/// What the linker stage knows about the program's calls (driver.rs): the module init functions (those only require() or
/// import() loads too) and the solved call graph of what they reach (predict_calls.rs).
#[derive(Default)]
pub struct Calls {
    pub inline_predicates: FxHashSet<DeclId>,
    pub inits: FxHashSet<DeclId>,
    pub calls: FxHashMap<DeclId, Vec<DeclId>>,
}

/// the functions `t` names by their direct entry (`f_<16 hex digits>` as a whole identifier), in text order
fn direct(t: &str) -> Vec<DeclId> {
    let b = t.as_bytes();
    let ident = |c: u8| c.is_ascii_alphanumeric() || c == b'_';
    t.match_indices("f_")
        .filter(|&(i, _)| (i == 0 || !ident(b[i - 1])) && i + 18 <= b.len() && (i + 18 == b.len() || !ident(b[i + 18])))
        .filter_map(|(i, _)| u64::from_str_radix(t.get(i + 2..i + 18)?, 16).ok().map(DeclId))
        .collect()
}

/// `<fn id>\t<count>\t<module>\t<name>\t<init order>\t…` per function and run (rt/tsn2_fncnt.h): the entered ones
fn profile(text: &str) -> Vec<DeclId> {
    let mut e: FxHashMap<u64, (u64, u64)> = FxHashMap::default();
    for l in text.lines() {
        let f: Vec<&str> = l.split('\t').collect();
        let (Some(Ok(id)), Some(Ok(n))) = (f.first().map(|x| u64::from_str_radix(x, 16)), f.get(1).map(|x| x.parse::<u64>())) else { continue };
        if n == 0 {
            continue;
        }
        let seq = f.get(4).and_then(|x| x.parse().ok()).filter(|&s| s > 0).unwrap_or(u64::MAX);
        let x = e.entry(id).or_insert((0, u64::MAX));
        x.0 += n;
        x.1 = x.1.min(seq);
    }
    let mut v: Vec<(u64, std::cmp::Reverse<u64>, u64)> = e.into_iter().map(|(id, (n, seq))| (seq, std::cmp::Reverse(n), id)).collect();
    v.sort();
    v.into_iter().map(|x| DeclId(x.2)).collect()
}

/// the static order: 2. and 3. above
fn static_order(byid: &FxHashMap<DeclId, &Unit>, roots: &[DeclId], c: &Calls) -> Vec<DeclId> {
    let mut callees: FxHashMap<DeclId, Vec<DeclId>> = FxHashMap::default();
    let mut direct_of = |d: DeclId| {
        callees
            .entry(d)
            .or_insert_with(|| {
                byid.get(&d)
                    .map(|u| {
                        let mut v = direct(&u.text);
                        v.extend(u.mod_seqs.iter().flat_map(|(_, ss)| ss.iter().map(|s| s.func)));
                        v
                    })
                    .unwrap_or_default()
            })
            .clone()
    };
    // the inits: depth first over direct calls (through the functions in between), each where it is first called
    let mut out: Vec<DeclId> = Vec::new();
    let mut seen: FxHashSet<DeclId> = FxHashSet::default();
    let is_init = |d: &DeclId| c.inits.contains(d) || roots.contains(d);
    for r in roots {
        let mut st = vec![*r];
        while let Some(d) = st.pop() {
            if !byid.contains_key(&d) || !seen.insert(d) {
                continue;
            }
            if is_init(&d) {
                out.push(d);
            }
            st.extend(direct_of(d).into_iter().rev());
        }
    }
    // what they call: breadth first
    let mut listed: FxHashSet<DeclId> = out.iter().copied().collect();
    let mut q: VecDeque<DeclId> = out.iter().copied().collect();
    while let Some(d) = q.pop_front() {
        let far = c.calls.get(&d).into_iter().flatten().copied();
        for t in direct_of(d).into_iter().chain(far) {
            if byid.contains_key(&t) && listed.insert(t) {
                out.push(t);
                q.push_back(t);
            }
        }
    }
    out
}

/// order.ld's text. `roots`: the inits main calls, in order.
pub fn order_file(units: &[Unit], roots: &[DeclId], c: &Calls) -> Result<String, String> {
    let byid: FxHashMap<DeclId, &Unit> = units.iter().map(|u| (u.id, u)).collect();
    let mut order = match std::env::var("TSN_V2_ORDER").ok().filter(|p| !p.is_empty()) {
        Some(p) => {
            let t = std::fs::read(&p).map_err(|e| format!("TSN_V2_ORDER: cannot read {p}: {e}"))?;
            let v: Vec<DeclId> = profile(&String::from_utf8_lossy(&t)).into_iter().filter(|d| byid.contains_key(d)).collect();
            if v.is_empty() {
                return Err(format!("TSN_V2_ORDER: {p} names no function of this program"));
            }
            v
        }
        None => Vec::new(),
    };
    let have: FxHashSet<DeclId> = order.iter().copied().collect();
    order.extend(static_order(&byid, roots, c).into_iter().filter(|d| !have.contains(d)));
    // (static modules' startup functions run before every init: emit_c_split.rs INIT_SEC)
    let mut o = String::from("/* generated by tsn v2 (src/emit_c_layout.rs) */\n.text : {\n  *(.text.hot.tsn2_init)\n");
    for d in &order {
        let id = format!("{:016x}", d.0);
        let _ = writeln!(o, "  *(.text.hot.tsn2_init.{id} .text.f_{id} .text.f_{id}.* .text.unlikely.f_{id} .text.e_{id} .text.c_{id} .text.r_{id} .text.r_{id}.*)");
    }
    // the units' own copies of the runtime's small functions (rt's static inline ones gcc did not inline): hot, and one
    // in every module's code otherwise
    o.push_str("  *(.text.tsn2*)\n}\n");
    // the string constants, together (emit_c_consts.rs)
    // first those that are names the runtime interns (its start reads them: emit_c_rtnames.rs), then those the module
    // inits name: the ones a start reads
    o.push_str(".rodata : {\n");
    let mut seen = FxHashSet::default();
    let rt = super::rtnames::names();
    let mut first: Vec<String> = units
        .iter()
        .flat_map(|u| u.strings.iter().chain(u.shapes.iter().flat_map(|s| s.keys.iter())))
        .filter(|s| rt.contains(s.as_str()))
        .map(|s| super::consts::ks(&super::sname(s)))
        .collect();
    first.sort();
    for n in first {
        if seen.insert(n.clone()) {
            let _ = writeln!(o, "  *(.gnu.linkonce.r.{n})");
        }
    }
    // the inits' first, then those of the functions they may call, in the order of the code above (nearest first; with a
    // profile, the entered ones first): a start reads the constants of the code it runs
    let inits = order.iter().filter(|d| c.inits.contains(d) || roots.contains(d));
    let rest = order.iter().filter(|d| !(c.inits.contains(d) || roots.contains(d)));
    for u in inits.chain(rest).filter_map(|d| byid.get(d)) {
        for s in u.strings.iter().chain(u.shapes.iter().flat_map(|s| s.keys.iter())) {
            let n = super::consts::ks(&super::sname(s));
            if !s.starts_with(super::BIGINT_MARK) && !s.starts_with(super::super::regex_c::MARK) && seen.insert(n.clone()) {
                let _ = writeln!(o, "  *(.gnu.linkonce.r.{n})");
            }
        }
    }
    o.push_str("  *(.gnu.linkonce.r.ks_*)\n}\n");
    Ok(o)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn names() {
        assert_eq!(direct("f_00000000000000ab(x) + xf_00000000000000ac() e_00000000000000ad f_00000000000000aez f_0000000000000001"), vec![DeclId(0xab), DeclId(1)]);
    }
    #[test]
    fn profiles() {
        // inits by order, then by count; not entered: left out; two runs add up
        let t = "0a\t2\tm\tf\t0\t0\t0\n0b\t1\tm\t<module init>\t2\t0\t0\n0c\t1\tm\t<module init>\t1\t0\t0\n0d\t0\tm\tg\t0\t0\t0\n0e\t3\tm\th\t0\t0\t0\n0a\t2\tm\tf\t0\t0\t0\n";
        assert_eq!(profile(t), vec![DeclId(0xc), DeclId(0xb), DeclId(0xa), DeclId(0xe)]);
    }
}
