//! The regular expression a call site most likely works on (REPORT-v2pi §54): a literal of the function itself, or a module
//! variable the program stores once, a literal (`const RE = /…/` at a module's top level, used in its functions). A
//! prediction only: the site compares the object's matcher with the predicted one before it calls that directly
//! (rt/tsn2_cold.h tsn2p_rxd_*), anything else goes the general way — a wrong prediction costs the compare.
//!
//! The table is per build (one program per process), installed once the program's MIR is final (driver.rs); a unit's text
//! depends on the entries of the variables it loads (`unit_facts`, part of its cache key).
use super::mir::{self, Op, ValId};
use super::hir::DeclId;
use rustc_hash::FxHashMap;
use std::sync::{OnceLock, RwLock};

fn table() -> &'static RwLock<FxHashMap<DeclId, (String, String)>> {
    static T: OnceLock<RwLock<FxHashMap<DeclId, (String, String)>>> = OnceLock::new();
    T.get_or_init(Default::default)
}

fn def(m: &mir::Func, v: ValId) -> Option<&Op> {
    m.blocks.iter().flat_map(|b| b.insts.iter()).find(|i| i.dst == v).map(|i| &i.op)
}

/// The module variables with one store in the whole program, of a regular expression literal: (pattern, flags).
pub fn install(funcs: &[mir::Func]) {
    let mut stores: FxHashMap<DeclId, (u32, Option<(String, String)>)> = FxHashMap::default();
    for f in funcs {
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            if let Op::StoreModVar(d, v) = &i.op {
                let e = stores.entry(*d).or_insert((0, None));
                e.0 += 1;
                e.1 = match def(f, *v) {
                    Some(Op::RegExpLit(p, fl)) => Some((p.clone(), fl.clone())),
                    _ => None,
                };
            }
        }
    }
    let mut t = table().write().unwrap();
    t.clear();
    t.extend(stores.into_iter().filter_map(|(d, (n, r))| r.filter(|_| n == 1).map(|r| (d, r))));
}

/// Off in split programs (the matchers are in another translation unit: nothing there is a direct call) and by
/// TSN_V2_NO_RXD (measurements).
pub fn on() -> bool {
    static ON: OnceLock<bool> = OnceLock::new();
    *ON.get_or_init(|| std::env::var_os("TSN_V2_SPLIT").is_none_or(|d| d.is_empty()) && std::env::var_os("TSN_V2_NO_RXD").is_none())
}

/// (pattern, flags) of the regular expression value `v` of `m` is predicted to be.
pub fn of(m: &mir::Func, v: ValId) -> Option<(String, String)> {
    if !on() {
        return None;
    }
    match def(m, v)? {
        Op::RegExpLit(p, fl) => Some((p.clone(), fl.clone())),
        Op::LoadModVar(d) => table().read().unwrap().get(d).cloned(),
        _ => None,
    }
}

/// What `of` answers from the table for `m` (the cache key of its unit).
pub fn unit_facts(m: &mir::Func) -> String {
    if !on() {
        return "off".to_string();
    }
    let t = table().read().unwrap();
    if t.is_empty() {
        return String::new();
    }
    let mut v: Vec<(DeclId, &(String, String))> = m.blocks.iter().flat_map(|b| b.insts.iter()).filter_map(|i| if let Op::LoadModVar(d) = &i.op { t.get(d).map(|r| (*d, r)) } else { None }).collect();
    v.sort();
    v.dedup();
    format!("{v:?}")
}

/// in a `caps_plan` list: the result's `groups` / `index` (not a capture's index)
pub const GROUPS: u32 = 1000;
pub const INDEX: u32 = 1001;

/// The exec / match calls of `m` on a predicted pattern (neither global nor sticky) whose result is only tested for null
/// and read at constant indices below the pattern's capture count or for `groups` / `index`: call → those indices (sorted). Such a call makes no
/// result array where the prediction holds (lir_opt.rs rx_direct `c`): the captures read are made from the offsets.
/// `is_call(dst)`: the call is emitted as the native (exec: `tsn2_rep_exec`, match: `tsn2_strp_match`).
pub fn caps_plan(m: &mir::Func, is_call: &dyn Fn(ValId, &str) -> bool) -> FxHashMap<ValId, Vec<u32>> {
    use super::hir::{BinOp, UnOp};
    use super::mir::{Const, Exc, Term};
    let mut out: FxHashMap<ValId, Vec<u32>> = FxHashMap::default();
    if !on() {
        return out;
    }
    let mut ncap: FxHashMap<ValId, u32> = FxHashMap::default();
    for i in m.blocks.iter().flat_map(|b| b.insts.iter()) {
        let Op::CallMethod(o, k, args, _) = &i.op else { continue };
        let re = match (k.as_str(), args.as_slice()) {
            ("exec", [a]) if a != o && is_call(i.dst, "tsn2_rep_exec") => *o,
            ("match", [a]) if a != o && is_call(i.dst, "tsn2_strp_match") => *a,
            _ => continue,
        };
        let Some((p, fl)) = of(m, re) else { continue };
        if fl.contains('g') || fl.contains('y') {
            continue;
        }
        if let Some((_, n)) = super::regex_c::mark_ncap(&p, &fl).filter(|x| x.1 <= 16) {
            ncap.insert(i.dst, n);
        }
    }
    if ncap.is_empty() {
        return out;
    }
    let nullish = |v: ValId| matches!(def(m, v), Some(Op::Const(Const::Null | Const::Undef)));
    // every occurrence of a candidate as an operand, and the ones that are a null test or a constant index read
    let all: std::cell::RefCell<FxHashMap<ValId, u32>> = Default::default();
    let mut good: FxHashMap<ValId, u32> = FxHashMap::default();
    let count = |v: ValId| {
        if ncap.contains_key(&v) {
            *all.borrow_mut().entry(v).or_insert(0) += 1;
        }
        v
    };
    for b in &m.blocks {
        for i in &b.insts {
            let _ = super::inline::map_op(&i.op, &count);
            if let Exc::To(_, a) = &i.exc {
                a.iter().for_each(|&x| {
                    count(x);
                });
            }
            match &i.op {
                Op::Truthy(v) | Op::IsNullish(v) | Op::Unary(UnOp::Not, v) if ncap.contains_key(v) => *good.entry(*v).or_insert(0) += 1,
                Op::Bin(BinOp::StrictEq | BinOp::StrictNe | BinOp::LooseEq | BinOp::LooseNe, a, b) if a != b => {
                    for (x, y) in [(a, b), (b, a)] {
                        if ncap.contains_key(x) && nullish(*y) {
                            *good.entry(*x).or_insert(0) += 1;
                        }
                    }
                }
                Op::GetProp(v, k) if ncap.contains_key(v) && (k == "groups" || k == "index") => {
                    *good.entry(*v).or_insert(0) += 1;
                    let (e, c) = (out.entry(*v).or_default(), if k == "groups" { GROUPS } else { INDEX });
                    if !e.contains(&c) {
                        e.push(c);
                    }
                }
                Op::GetElem(v, k) if v != k && ncap.contains_key(v) => {
                    if let Some(Op::Const(Const::Num(d))) = def(m, *k)
                        && *d >= 0.0
                        && *d < ncap[v] as f64
                        && d.fract() == 0.0
                    {
                        *good.entry(*v).or_insert(0) += 1;
                        let e = out.entry(*v).or_default();
                        if !e.contains(&(*d as u32)) {
                            e.push(*d as u32);
                        }
                    }
                }
                _ => {}
            }
        }
        for (_, a) in mir::edges(b) {
            a.iter().for_each(|&x| {
                count(x);
            });
        }
        match &b.term {
            Term::Branch(c, ..) => {
                count(*c);
                if ncap.contains_key(c) {
                    *good.entry(*c).or_insert(0) += 1;
                }
            }
            Term::Return(v) | Term::Throw(v, ..) => {
                count(*v);
            }
            Term::Yield { val, .. } | Term::Await { val, .. } => {
                count(*val);
            }
            _ => {}
        }
    }
    let all = all.into_inner();
    for v in ncap.keys() {
        out.entry(*v).or_default();
    }
    out.retain(|v, _| all.get(v).copied().unwrap_or(0) == good.get(v).copied().unwrap_or(0));
    out.values_mut().for_each(|ks| ks.sort());
    out
}

fn texts() -> &'static RwLock<Vec<(String, String)>> {
    static T: OnceLock<RwLock<Vec<(String, String)>>> = OnceLock::new();
    T.get_or_init(Default::default)
}

/// The (pattern, flags) the module inits are predicted to build (re_eval.rs).
pub fn set_texts(v: Vec<(String, String)>) {
    *texts().write().unwrap() = v;
}

/// The predicted patterns that get a matcher: (pattern, mark) of each, shortest pattern first, while the matchers' C stays
/// within TSN_V2_RXP_PCT percent (default 10) of the program's own C (`user_c` bytes: the units' text):
/// the matchers of predicted patterns are at most 2 % of the user code. `have(mark)`: the program already has that one.
/// TSN_V2_DUMP=rxpred lists every predicted pattern with its matcher's size and whether it was taken.
pub fn extra_marks(user_c: usize, have: &dyn Fn(&str) -> bool) -> Vec<(String, String)> {
    if !on() {
        return Vec::new();
    }
    let pct: f64 = std::env::var("TSN_V2_RXP_PCT").ok().and_then(|v| v.parse().ok()).unwrap_or(10.0);
    let dump = std::env::var("TSN_V2_DUMP").is_ok_and(|v| v == "rxpred");
    let mut c: Vec<(usize, String, String, usize)> = Vec::new();
    for (p, fl) in texts().read().unwrap().iter() {
        let mark = format!("{}{fl}/{p}", super::regex_c::MARK);
        if have(&mark) {
            if dump {
                eprintln!("rxpred have /{p}/{fl}");
            }
            continue;
        }
        // (the cap counts the one-byte matchers: what the two-byte ones add must not take a one-byte matcher away)
        match super::regex_c::c_len(p, fl, false) {
            Some(n) => c.push((p.len(), p.clone(), mark, n)),
            None if dump => eprintln!("rxpred no matcher /{p}/{fl}"),
            None => {}
        }
    }
    c.sort();
    let budget = (user_c as f64 * pct / 100.0) as usize;
    let (mut total, mut out) = (0usize, Vec::new());
    let mut full = false;
    for (_, p, mark, n) in c {
        let take = !full && total + n <= budget;
        full |= !take;
        if dump {
            eprintln!("rxpred {} {n} bytes of C ({} of {budget}) {}", if take { "take" } else { "skip" }, total + if take { n } else { 0 }, &mark[super::regex_c::MARK.len()..]);
        }
        if !take {
            if dump {
                continue; // (the rest of the list; none of it is taken)
            }
            break;
        }
        total += n;
        // (a predicted init pattern is one the program keeps and matches with: its two-byte matcher too — regex_c.rs Wide)
        if let Some(w) = super::regex_c::wide_mark(&mark) {
            out.push((p.clone(), w));
        }
        out.push((p, mark));
    }
    out
}
