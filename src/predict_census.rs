//! Guard census (`TSN_V2_STATS=guards`, w-v2opt round 5): for every dynamic operation of the program (property and element
//! access, calls, constructs, arithmetic), what LIR emits for it — proven (no check), guarded (a check with a generic path
//! behind it), or generic (inline cache / runtime call) — and what the solver knows about its receiver / callee there.
//! The point: a guarded or generic operation whose solver fact is a single allocation site is where a proof rule could
//! remove the guard; the share of those bounds what "proof instead of prediction" can gain. Diagnostics only (stderr).
use super::*;

/// what the solver knows about a receiver / callee value
fn fact(a: &AV) -> usize {
    if a.top {
        return 4; // top
    }
    if a.objs.is_empty() {
        return if a.prim == 0 { 0 } else { 5 }; // unreached / primitives only
    }
    match (a.objs.len(), a.prim) {
        (1, 0) => 1,                                  // one site
        (1, p) if p & !(P_UNDEF | P_NULL) == 0 => 2, // one site or undefined / null
        _ => 3,                                       // several sites (≤ k) / sites and primitives
    }
}
const FACTS: [&str; 6] = ["unreached", "1 site", "1 site|undef", "2..k", "top", "prim"];
/// how LIR handles the operation
const HOW: [&str; 3] = ["proven", "guarded", "generic"];

#[derive(Default)]
struct Row {
    n: [[u64; 6]; 3],
}

pub(super) fn census(g: &G, funcs: &FxHashMap<DeclId, FuncPred>) -> String {
    let cats = ["prop get/set", "elem get/set", "call f()", "call o.m()", "o.m() method=1", "new C()", "arith"];
    // [program, lib]
    let mut scopes: [Vec<Row>; 2] = [(0..cats.len()).map(|_| Row::default()).collect(), (0..cats.len()).map(|_| Row::default()).collect()];
    for (fi, f) in g.funcs.iter().enumerate() {
        let Some(p) = funcs.get(&f.id) else { continue };
        // a built-in (lib bootstrap) function: its source offsets are cleared (mir_exc.rs `used`)
        let lib = f.locs.iter().any(|l| l.url.starts_with("tsn:/lib/")) || (f.locs.is_empty() && f.blocks.iter().flat_map(|b| b.insts.iter()).all(|i| i.src == u32::MAX));
        let rows = &mut scopes[lib as usize];
        let avs = &g.vals[fi];
        let rep = |v: ValId| p.reps.get(v as usize).copied().unwrap_or(Rep::V);
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            let ip = p.insts.get(&i.dst);
            let av = |x: ValId| avs.get(x as usize).cloned().unwrap_or_default();
            let (cat, how, fa) = match &i.op {
                Op::GetProp(o, _) | Op::SetProp(o, _, _) => {
                    let h = match ip {
                        Some(IPred::Slot(..) | IPred::Arr | IPred::StrLen | IPred::SrField(_) | IPred::InstSlot(_, _, true)) => 0,
                        Some(IPred::Guard(_) | IPred::InstSlot(..)) => 1,
                        _ => 2,
                    };
                    (0, h, fact(&av(*o)))
                }
                Op::Class(mir::ClassOp::DefineField, xs) => {
                    let h = match ip {
                        Some(IPred::InstSlot(_, _, true)) => 0,
                        Some(IPred::InstSlot(..)) => 1,
                        _ => 2,
                    };
                    (0, h, fact(&av(xs[0])))
                }
                Op::GetElem(o, _) | Op::SetElem(o, _, _) => {
                    let h = match ip {
                        Some(IPred::Arr | IPred::ArrF64) => 0,
                        Some(IPred::ArrMaybe) => 1,
                        _ => 2,
                    };
                    (1, h, fact(&av(*o)))
                }
                Op::Call(fv, _, _) => (2, if matches!(ip, Some(IPred::Direct(_) | IPred::GNative(_))) { 0 } else { 2 }, fact(&av(*fv))),
                Op::CallMethod(o, k, _, _) => {
                    let h = match ip {
                        Some(IPred::Direct(_) | IPred::ArrIter(_) | IPred::ArrPush | IPred::ArrF64 | IPred::MathFn(_) | IPred::MathFnV(_) | IPred::StrNative(_) | IPred::GNative(_)) => 0,
                        Some(IPred::Proto(..) | IPred::ProtoG(..) | IPred::StrMaybe(_) | IPred::DateMaybe(_) | IPred::DvGet(_)) => 1,
                        _ => 2,
                    };
                    // the method value, when the receivers are class instances: one function?
                    if h != 0
                        && let Some(m) = class::method_value(g, &av(*o), k)
                        && fact(&m) == 1
                    {
                        let r = &mut rows[4];
                        r.n[h][1] += 1;
                    }
                    (3, h, fact(&av(*o)))
                }
                Op::Construct(fv, _, _, _) => (5, if matches!(ip, Some(IPred::NewInst(..) | IPred::NewInstG(..))) { 1 } else { 2 }, fact(&av(*fv))),
                Op::Bin(_, a, b) => {
                    let h = if rep(i.dst) != Rep::V && rep(*a) != Rep::V && rep(*b) != Rep::V || matches!(ip, Some(IPred::NumPrim)) { 0 } else { 2 };
                    let (x, y) = (av(*a), av(*b));
                    let fa = if x.is_empty() || y.is_empty() {
                        0
                    } else if x.primitive() && y.primitive() {
                        5
                    } else if x.top || y.top {
                        4
                    } else {
                        3
                    };
                    (6, h, fa)
                }
                _ => continue,
            };
            rows[cat].n[how][fa] += 1;
        }
    }
    let mut s = String::from("v2 guard census (rows: operation / how LIR emits it; columns: solver fact of the receiver or callee)\n");
    for (sc, rows) in scopes.iter().enumerate() {
    s += if sc == 0 { "-- program\n" } else { "-- lib\n" };
    s += &format!("{:<16} {:<8}", "op", "how");
    for f in FACTS {
        s += &format!(" {f:>12}");
    }
    s += &format!(" {:>9}\n", "total");
    let mut tot = [[0u64; 6]; 3];
    for (c, r) in rows.iter().enumerate() {
        for h in 0..3 {
            let t: u64 = r.n[h].iter().sum();
            if t == 0 {
                continue;
            }
            s += &format!("{:<16} {:<8}", cats[c], HOW[h]);
            for x in r.n[h] {
                s += &format!(" {x:>12}");
            }
            s += &format!(" {t:>9}\n");
            if c != 4 {
                for k in 0..6 {
                    tot[h][k] += r.n[h][k];
                }
            }
        }
    }
    for h in 0..3 {
        let t: u64 = tot[h].iter().sum();
        let one = tot[h][1] + tot[h][2];
        s += &format!("{:<16} {:<8}", "all", HOW[h]);
        for x in tot[h] {
            s += &format!(" {x:>12}");
        }
        s += &format!(" {t:>9}  (1 site: {:.1}%)\n", if t > 0 { 100.0 * one as f64 / t as f64 } else { 0.0 });
    }
    }
    // the unreachable code (TSN_V2_OPT=proofs, predict_reach.rs): functions without a body, blocks cut by a trap, blocks
    // removed, and the MIR instructions they held (program + lib)
    let (mut nf, mut nfi, mut nt, mut nd, mut ni) = (0u64, 0u64, 0u64, 0u64, 0u64);
    for f in g.funcs.iter() {
        let Some(p) = funcs.get(&f.id) else { continue };
        if p.dead_fn {
            nf += 1;
            nfi += f.blocks.iter().map(|b| b.insts.len() as u64 + 1).sum::<u64>();
            continue;
        }
        nt += p.traps.len() as u64;
        nd += p.dead_blocks.len() as u64;
        ni += p.dead_blocks.iter().map(|&b| f.blocks[b as usize].insts.len() as u64 + 1).sum::<u64>();
        ni += p.traps.iter().map(|(&b, &c)| (f.blocks[b as usize].insts.len() as u64 + 1).saturating_sub(c as u64)).sum::<u64>();
    }
    s += &super::roots::top_roots(g, funcs, &|f: &mir::Func| f.locs.iter().any(|l| l.url.starts_with("tsn:/lib/")) || (f.locs.is_empty() && f.blocks.iter().flat_map(|b| b.insts.iter()).all(|i| i.src == u32::MAX)), 20);
    s += &super::roots::why_escaped(g, funcs, &|f: &mir::Func| f.locs.iter().any(|l| l.url.starts_with("tsn:/lib/")) || (f.locs.is_empty() && f.blocks.iter().flat_map(|b| b.insts.iter()).all(|i| i.src == u32::MAX)), 20);
    // the "intact built-ins" facts (NK::Inh): every key possibly defined on built-in prototypes / which keys were written
    let inh_all = g.nid.get(&NK::Inh(INH_ALL)).is_some_and(|&n| !g.nodes[n as usize].is_empty());
    let inh_leak = g.nid.get(&NK::Inh(INH_LEAK)).is_some_and(|&n| !g.nodes[n as usize].is_empty());
    let mut ks: Vec<&str> = g.nid.iter().filter_map(|(k, &n)| match k { NK::Inh(ki) if (*ki as usize) < g.keys.len() && !g.nodes[n as usize].is_empty() => Some(g.keys[*ki as usize].as_str()), _ => None }).collect();
    ks.sort();
    s += &format!("\nbuilt-in prototypes: any key {inh_all}, definer leaked {inh_leak}; keys written ({}): {}\n", ks.len(), ks.iter().take(30).copied().collect::<Vec<_>>().join(" "));
    s += &format!("\nunreachable: {nf} functions without a body ({nfi} insts), {nt} traps, {nd} blocks removed, {ni} insts cut in live functions\n");
    s
}
