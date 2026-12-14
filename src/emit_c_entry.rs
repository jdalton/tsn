//! Share [[Call]] argument unpacking outside direct loop callees (predict_hot.rs). Each e_<id> retains its
//! own address and passes f_<id> to the runtime helper for its arity (rt/tsn2_entry.h, tsn2_e0 to tsn2_e6).
//! The helpers take and return only boxed values. Rest parameters use the function's own entry.
//! Split C and Forge also share zero- and one-argument entries. In one-file C, taking the direct entry's
//! address can cost gcc the opportunity to fold its body into the sole caller, so keep short entries inline.
//! TSN_V2_ENTRY=own: every function keeps its own entry.
use super::*;

const MAX: u32 = 6;

fn split() -> bool {
    static M: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    *M.get_or_init(|| std::env::var_os("TSN_V2_SPLIT").is_some_and(|d| !d.is_empty()))
}

/// A loop callee keeps its direct argument unpacking. The runtime helpers take and return only boxed values.
pub fn eligible(f: &LFunc) -> bool {
    static ON: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    !f.loop_callee && !f.rest && f.rty == LTy::V && f.nparams <= MAX && f.ptys.iter().all(|t| *t == LTy::V)
        && *ON.get_or_init(|| std::env::var("TSN_V2_ENTRY").map_or(true, |v| v != "own"))
}

/// Writes f's [[Call]] entry as a jump to the shared one and returns true, or returns false (the caller writes its own).
pub fn shared(o: &mut String, f: &LFunc) -> bool {
    if !eligible(f) || (f.nparams < 2 && !split()) {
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
