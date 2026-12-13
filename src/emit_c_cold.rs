//! Code size (REPORT-v2pi §29): outside loops the runtime's larger inline fast paths are calls (rt/tsn2_cold.h: `<name>_o`,
//! one copy in the program). Inside a loop — a block on a cycle of the function's CFG — they stay inline; so do the ones whose
//! call costs time (ONCE: a library's hot leaf functions are outside loops) in every function a loop may run (predict_hot.rs).
use super::*;
use crate::lir::LInst;
use crate::lir_opt::OOp;
use std::borrow::Cow;

/// The inline runtime functions with an out-of-line twin, used outside loops in functions a loop may run. Not the own-property
/// load tsn2p_getm: a function a loop calls once per element (a tokenizer's state functions) has no loop of its own, and its
/// loads as calls were 18% of htmlparser2 (REPORT-v2pi §37; tsn2p_getmp, a prototype's, is a call as before: no time, 0.7 MB).
/// (tsn2p_getmpd, the method load of a call with a predicted target (OOp::CallMD), stays inline there: the load as a call
/// was most of what the direct call saved in noble-curves' point `add` / `double`, 17 field calls each, no loop)
const TWINS: &[&str] = &["tsn2p_getmp", "tsn2p_callm", "tsn2_lt", "tsn2_le", "tsn2_new_obj0"];
/// Those and tsn2p_getm: the functions a loop may run but does not call directly (predict_hot.rs `loop_callees`).
const TWINS_FAR: &[&str] = &["tsn2p_getm", "tsn2p_getmp", "tsn2p_getmpd", "tsn2p_callm", "tsn2_lt", "tsn2_le", "tsn2_new_obj0", "tsn2p_cca_maybe", "tsn2p_ns_str", "tsn2p_ns_arr", "tsn2p_ns_num", "tsn2p_ns_regexp", "tsn2p_ns_stru", "tsn2p_ns_date", "tsn2p_cm_get", "tsn2p_cm_has", "tsn2p_cm_del", "tsn2p_cm_sadd", "tsn2p_cm_set"];
/// Those, and the ones that are calls only in functions no loop runs (the tsn2p_rx*: a predicted pattern's matcher called
/// directly, rt/tsn2_cold.h — in a function a loop may run the direct call is the point, REPORT-v2pi §54). Not `===`: a
/// function taken for run-once may still be called per element (fuse.js' searchIn: its string compares out of line, even with
/// numbers and the same value inline, were 4–7% of the run; docs/REPORT-v2size.md §10).
const ONCE: &[&str] = &["tsn2p_getm", "tsn2p_getmp", "tsn2p_getmpd", "tsn2p_callm", "tsn2p_cca_maybe", "tsn2p_ns_str", "tsn2p_ns_arr", "tsn2p_ns_num", "tsn2p_ns_regexp", "tsn2p_ns_stru", "tsn2p_ns_date", "tsn2p_cm_get", "tsn2p_cm_has", "tsn2p_cm_del", "tsn2p_cm_sadd", "tsn2p_cm_set", "tsn2_truthy", "tsn2_add", "tsn2_get", "tsn2_set", "tsn2_set_wb", "tsn2_new_obj", "tsn2_new_obj0", "tsn2_alloc_obj_noinit", "tsn2p_lit_alloc", "tsn2_lt", "tsn2_le", "tsn2_tonum", "tsn2_tonum_mix", "tsn2_sub_v", "tsn2_mul_v", "tsn2_band_v", "tsn2_bor_v", "tsn2_bxor_v", "tsn2_shl_v", "tsn2_shr_v", "tsn2_looseeq", "tsn2_bitnot_v", "tsn2p_rx_test", "tsn2p_rx_exec", "tsn2p_rx_match", "tsn2p_rx_replace", "tsn2p_rxs_match", "tsn2p_rxs_replace", "tsn2p_rx_exec_c", "tsn2p_rx_match_c", "tsn2p_rxs_match_c", "tsn2p_priv_get", "tsn2p_priv_set", "tsn2p_get_elemv", "tsn2p_set_elemv", "tsn2_wb", "tsn2p_get_len", "tsn2p_get_bytelen"];

/// `o[i]` / `o.length` of a receiver that may be a string or an array (rt/tsn2_elem.h): the twin is the form without the
/// inline string path. Inline in the blocks a loop runs; with `dual=hot` also anywhere in a function a loop calls directly
/// (pi .text: docs/REPORT-v2num.md).
const DUAL: &[&str] = &["tsn2p_getlen2", "tsn2p_get_elema2", "tsn2p_get_elemv2"];

/// Those, and more, in the generic body of a receiver-contract function (`Cold::new`): run only for receivers the contract
/// does not cover.
const GENERIC: &[&str] = &["tsn2p_getm", "tsn2p_getmp", "tsn2p_getmpd", "tsn2p_callm", "tsn2p_cca_maybe", "tsn2p_ns_str", "tsn2p_ns_arr", "tsn2p_ns_num", "tsn2p_ns_regexp", "tsn2p_ns_stru", "tsn2p_ns_date", "tsn2p_cm_get", "tsn2p_cm_has", "tsn2p_cm_del", "tsn2p_cm_sadd", "tsn2p_cm_set", "tsn2_truthy", "tsn2_add", "tsn2_get", "tsn2_set", "tsn2_set_wb", "tsn2_new_obj", "tsn2_new_obj0", "tsn2_alloc_obj_noinit", "tsn2p_lit_alloc", "tsn2_lt", "tsn2_le", "tsn2_tonum", "tsn2_tonum_mix", "tsn2_sub_v", "tsn2_mul_v", "tsn2_band_v", "tsn2_bor_v", "tsn2_bxor_v", "tsn2_shl_v", "tsn2_shr_v", "tsn2_looseeq", "tsn2_bitnot_v", "tsn2p_rx_test", "tsn2p_rx_exec", "tsn2p_rx_match", "tsn2p_rx_replace", "tsn2p_rxs_match", "tsn2p_rxs_replace", "tsn2p_rx_exec_c", "tsn2p_rx_match_c", "tsn2p_rxs_match_c", "tsn2p_priv_get", "tsn2p_priv_set", "tsn2_stricteq", "tsn2p_get_elemv", "tsn2p_set_elemv"];

/// A module init without a loop runs once, straight through: optimized for size (gcc's `cold`) in split programs. In a one-file
/// program gcc would take what only such an init calls (the program's main function) for cold too.
pub fn attr(f: &LFunc) -> &'static str {
    if f.is_init && !Cold::new(f).hot.contains(&true) { "TSN2_ONCE " } else { "" }
}

/// TSN_V2_GENERIC_COLD / `generic_cold=` in TSN_V2_OPT (default 1): a receiver-contract function's generic body has every fast
/// path out of line (`Cold::new`)
fn generic_cold() -> bool {
    static M: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    *M.get_or_init(|| {
        let opt = std::env::var("TSN_V2_OPT").unwrap_or_default();
        let v = std::env::var("TSN_V2_GENERIC_COLD").ok().or_else(|| opt.split(',').find_map(|t| t.trim().strip_prefix("generic_cold=").map(str::to_string)));
        v.as_deref() != Some("0")
    })
}

/// TSN_V2_FAR_GUARDS / `far_guards=` in TSN_V2_OPT: `Cold::inst`'s guards as calls outside cycles of the functions no loop
/// runs (`once`), of those and the ones no loop calls directly (`far`, default: REPORT-v2gc2 "far_guards by default"),
/// nowhere (`0`)
fn far_guards(f: &LFunc) -> bool {
    static M: std::sync::OnceLock<u8> = std::sync::OnceLock::new();
    let m = *M.get_or_init(|| {
        let opt = std::env::var("TSN_V2_OPT").unwrap_or_default();
        let v = std::env::var("TSN_V2_FAR_GUARDS").ok().or_else(|| opt.split(',').find_map(|t| t.trim().strip_prefix("far_guards=").map(str::to_string)));
        match v.as_deref() {
            Some("0") => 0,
            Some("once") => 1,
            _ => 2,
        }
    });
    m == 2 && (f.once || !f.loop_callee) || m == 1 && f.once
}

pub struct Cold {
    /// per block: on a cycle
    hot: Vec<bool>,
    twins: &'static [&'static str],
    once: bool,
    /// the DUAL forms are their twins outside loops
    dual_out: bool,
    /// no loop runs the function (`far_guards`): a shape-guarded property access outside a cycle is the runtime's call
    far: bool,
    /// a loop calls the function directly (predict_hot.rs), and it is not run once: DataView's read inline in all its blocks
    lcall: bool,
}

impl Cold {
    pub fn new(f: &LFunc) -> Cold {
        use crate::heat::{self, Heat, Source};
        let e: Vec<Vec<u32>> = f.blocks.iter().map(|b| exc::succs(b).iter().map(|x| x.0).collect()).collect();
        let mut hot = crate::predict::on_cycle(&e);
        // the function's heat (src/heat.rs): driver.rs set once / loop_callee from it; a hint also decides the blocks: a
        // hinted cold function has every fast path out of line (a run does not reach it), a hinted hot one none
        let (h, src) = heat::func(f.id, heat::static_func(!f.once, f.loop_callee));
        if src == Source::Hint {
            hot.iter_mut().for_each(|x| *x = h == Heat::Hot);
        }
        // the generic body of a function with a receiver contract (emit_c.rs: the body after a failed check, its own cold
        // function): every fast path out of line, as in a function that runs once — the contract body (the clone) is the one
        // the program runs; this one is for legal but unusual receivers (`generic_cold=0`: as any function)
        if f.rcon.is_some() && super::rcon_split() && generic_cold() {
            hot.iter_mut().for_each(|x| *x = false);
            return Cold { hot, twins: GENERIC, once: true, dual_out: true, far: true, lcall: false };
        }
        Cold { hot, twins: if f.once { ONCE } else if f.loop_callee { TWINS } else { TWINS_FAR }, once: f.once, dual_out: !(f.loop_callee && crate::predict::pspec::dual() == 2), far: far_guards(f), lcall: f.loop_callee && !f.once }
    }

    /// is block `b` on a cycle?
    pub fn hot(&self, b: usize) -> bool {
        self.hot[b]
    }

    /// is this a run-once or generic-fallback function (where element writes skip the inline array check)?
    pub fn is_once(&self) -> bool {
        self.once
    }

    /// Instruction `i` of block `b`, as it is emitted: a call of the method the solver expects (a test, the direct call and the
    /// other call) is a plain method call where no loop runs it: not in a block on a cycle, in a function no loop reaches
    /// (predict_hot.rs). Not in every block on no cycle: a hot function's straight-line calls (a field's mul / add called by an
    /// outer loop) lose the direct call (noble-curves 1.05x, REPORT-v2pi §36).
    pub fn inst<'a>(&self, i: &'a LInst, b: usize) -> Cow<'a, LInst> {
        let LOp::Opt(op) = &i.op else { return Cow::Borrowed(i) };
        // a shape guard (an unescaped object's slot, lir_opt.rs IPred::Guard) where no loop runs it: the property access as the
        // runtime's out-of-line call (the empty guard list; lir_opt.rs), as before the object's site stayed unescaped — the
        // inline shape tests and slot loads / stores doubled cold functions (pi .text +45 KB, the web streams' state objects;
        // docs/REPORT-v2gc2.md)
        if self.far && !self.hot[b] {
            match op {
                OOp::GetGuard(n, o, k, l) if !l.is_empty() => return Cow::Owned(LInst { op: LOp::Opt(OOp::GetGuard(*n, *o, *k, vec![])), ..i.clone() }),
                OOp::SetGuard(n, o, k, l, v) if !l.is_empty() => return Cow::Owned(LInst { op: LOp::Opt(OOp::SetGuard(*n, *o, *k, vec![], *v)), ..i.clone() }),
                _ => {}
            }
        }
        if !self.once || self.hot[b] {
            return Cow::Borrowed(i);
        }
        let op = match op {
            OOp::CallMD(n, o, k, _, _, va, _) => OOp::CallM(*n, *o, *k, va.clone()),
            OOp::CallMDF(m, o, k, _, _, va, _) => OOp::CallMF(*m, *o, *k, va.clone()),
            _ => return Cow::Borrowed(i),
        };
        Cow::Owned(LInst { op: LOp::Opt(op), ..i.clone() })
    }

    /// The C text of an instruction of block `b`, `o[at..]`: the calls of inline functions become calls of their twins when the
    /// block is in no loop.
    pub fn outline(&self, o: &mut String, at: usize, b: usize) {
        if !self.hot[b] && (o[at..].contains("tsn2_truthy") || self.twins.iter().any(|t| o[at..].contains(t))) {
            let t = twins(&o[at..], self.twins);
            o.truncate(at);
            o.push_str(&t);
        }
        // DataView's inline integer read (rt/tsn2_bytes.h tsn2p_dv_get) only in the blocks a loop runs and in the functions a
        // loop calls directly (DataView's getUint32 called by a hash's block loop): elsewhere the call (pi .text +4 KB with it at
        // every site)
        if !self.hot[b] && !self.lcall && o[at..].contains("tsn2p_dv_get(") {
            let t = twins(&o[at..], &["tsn2p_dv_get"]);
            o.truncate(at);
            o.push_str(&t);
        }
        if !self.hot[b] && self.dual_out && DUAL.iter().any(|t| o[at..].contains(t)) {
            let t = twins(&o[at..], DUAL);
            o.truncate(at);
            o.push_str(&t);
        }
    }
}

/// `t` with `<name>(` → `<name>_o(` for the names in `names` (whole identifiers, not in string literals); a tsn2_truthy that is not
/// one of them becomes tsn2_truthy_m (inline, strings and numbers out of line)
fn twins(t: &str, names: &[&str]) -> String {
    let b = t.as_bytes();
    let ident = |c: u8| c.is_ascii_alphanumeric() || c == b'_';
    let mut out = String::with_capacity(t.len() + 16);
    let (mut i, mut done) = (0, 0);
    while i < b.len() {
        if b[i] == b'"' {
            i += 1;
            while i < b.len() && b[i] != b'"' {
                i += if b[i] == b'\\' { 2 } else { 1 };
            }
            i += 1;
        } else if ident(b[i]) {
            let s = i;
            while i < b.len() && ident(b[i]) {
                i += 1;
            }
            if b.get(i) == Some(&b'(') {
                let twin = if names.contains(&&t[s..i]) { "_o" } else if &t[s..i] == "tsn2_truthy" { "_m" } else { "" };
                if !twin.is_empty() {
                    out.push_str(&t[done..i]);
                    out.push_str(twin);
                    done = i;
                }
            }
        } else {
            i += 1;
        }
    }
    out.push_str(&t[done..]);
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn names() {
        assert_eq!(twins("v1 = tsn2_x(a, tsn2_x(b), xtsn2_x(c), tsn2_xy(d), \"tsn2_x(\\\"tsn2_x(\", tsn2_x);", &["tsn2_x"]), "v1 = tsn2_x_o(a, tsn2_x_o(b), xtsn2_x(c), tsn2_xy(d), \"tsn2_x(\\\"tsn2_x(\", tsn2_x);");
    }
}
