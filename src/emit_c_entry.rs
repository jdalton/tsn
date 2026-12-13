//! The [[Call]] entry e_<id> of a function no loop runs (LFunc::once, predict_hot.rs) as a jump to a shared one
//! (rt/tsn2_entry.h `tsn2_e<n>`): the entry passes the direct entry's address, the shared one unpacks the arguments and
//! jumps there. Each e_ was its own unpacking, 61 B on average — 106 k of them, 6.45 MB of a large Node.js daemon's .text
//! (REPORT-v2size §8); now ~11 B. A function a loop may run keeps its own (no extra jump on its generic calls).
//! Only the plain signature: every parameter and the result a TsnV, no rest parameter, at most TSN2_E_MAX parameters.
//! Split programs only (TSN_V2_SPLIT): a one-file program's entries are static and gcc inlined the shared one back into each
//! (library table .text +0.1–0.5 %). TSN_V2_ENTRY=own: every function keeps its own entry.
use super::*;

const MAX: u32 = 6;

fn on() -> bool {
    static M: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    *M.get_or_init(|| std::env::var_os("TSN_V2_SPLIT").is_some_and(|d| !d.is_empty()) && std::env::var("TSN_V2_ENTRY").map_or(true, |v| v != "own"))
}

/// Writes f's [[Call]] entry as a jump to the shared one and returns true, or returns false (the caller writes its own).
/// Used for every plain-signature function a loop does not call directly (`!f.loop_callee`; hot loop callees keep their own).
pub fn shared(o: &mut String, f: &LFunc) -> bool {
    if !on() || f.loop_callee || f.rest || f.rty != LTy::V || f.nparams > MAX || f.ptys.iter().any(|t| *t != LTy::V) {
        return false;
    }
    let _ = writeln!(
        o,
        "TSN2_UFN TsnV {}(TsnFn2 *self, TsnV this_, int argc, const TsnV *argv) {{ return tsn2_e{}(self, this_, argc, argv, (void *){}); }}\n",
        ename(f.id),
        f.nparams,
        fname(f.id)
    );
    true
}
