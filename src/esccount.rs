//! The escape census (TSN_V2_ESC_COUNT=1 at build time; rt/tsn2_esc.h, tools/v2-esc.sh, docs/REPORT-v2stack.md;
//! design-v2-ir.md §12.4 step 1): how many allocations never outlive the frame that made them, per place. Every generated
//! function pushes a frame; every instruction that may allocate names its place first; every value an instruction produces is
//! checked (a value from a deeper or dead frame has escaped it); module stores and the arguments of calls whose target is not
//! known are reported. The fast copies of loops are not made. Never in an ordinary build.
use super::lir::{LFunc, LInst, LOp, LTy, LVal, Strings};
use super::lir_opt::OOp;

pub fn on() -> bool {
    static ON: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    *ON.get_or_init(|| std::env::var("TSN_V2_ESC_COUNT").is_ok_and(|v| !v.is_empty() && v != "0"))
}

/// The statement that opens a function's census frame (after its locals' declarations, before any label).
pub fn enter() -> &'static str {
    if on() {
        "  TSN2_ESC_ENTER;\n"
    } else {
        ""
    }
}

/// what an instruction is, for the census's categories (tsn2_esc.h `tsn2_esc_cat` reads "lit", "new", "cell", "iter")
fn label(op: &LOp, strs: &Strings) -> Option<String> {
    let k = |i: u32| strs.list.get(i as usize).map_or("?".to_string(), |s| s.to_string());
    Some(match op {
        LOp::ConstF64(_) | LOp::ConstBool(_) | LOp::ConstUndef | LOp::ConstNull | LOp::ConstStr(_) | LOp::Param(_) | LOp::BoxF64(_) | LOp::BoxBool(_) | LOp::BoolToF64(_) | LOp::TruthyV(_) | LOp::TruthyF64(_) => return None,
        LOp::F64Bin(..) | LOp::F64Cmp(..) | LOp::F64Neg(_) | LOp::F64BitNot(_) | LOp::BoolNot(_) | LOp::BoolEq(..) | LOp::VIsNullish(_) | LOp::LoadMod(_) | LOp::StoreMod(..) => return None,
        LOp::LoadCell(_) | LOp::StoreCell(..) | LOp::EnvCell(_) | LOp::EnvVal(_) | LOp::This | LOp::NewTarget | LOp::CatchValue | LOp::ResumeKind | LOp::ResumeVal => return None,
        LOp::NewObj(..) | LOp::Opt(OOp::NewLit(..) | OOp::LitTree(_)) => "lit".into(),
        LOp::Opt(OOp::NewInst { .. }) | LOp::Construct(..) => "new".into(),
        LOp::Rt("tsn2_copy_data_props" | "tsn2_spread_obj" | "tsn2_spread_obj0", _) => "spread".into(),
        LOp::MakeClosure(..) | LOp::FuncObj(_) => "closure".into(),
        LOp::NewCell(_) => "cell".into(),
        LOp::NewArr(v) | LOp::Opt(OOp::NewArrF(v)) => format!("arr{}", v.len()),
        LOp::Opt(OOp::CallMD(_, _, m, ..) | OOp::CallMDF(_, _, m, ..)) => format!("call:{}", k(*m)),
        LOp::CallDirect(..) | LOp::Opt(OOp::Call { .. } | OOp::CallMaybe { .. } | OOp::CallG { .. }) => "call".into(),
        LOp::Opt(OOp::ArrIter { .. }) => "arriter".into(),
        LOp::CallMethodIC(_, _, m, _) | LOp::Opt(OOp::CallM(_, _, m, _) | OOp::CallMF(_, _, m, _)) => format!("calldyn:{}", k(*m)),
        LOp::Call(..) | LOp::CallMethodElem(..) => "calldyn".into(),
        LOp::Native(n, _) => format!("rt:{n}"),
        LOp::Opt(OOp::CallNative(n, ..)) => format!("rt:{n}"),
        LOp::Rt(n, _) => format!("rt:{n}"),
        LOp::VAdd(..) => "add".into(),
        LOp::VToStr(_) => "tostr".into(),
        LOp::Opt(OOp::Cat(_) | OOp::CatPart(..)) => "cat".into(),
        LOp::Opt(OOp::StrFn(n, ..)) => format!("strfn:{}", n.trim_start_matches("tsn2p_")),
        LOp::DelegateIter(_) | LOp::DelegateStep(..) | LOp::Opt(OOp::IterHere(..) | OOp::IterHereKV(..)) => "iter".into(),
        LOp::Opt(
            OOp::Unbox(..)
            | OOp::Conv(..)
            | OOp::IntBin(..)
            | OOp::BitBin(..)
            | OOp::ToI32(..)
            | OOp::IntNeg(_)
            | OOp::IntCmp(..)
            | OOp::LoadSlot(..)
            | OOp::ArrLen(_)
            | OOp::TaLen(_)
            | OOp::StrLen(_)
            | OOp::StrictEqNum(..)
            | OOp::TypeofIs(..)
            | OOp::LocalSet(..)
            | OOp::LocalGet(_)
            | OOp::TyChk(..)
            | OOp::MethodChk(..)
            | OOp::MethodChkN(..),
        ) => return None,
        LOp::Opt(o) => {
            let d = format!("{o:?}");
            d.split(|c: char| !c.is_alphanumeric()).next().unwrap_or("opt").to_string()
        }
        o => {
            let d = format!("{o:?}");
            d.split(|c: char| !c.is_alphanumeric()).next().unwrap_or("op").to_string()
        }
    })
}

/// the arguments (and receiver) of a call whose target is not known (flag 2) or is the C runtime (flag 4)
fn args(op: &LOp) -> Option<(i32, Vec<LVal>)> {
    Some(match op {
        LOp::Call(_, t, a) => (2, std::iter::once(*t).chain(a.iter().copied()).collect()),
        LOp::CallMethodIC(_, o, _, a) | LOp::CallMethodElem(o, _, a) | LOp::Opt(OOp::CallM(_, o, _, a) | OOp::CallMF(_, o, _, a)) => (2, std::iter::once(*o).chain(a.iter().copied()).collect()),
        LOp::Construct(_, a, ..) => (2, a.clone()),
        LOp::Native(_, a) | LOp::Rt(_, a) | LOp::ConsoleLog(a) => (4, a.clone()),
        LOp::Opt(OOp::CallNative(_, o, a)) => (4, std::iter::once(*o).chain(a.iter().copied()).collect()),
        _ => return None,
    })
}

thread_local! { static LAST: std::cell::RefCell<(u64, String)> = Default::default(); }

/// the instruction's place; one without a source position takes the last place of its function emitted before it ("~")
fn place(f: &LFunc, prev: &[LInst], i: &LInst) -> String {
    let has = |x: &LInst| f.locs.iter().any(|l| l.off == x.src);
    let i = if has(i) { i } else { prev.iter().rev().find(|x| has(x)).unwrap_or(i) };
    let p = super::acccount::place(f, i);
    LAST.with(|l| {
        let mut l = l.borrow_mut();
        let id = f.id.0;
        if f.locs.iter().any(|x| x.off == i.src) {
            *l = (id, p.clone());
            p
        } else if l.0 == id && !l.1.is_empty() {
            format!("~{}", l.1)
        } else {
            p
        }
    })
}

fn cstr(s: &str) -> String {
    let t: String = s.chars().map(|c| if c.is_ascii_graphic() && c != '"' && c != '\\' && c != '?' { c } else { '_' }).collect();
    format!("\"{t}\"")
}

/// Before instruction `i`: its place, and the flags of the arguments it passes.
pub fn before(f: &LFunc, strs: &Strings, prev: &[LInst], i: &LInst, in_gen: bool, v: &dyn Fn(LVal) -> String) -> String {
    if !on() {
        return String::new();
    }
    let mut o = String::new();
    if let Some(l) = label(&i.op, strs) {
        o.push_str(&format!("  TSN2_ESC_AT({}, {}, {});\n", cstr(&l), cstr(&place(f, prev, i)), in_gen as u32));
    }
    if let Some((fl, xs)) = args(&i.op) {
        for x in xs {
            if f.tys.get(x as usize) == Some(&LTy::V) {
                o.push_str(&format!("  tsn2_esc_arg({}, {fl});\n", v(x)));
            }
        }
    }
    o
}

/// After instruction `i` (when it did not throw): its value checked; a module variable's new value.
pub fn after(f: &LFunc, i: &LInst, v: &dyn Fn(LVal) -> String) -> String {
    if !on() {
        return String::new();
    }
    let mut o = String::new();
    if let LOp::StoreMod(_, x) = &i.op {
        if f.tys.get(*x as usize) == Some(&LTy::V) {
            o.push_str(&format!("  tsn2_esc_global({});\n", v(*x)));
        }
    }
    if f.tys.get(i.dst as usize) == Some(&LTy::V) && !matches!(i.op, LOp::StoreMod(..) | LOp::StoreCell(..) | LOp::SetIC(..) | LOp::SetElemV(..) | LOp::ConsoleLog(_)) {
        let why = if matches!(i.op, LOp::CatchValue) { 3 } else { 0 };
        o.push_str(&format!("  tsn2_esc_seen({}, {why});\n", v(i.dst)));
    }
    o
}
