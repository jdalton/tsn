//! `typeof x === "function"`: the test of x's type itself (OOp::TypeofIs) instead of a comparison of two strings. The result
//! of typeof depends on the value alone (an object's callability never changes), so when it is tested does not matter.
use super::hir::BinOp;
use super::lir::{LFunc, LOp, LVal, Strings};
use super::lir_opt::OOp;
use rustc_hash::{FxHashMap, FxHashSet};

/// The C test of each result of typeof (rt/tsn2_opt.h).
fn test(s: &str) -> Option<&'static str> {
    Some(match s {
        "number" => "tsn2_isnum",
        "string" => "tsn2_isstr",
        "boolean" => "tsn2_isbool",
        "undefined" => "tsn2p_isundef",
        "symbol" => "tsn2_issym",
        "bigint" => "tsn2_isbig",
        "function" => "tsn2p_tyfn",
        "object" => "tsn2p_tyobj",
        _ => return None,
    })
}

pub fn run(f: &mut LFunc, strs: &Strings) {
    let mut ty: FxHashMap<LVal, LVal> = FxHashMap::default();
    let mut text: FxHashMap<LVal, &'static str> = FxHashMap::default();
    for i in f.blocks.iter().flat_map(|b| &b.insts) {
        match &i.op {
            LOp::VTypeof(v) => {
                ty.insert(i.dst, *v);
            }
            LOp::ConstStr(s) => {
                if let Some(t) = test(&strs.list[*s as usize]) {
                    text.insert(i.dst, t);
                }
            }
            _ => {}
        }
    }
    if ty.is_empty() {
        return;
    }
    for i in f.blocks.iter_mut().flat_map(|b| &mut b.insts) {
        if let LOp::VCmp(op @ (BinOp::StrictEq | BinOp::StrictNe | BinOp::LooseEq | BinOp::LooseNe), a, b) = &i.op {
            let eq = matches!(op, BinOp::StrictEq | BinOp::LooseEq);
            let hit = |x: &LVal, y: &LVal| Some((*ty.get(x)?, *text.get(y)?));
            if let Some((v, t)) = hit(a, b).or_else(|| hit(b, a)) {
                i.op = LOp::Opt(OOp::TypeofIs(eq, t, v));
            }
        }
    }
    // the results of typeof nothing reads any more
    let used: FxHashSet<LVal> = super::emit_c::reads(f).into_iter().collect();
    for b in &mut f.blocks {
        b.insts.retain(|i| !matches!(i.op, LOp::VTypeof(_)) || used.contains(&i.dst));
    }
}
