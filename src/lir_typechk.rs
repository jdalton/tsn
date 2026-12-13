//! Type checks (src/types.rs, MIR `Op::TypeChk`): their LIR expansion and C text.
use super::lir::{LExc, LInst, LOp, LTy, LVal, Sp};
use super::lir_opt::OOp;
use super::mir::ValId;
use super::predict::{P_BIG, P_BOOL, P_NULL, P_NUM, P_STR, P_UNDEF};
use super::types::{Mode, TChk};

/// `t`: the result's representation. Proven: no check.
pub(super) fn type_chk(s: &mut Sp, v: ValId, c: &TChk, proven: bool, t: LTy) -> LVal {
    let l = s.map[v as usize];
    if c.mode.debug() {
        let x = s.conv(l, LTy::V);
        // (Mode::Stat: known / not known to the solve)
        let tf = if c.mode == Mode::Stat { proven as u8 } else { c.tf };
        return s.push(LTy::V, LOp::Opt(OOp::TyDebug(x, Box::new(TChk { tf, ..c.clone() }))));
    }
    if proven || c.tf == 0 || c.mode == Mode::Trust || (c.kind == super::types::Kind::Field && kceil()) {
        return if s.ty_of(l) == LTy::V && t != LTy::V { s.push(t, LOp::Opt(OOp::Unbox(t, l))) } else { s.conv(l, t) };
    }
    let x = s.conv(l, LTy::V);
    s.push(t, LOp::Opt(OOp::TyChk(t, x, c.tf)))
}

/// TSN_V2_KCEIL=1 (or `kceil=1` in TSN_V2_OPT): every declared-field check point trusted, reads and stores — the ceiling of
/// what kinded-class clones of the hot methods could save (REPORT-v2slot R7; a measurement: a lie is undefined behaviour)
fn kceil() -> bool {
    static M: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    *M.get_or_init(|| {
        let opt = std::env::var("TSN_V2_OPT").unwrap_or_default();
        std::env::var("TSN_V2_KCEIL").is_ok_and(|v| v == "1") || opt.split(',').any(|t| t.trim() == "kceil=1")
    })
}

/// The C condition "`v` (a C variable) has one of these kinds".
fn test(v: &str, tf: u8) -> String {
    let mut alt = Vec::new();
    for (b, t) in [(P_NUM, "tsn2_isnum(@)"), (P_STR, "tsn2_isstr(@)"), (P_BOOL, "(@ == TSN2_TRUE || @ == TSN2_FALSE)"), (P_BIG, "tsn2_isbig(@)"), (P_UNDEF, "@ == TSN2_UNDEF"), (P_NULL, "@ == TSN2_NULL")] {
        if tf & b != 0 {
            alt.push(t.replace('@', v));
        }
    }
    alt.join(" || ")
}

/// A debug build's check: a statement.
pub fn debug_c(v: &str, c: &TChk) -> String {
    if c.mode == Mode::Stat {
        let n = super::types::RECV.iter().position(|r| *r == c.desc).unwrap();
        return format!("tsn2_ty_recv({n}, {})", c.tf);
    }
    let q = |s: &str| format!("\"{}\"", s.replace('\\', "\\\\").replace('"', "\\\"").replace(['\n', '\r'], " ").replace('?', "\\?"));
    let ok = if c.tf != 0 { test("tyv_", c.tf) } else { format!("tsn2_ty_match(tyv_, {}, NULL)", q(&c.desc)) };
    let at = c.at.rsplit('/').next().unwrap_or("");
    let msg = q(&format!("{at} ({}): expected {}", c.kind.name(), c.exp));
    if c.mode == Mode::Report {
        return format!("{{ TsnV tyv_ = {v}; TSN2_TY_REPORT(tyv_, {ok}, {}, {}, {msg}); }}", q(&c.desc), q(&c.label()));
    }
    format!("{{ TsnV tyv_ = {v}; if (__builtin_expect(!({ok}), 0)) tsn2_ty_throw(tyv_, {}, {msg}); }}", q(&c.desc))
}

/// The check as C statements: the pending exception and the jump to its handler are on the failing side only.
pub fn emit(o: &mut String, i: &LInst, d: &str, v: &dyn Fn(LVal) -> String, pos: &str, leave: &dyn Fn(&mut String, &LExc), loc: &str) -> bool {
    use std::fmt::Write;
    let LOp::Opt(OOp::TyChk(t, x, tf)) = &i.op else { return false };
    let _ = write!(o, "  {pos}{{ TsnV tyv_ = {}; if (__builtin_expect(!({}), 0)) {{ tsn2_type_fail(tyv_, {tf}, TSN2_PCLOC_ARG({loc})); ", v(*x), test("tyv_", *tf));
    leave(o, &i.exc);
    let _ = writeln!(o, "}} {d} = {}; }}", val(*t));
    true
}

fn val(t: LTy) -> &'static str {
    match t {
        LTy::F64 => "tsn2_d(tyv_)",
        LTy::Bool => "tyv_ == TSN2_TRUE",
        LTy::I32 => "(int32_t)tsn2_d(tyv_)",
        LTy::I64 => "(int64_t)tsn2_d(tyv_)",
        LTy::V | LTy::Cell => "tyv_",
    }
}

/// The check in a fast loop (emit_c_fast.rs): a value that fails leaves the copy (`no`: the jump when its condition holds).
pub fn fast(t: LTy, x: &str, tf: u8, d: &str, no: &dyn Fn(&str) -> String) -> String {
    format!("{{ TsnV tyv_ = {x}; {}{d} = {}; }}", no(&format!("!({})", test("tyv_", tf))), val(t))
}
