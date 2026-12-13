//! Sync `yield*` MIR inlining (w-v2gc2): replaces `yield* callee(...)` inside a sync generator with a direct copy of
//! `callee`'s MIR when `callee` is a small sync generator and `%GeneratorPrototype%`'s iteration protocol (`next`,
//! `throw`, `return`, `Symbol.iterator`) is intact.
//!
//! Eliminates the inner generator object + frame allocation (`tsn2_gen_new`) and every `DelegateIter` / `DelegateStep`
//! / `tsn2_deleg_result` round-trip while preserving full ECMA-262 §15.5.5 semantics:
//!   - Normal completion (`return v`) of `callee` jumps to `yield*`'s continuation `exit(v)`.
//!   - Abrupt `.return(v)` sent to the outer generator while suspended inside `callee` runs `callee`'s `try/finally`
//!     first; if `callee` completes while the last resumption from the outer caller was `.return` (`ResumeKind == 2`),
//!     it jumps to the outer generator's `do_return(val)` (`br(val)`), running outer `finally` blocks and returning from
//!     the outer generator. If `callee`'s `finally` yields and the caller resumes with `.next()`, the last resumption is
//!     no longer `.return`, so `callee`'s completion continues the outer generator at `exit(val)`.
//!   - `.throw(e)` sent to the outer generator is thrown at the inner `yield`; if caught by `callee`, `callee` continues
//!     yielding/returning normally; if uncaught in `callee`, it flows to `yield*`'s exception edge (`DelegateStep`'s `exc`).
//!   - Guarded at entry by `tsn2_gen_proto_plain()` (and `tsn2p_isfnc(m, e_<callee>)` for `CallMethod` targets guessed by
//!     unique generator method name / owning class), falling back to the original `Call` + `DelegateIter` + `DelegateStep`
//!     loop on mismatch.
//!   - Bottom-up over the sync-generator `yield*` call-graph SCCs; never inlines within the same SCC (no recursion /
//!     mutual recursion unrolling); bounded by `MAX_YS_CALLEE` and `MAX_YS_CALLER`.
//!
//! `TSN_V2_YIELDSTAR=0` turns this pass off. `TSN_V2_YS_MAX=<n>` overrides `MAX_YS_CALLEE`.
use super::hir::{BinOp, DeclId, FnKind, GenKind, MethodKind};
use super::inline::{self, Prov, inst, map_op, new_val, post_inline_cleanup, size, skipped};
use super::mir::{self, Block, BlockId, ClassOp, Const, Exc, Func, Inst, MTy, Op, Term, ValId};
use super::predict::{self, IPred, Predictions};
use rustc_hash::{FxHashMap, FxHashSet};

/// Native guard prefix emitted by `mir_yieldstar` (emit_c.rs / predict_lib.rs / predict_contract.rs):
///   - `__tsn2_gen_is_plain()` (0 args): `tsn2_bool(tsn2_gen_proto_plain())`
///   - `__tsn2_gen_is_<id hex>(m)` (1 arg): `tsn2_bool(tsn2p_isfnc(m, e_<id>) && tsn2_gen_proto_plain())`
pub const GENIS: &str = "__tsn2_gen_is_";

/// Default maximum callee MIR size (instructions + blocks) for multi-site sync `yield*` inlining.
const MAX_YS_CALLEE: usize = 100;
/// Maximum callee MIR size when the callee has only a single `yield*` call site in the program (no code multiplication).
const MAX_YS_SINGLE: usize = 260;
/// Maximum caller MIR size after inlining.
const MAX_YS_CALLER: usize = 2000;
/// Rounds of inlining per caller (handles newly exposed `yield*` from inlined callees).
const ROUNDS: usize = 4;

pub fn on() -> bool {
    std::env::var("TSN_V2_YIELDSTAR").map_or(true, |v| v != "0")
}

fn max_callee() -> usize {
    static X: std::sync::OnceLock<usize> = std::sync::OnceLock::new();
    *X.get_or_init(|| std::env::var("TSN_V2_YS_MAX").ok().and_then(|v| v.parse().ok()).unwrap_or(MAX_YS_CALLEE))
}

fn max_single() -> usize {
    static X: std::sync::OnceLock<usize> = std::sync::OnceLock::new();
    *X.get_or_init(|| std::env::var("TSN_V2_YS_SINGLE").ok().and_then(|v| v.parse().ok()).unwrap_or(MAX_YS_SINGLE))
}

fn max_caller() -> usize {
    static X: std::sync::OnceLock<usize> = std::sync::OnceLock::new();
    *X.get_or_init(|| std::env::var("TSN_V2_YS_CALLER").ok().and_then(|v| v.parse().ok()).unwrap_or(MAX_YS_CALLER))
}

/// Recognized `mir_exc::yield_star` CFG around a `DelegateIter(v_gen)` site in a sync generator.
struct YsMatch {
    /// Block containing the call defining `v_gen`.
    b_call: BlockId,
    /// Instruction index of the call inside `b_call`.
    call_pos: usize,
    /// Block containing `Op::DelegateIter(v_gen)`.
    #[allow(dead_code)]
    b_di: BlockId,
    /// Exception edge of `Op::DelegateStep` (where uncaught throws from `callee` must go).
    ds_exc: Exc,
    /// Block `bd_end` holding `Term::Branch(isret, br, [], bv, [])`.
    bd_end: BlockId,
    /// `head` block of the `yield_star` loop and its `resume` / `di_end` predecessors (for stripping pass-through phis).
    head: BlockId,
    di_end: BlockId,
    resume: BlockId,
    /// Indices of pass-through `(param_idx, head_param, outer_val)` on `head` beyond `(k, rv)`.
    pass_through: Vec<(usize, ValId, ValId)>,
    /// The `val = GetProp(r, "value")` value passed to `br` and `bv`.
    val: ValId,
    /// Outer `do_return` block (`br`).
    br: BlockId,
    /// `yield*` continuation block (`exit`, 1 block param = expression result).
    exit: BlockId,
}

struct YsSite {
    call_dst: ValId,
    callee: u32,
    cells: Option<Vec<ValId>>,
    guarded_method: bool,
}

/// Map method names to the unique sync generator defined under that name (if unique across all sync generators),
/// plus per-class sync generator method maps for `this.<method>()` inside a class's own methods.
struct GenMethods {
    unique_by_name: FxHashMap<String, u32>,
    /// class key (class-defining `(fi, class_dst)`) -> (method_name -> func_idx)
    by_class: FxHashMap<(u32, ValId), FxHashMap<String, u32>>,
    /// func_idx -> owning class key (for methods defined via `ClassOp::DefineMethod`)
    owner_class: FxHashMap<u32, (u32, ValId)>,
}

fn collect_gen_methods(funcs: &[Func], fidx: &FxHashMap<DeclId, u32>) -> GenMethods {
    let mut name_map: FxHashMap<String, Option<u32>> = FxHashMap::default();
    let mut by_class: FxHashMap<(u32, ValId), FxHashMap<String, u32>> = FxHashMap::default();
    let mut owner_class: FxHashMap<u32, (u32, ValId)> = FxHashMap::default();

    let is_sync_gen = |x: u32| {
        let f = &funcs[x as usize];
        f.gk == GenKind::Generator
            && !f.is_init
            && f.ncaptures == 0
            && matches!(f.kind, FnKind::Normal | FnKind::Method)
            && !f.locs.iter().any(|l| l.url.starts_with("tsn:/lib/"))
    };

    for (fi, f) in funcs.iter().enumerate() {
        let mut def: FxHashMap<ValId, &Op> = FxHashMap::default();
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            if matches!(i.op, Op::MakeClosure(..) | Op::FuncObj(_) | Op::Const(Const::Str(_)) | Op::GetProp(_, _)) {
                def.insert(i.dst, &i.op);
            }
        }
        let fun = |v: ValId| match def.get(&v) {
            Some(Op::MakeClosure(d, _) | Op::FuncObj(d)) => fidx.get(d).copied(),
            _ => None,
        };
        let mut add_name = |k: &str, x: u32| {
            if !is_sync_gen(x) {
                return;
            }
            name_map.entry(k.to_string()).and_modify(|o| if *o != Some(x) { *o = None }).or_insert(Some(x));
        };
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            match &i.op {
                Op::Class(ClassOp::DefineMethod { kind: MethodKind::Method, .. }, xs) if xs.len() >= 3 => {
                    if let (Some(Op::Const(Const::Str(k))), Some(x)) = (def.get(&xs[1]), fun(xs[2])) {
                        let holder = match def.get(&xs[0]) {
                            Some(Op::GetProp(c, p)) if p == "prototype" => *c,
                            _ => xs[0],
                        };
                        let ckey = (fi as u32, holder);
                        owner_class.insert(x, ckey);
                        if is_sync_gen(x) {
                            add_name(k, x);
                            by_class.entry(ckey).or_default().insert(k.clone(), x);
                        }
                    }
                }
                Op::NewObj(ks, xs) => {
                    for (k, &x) in ks.iter().zip(xs) {
                        if let Some(x) = fun(x) {
                            add_name(k, x);
                        }
                    }
                }
                Op::SetProp(_, k, x) => {
                    if let Some(x) = fun(*x) {
                        add_name(k, x);
                    }
                }
                _ => {}
            }
        }
    }

    let unique_by_name = name_map.into_iter().filter_map(|(k, v)| v.map(|x| (k, x))).collect();
    GenMethods { unique_by_name, by_class, owner_class }
}

/// Predecessor counts and single-predecessor lookup for every block of `f`.
fn preds_of(f: &Func) -> Vec<Vec<BlockId>> {
    let mut ps: Vec<Vec<BlockId>> = vec![Vec::new(); f.blocks.len()];
    for (bi, b) in f.blocks.iter().enumerate() {
        for (t, _) in mir::edges(b) {
            ps[t as usize].push(bi as BlockId);
        }
    }
    ps
}

/// Count all uses of a value `v` across all instructions, terminators, and edge arguments of `f`.
fn count_uses(f: &Func, v: ValId) -> usize {
    let mut n = 0;
    for b in &f.blocks {
        for i in &b.insts {
            n += predict::operands(&i.op).into_iter().filter(|&x| x == v).count();
            if let Exc::To(_, a) = &i.exc {
                n += a.iter().filter(|&&x| x == v).count();
            }
        }
        match &b.term {
            Term::Jump(_, a) => n += a.iter().filter(|&&x| x == v).count(),
            Term::Branch(c, _, ta, _, ea) => {
                if *c == v {
                    n += 1;
                }
                n += ta.iter().filter(|&&x| x == v).count();
                n += ea.iter().filter(|&&x| x == v).count();
            }
            Term::Return(x) | Term::Yield { val: x, .. } | Term::Await { val: x, .. } => {
                if *x == v {
                    n += 1;
                }
            }
            Term::Throw(x, e, _) => {
                if *x == v {
                    n += 1;
                }
                if let Exc::To(_, a) = e {
                    n += a.iter().filter(|&&x| x == v).count();
                }
            }
            Term::Unreachable => {}
        }
    }
    n
}

/// Check that `v` is ONLY used in `allowed` blocks.
fn used_only_in(f: &Func, v: ValId, allowed: &[BlockId]) -> bool {
    for (bi, b) in f.blocks.iter().enumerate() {
        if allowed.contains(&(bi as BlockId)) {
            continue;
        }
        for i in &b.insts {
            if predict::operands(&i.op).contains(&v) {
                return false;
            }
            if let Exc::To(_, a) = &i.exc
                && a.contains(&v)
            {
                return false;
            }
        }
        let used_in_term = match &b.term {
            Term::Jump(_, a) => a.contains(&v),
            Term::Branch(c, _, ta, _, ea) => *c == v || ta.contains(&v) || ea.contains(&v),
            Term::Return(x) | Term::Yield { val: x, .. } | Term::Await { val: x, .. } => *x == v,
            Term::Throw(x, e, _) => *x == v || matches!(e, Exc::To(_, a) if a.contains(&v)),
            Term::Unreachable => false,
        };
        if used_in_term {
            return false;
        }
    }
    true
}

/// Collect a linear single-predecessor `Jump(next, [])` chain of instructions starting at `start`, returning
/// `(end_block, blocks_visited, all_insts_in_order)`. Stops at the first block whose terminator is not a 0-arg `Jump`
/// to a single-predecessor block with 0 params.
fn walk_linear<'a>(f: &'a Func, ps: &[Vec<BlockId>], start: BlockId) -> (BlockId, Vec<BlockId>, Vec<&'a Inst>) {
    let mut cur = start;
    let mut blks = vec![cur];
    let mut insts = Vec::new();
    loop {
        let b = &f.blocks[cur as usize];
        insts.extend(b.insts.iter());
        match &b.term {
            Term::Jump(next, args) if args.is_empty() && f.blocks[*next as usize].params.is_empty() && ps[*next as usize].len() == 1 && !blks.contains(next) => {
                cur = *next;
                blks.push(cur);
            }
            _ => return (cur, blks, insts),
        }
    }
}

/// Match a `mir_exc::yield_star` subgraph around `it = Op::DelegateIter(v_gen)` at `(b_di, di_pos)`.
fn match_yield_star(f: &Func, ps: &[Vec<BlockId>], b_di: BlockId, di_pos: usize) -> Option<YsMatch> {
    let di_inst = &f.blocks[b_di as usize].insts[di_pos];
    let Op::DelegateIter(v_gen) = di_inst.op else { return None };
    let it = di_inst.dst;

    // 1. Find the call defining `v_gen`, either earlier in `b_di` or as the final inst of `b_di`'s sole predecessor.
    let (b_call, call_pos) = if let Some(p) = f.blocks[b_di as usize].insts[..di_pos].iter().position(|i| i.dst == v_gen) {
        if !f.blocks[b_di as usize].insts[p + 1..di_pos].iter().all(|i| matches!(i.op, Op::Const(_)) && matches!(i.exc, Exc::None)) {
            return None;
        }
        (b_di, p)
    } else if di_pos == 0 && f.blocks[b_di as usize].params.is_empty() && ps[b_di as usize].len() == 1 {
        let prev = ps[b_di as usize][0];
        if !matches!(&f.blocks[prev as usize].term, Term::Jump(t, a) if *t == b_di && a.is_empty()) {
            return None;
        }
        let last = f.blocks[prev as usize].insts.len().checked_sub(1)?;
        if f.blocks[prev as usize].insts[last].dst != v_gen {
            return None;
        }
        (prev, last)
    } else {
        return None;
    };

    let call_inst = &f.blocks[b_call as usize].insts[call_pos];
    if !matches!(call_inst.op, Op::CallDirect(..) | Op::Call(..) | Op::CallMethod(..)) {
        return None;
    }
    if count_uses(f, v_gen) != 1 {
        return None;
    }

    // 2. After `DelegateIter(v_gen)` in `b_di`: only `Const` insts, jumping to `head(k, rv)` with `[0.0, Undef]`.
    //    (If `DelegateIter` has an `Exc::To`, `mir.rs` split the block right after `DelegateIter`.)
    let (di_end, di_blks, mut di_tail) = walk_linear(f, ps, b_di);
    // Keep only instructions after `di_pos` in `b_di` plus subsequent linear blocks.
    di_tail.drain(..=di_pos);
    if !di_tail.iter().all(|i| matches!(i.op, Op::Const(_)) && matches!(i.exc, Exc::None)) {
        return None;
    }
    let Term::Jump(head, j_args) = &f.blocks[di_end as usize].term else { return None };
    let head = *head;
    if j_args.len() < 2 || j_args.len() != f.blocks[head as usize].params.len() {
        return None;
    }
    let is_const = |v: ValId, want: &Const| {
        f.blocks
            .iter()
            .flat_map(|b| b.insts.iter())
            .any(|i| i.dst == v && matches!(&i.op, Op::Const(c) if c == want))
    };
    let k_idx = j_args.iter().position(|&v| is_const(v, &Const::Num(0.0)))?;
    let rv_idx = j_args.iter().enumerate().position(|(idx, &v)| idx != k_idx && is_const(v, &Const::Undef))?;
    let k_param = f.blocks[head as usize].params[k_idx];
    let rv_param = f.blocks[head as usize].params[rv_idx];

    // 3. `head`: `r = DelegateStep(it, k, rv)`, `done = GetProp(r, "done")`, `dt = Truthy(done)`, `Branch(dt, bd, [], bn, [])`.
    let (head_end, head_blks, head_insts) = walk_linear(f, ps, head);
    if head_insts.len() != 3 {
        return None;
    }
    let ds_inst = head_insts[0];
    if !matches!(ds_inst.op, Op::DelegateStep(a, b, c) if a == it && b == k_param && c == rv_param) {
        return None;
    }
    let r = ds_inst.dst;
    let done = head_insts[1].dst;
    if !matches!(&head_insts[1].op, Op::GetProp(o, k) if *o == r && k == "done") {
        return None;
    }
    let dt = head_insts[2].dst;
    if !matches!(head_insts[2].op, Op::Truthy(x) if x == done) {
        return None;
    }
    let Term::Branch(c, bd, ta, bn, ea) = &f.blocks[head_end as usize].term else { return None };
    if *c != dt || !ta.is_empty() || !ea.is_empty() {
        return None;
    }
    let (bd, bn) = (*bd, *bn);

    // 4. `bd`: `val = GetProp(r, "value")`, `two = Const(2.0)`, `isret = StrictEq(k, two)`, `Branch(isret, br, [], bv, [])`.
    let (bd_end, bd_blks, bd_insts) = walk_linear(f, ps, bd);
    if bd_insts.len() != 3 {
        return None;
    }
    let val = bd_insts[0].dst;
    if !matches!(&bd_insts[0].op, Op::GetProp(o, k) if *o == r && k == "value") {
        return None;
    }
    let two = bd_insts[1].dst;
    if !matches!(bd_insts[1].op, Op::Const(Const::Num(x)) if x == 2.0) {
        return None;
    }
    let isret = bd_insts[2].dst;
    if !matches!(bd_insts[2].op, Op::Bin(BinOp::StrictEq, a, b) if (a == k_param && b == two) || (a == two && b == k_param)) {
        return None;
    }
    let Term::Branch(c2, br, ta2, bv, ea2) = &f.blocks[bd_end as usize].term else { return None };
    if *c2 != isret || !ta2.is_empty() || !ea2.is_empty() {
        return None;
    }
    let (br, bv) = (*br, *bv);

    // 5. `bv`: empty block jumping to `exit(val)`.
    if !f.blocks[bv as usize].params.is_empty() || !f.blocks[bv as usize].insts.is_empty() {
        return None;
    }
    let Term::Jump(exit, ex_args) = &f.blocks[bv as usize].term else { return None };
    let exit = *exit;
    if ex_args.as_slice() != [val] || f.blocks[exit as usize].params.len() != 1 {
        return None;
    }

    // 6. `br`: single predecessor (`bd_end`), no existing params, and `val` is used ONLY in `bv` and `br`.
    if !f.blocks[br as usize].params.is_empty() || ps[br as usize].as_slice() != [bd_end] {
        return None;
    }
    if !used_only_in(f, val, &[bv, br]) {
        return None;
    }

    // 7. `bn`: `yv = GetProp(r, "value")`, `Yield { val: yv, resume }`, `resume`: `nk = ResumeKind`, `nv = ResumeVal`, `Jump(head, [nk, nv])`.
    let (bn_end, bn_blks, bn_insts) = walk_linear(f, ps, bn);
    if bn_insts.len() != 1 {
        return None;
    }
    let yv = bn_insts[0].dst;
    if !matches!(&bn_insts[0].op, Op::GetProp(o, k) if *o == r && k == "value") {
        return None;
    }
    let Term::Yield { val: yv2, resume } = f.blocks[bn_end as usize].term else { return None };
    if yv2 != yv || !f.blocks[resume as usize].params.is_empty() || ps[resume as usize].as_slice() != [bn_end] {
        return None;
    }
    let rb = &f.blocks[resume as usize];
    if rb.insts.len() != 2 || !matches!(rb.insts[0].op, Op::ResumeKind) || !matches!(rb.insts[1].op, Op::ResumeVal) {
        return None;
    }
    let (nk, nv) = (rb.insts[0].dst, rb.insts[1].dst);
    let Term::Jump(h2, ra) = &rb.term else { return None };
    if *h2 != head || ra.len() != j_args.len() || ra[k_idx] != nk || ra[rv_idx] != nv {
        return None;
    }
    // `head` must have only `di_end` and `resume` as predecessors; any extra params beyond `(k, rv)` must be
    // loop-invariant pass-throughs (`j_args[j]` on entry, `head.params[j]` on backedge).
    if ps[head as usize].len() != 2 || !ps[head as usize].contains(&di_end) || !ps[head as usize].contains(&resume) {
        return None;
    }
    let mut pass_through = Vec::new();
    let mut pt_map: FxHashMap<ValId, ValId> = FxHashMap::default();
    for (idx, &hp) in f.blocks[head as usize].params.iter().enumerate() {
        if idx == k_idx || idx == rv_idx {
            continue;
        }
        if ra[idx] != hp {
            return None;
        }
        pass_through.push((idx, hp, j_args[idx]));
        pt_map.insert(hp, j_args[idx]);
    }

    // 8. `ds_exc` (with pass-through `head` params mapped back to their entry values) must match `call_inst.exc`,
    //    and `it` / `r` must not escape this subgraph.
    let map_pt = |v: ValId| pt_map.get(&v).copied().unwrap_or(v);
    let exc_same = match (&call_inst.exc, &ds_inst.exc) {
        (Exc::None, Exc::None) | (Exc::Ret, Exc::Ret) => true,
        (Exc::To(h1, a1), Exc::To(h2, a2)) => h1 == h2 && a1.len() == a2.len() && a1.iter().zip(a2).all(|(&x, &y)| x == map_pt(y)),
        _ => false,
    };
    if !exc_same {
        return None;
    }
    let mut sub: Vec<BlockId> = Vec::new();
    sub.extend(&di_blks);
    sub.extend(&head_blks);
    sub.extend(&bd_blks);
    sub.push(bv);
    sub.extend(&bn_blks);
    sub.push(resume);
    if !used_only_in(f, it, &sub) || !used_only_in(f, r, &sub) {
        return None;
    }

    Some(YsMatch { b_call, call_pos, b_di, ds_exc: call_inst.exc.clone(), bd_end, head, di_end, resume, pass_through, val, br, exit })
}

/// Find candidate sync `yield*` inline sites in sync generator `f`.
fn find_sites(f: &Func, fi: u32, p: Option<&predict::FuncPred>, fidx: &FxHashMap<DeclId, u32>, funcs: &[Func], gm: &GenMethods) -> Vec<YsSite> {
    if f.gk != GenKind::Generator {
        return Vec::new();
    }
    let ps = preds_of(f);
    let mut def: FxHashMap<ValId, &Op> = FxHashMap::default();
    for b in &f.blocks {
        for i in &b.insts {
            def.insert(i.dst, &i.op);
        }
    }
    let mut out = Vec::new();
    for (bi, b) in f.blocks.iter().enumerate() {
        for (di_pos, i) in b.insts.iter().enumerate() {
            if !matches!(i.op, Op::DelegateIter(_)) {
                continue;
            }
            let Some(m) = match_yield_star(f, &ps, bi as BlockId, di_pos) else { continue };
            let call = &f.blocks[m.b_call as usize].insts[m.call_pos];
            let direct = |d: &DeclId| fidx.get(d).copied();
            let mut guarded_method = false;
            let (t, fv) = match (&call.op, p.and_then(|p| p.insts.get(&call.dst))) {
                (Op::CallDirect(d, _), _) => (direct(d), None),
                (Op::Call(fv, _, _), Some(IPred::Direct(d))) => (direct(d), Some(*fv)),
                (Op::Call(fv, _, _), _) => match def.get(fv) {
                    Some(Op::MakeClosure(d, _) | Op::FuncObj(d)) => (direct(d), Some(*fv)),
                    _ => continue,
                },
                (Op::CallMethod(..), Some(IPred::Direct(d))) => (direct(d), None),
                (Op::CallMethod(o, k, _, _), _) => {
                    // Try owning class's own sync generator method when receiver is `this`, else unique sync generator by name.
                    let cand = if matches!(def.get(o), Some(Op::This))
                        && let Some(ckey) = gm.owner_class.get(&fi)
                        && let Some(&x) = gm.by_class.get(ckey).and_then(|cm| cm.get(k))
                    {
                        Some(x)
                    } else {
                        gm.unique_by_name.get(k).copied()
                    };
                    guarded_method = true;
                    (cand, None)
                }
                _ => continue,
            };
            let Some(t) = t else { continue };
            let callee = &funcs[t as usize];
            if callee.gk != GenKind::Generator || callee.is_init || !matches!(callee.kind, FnKind::Normal | FnKind::Method) {
                continue;
            }
            if predict::contract::no_inline(p, call.dst) {
                continue;
            }
            let cells = if callee.ncaptures == 0 {
                None
            } else {
                match fv.and_then(|v| def.get(&v)) {
                    Some(Op::MakeClosure(d, cs)) if *d == callee.id && cs.len() == callee.ncaptures as usize => Some(cs.clone()),
                    _ => continue,
                }
            };
            out.push(YsSite { call_dst: call.dst, callee: t, cells, guarded_method });
        }
    }
    out
}

/// Validate `callee` is safe to inline into a sync generator and compute its `ResumeKind` flow:
/// returns `Some((resume_blocks, need_ab_flag, in_state))` or `None` if `callee` has an unsupported shape.
fn analyze_callee(callee: &Func) -> Option<(FxHashSet<BlockId>, bool, Vec<u8>)> {
    if callee.blocks.is_empty() || callee.gk != GenKind::Generator || callee.is_init || !matches!(callee.kind, FnKind::Normal | FnKind::Method) {
        return None;
    }
    let ps = preds_of(callee);
    let mut resume_blocks = FxHashSet::default();
    for b in &callee.blocks {
        match b.term {
            Term::Await { .. } => return None,
            Term::Yield { resume, .. } => {
                let rb = &callee.blocks[resume as usize];
                if !rb.params.is_empty() || ps[resume as usize].len() != 1 {
                    return None;
                }
                if !rb.insts.iter().any(|i| matches!(i.op, Op::ResumeKind)) {
                    return None;
                }
                resume_blocks.insert(resume);
            }
            _ => {}
        }
    }

    // 2-bit forward reachability: NORM = 1 (last outer resumption != return), ABRUPT = 2 (last outer resumption == return).
    const NORM: u8 = 1;
    const ABRUPT: u8 = 2;
    let n = callee.blocks.len();
    let mut in_state = vec![0u8; n];
    in_state[0] = NORM;

    // Detect standard `mir_exc::suspend` resume patterns so simple generators need ZERO runtime `abrupt_ret` flag.
    let mut resume_split: FxHashMap<BlockId, (BlockId, BlockId, BlockId)> = FxHashMap::default();
    for &r in &resume_blocks {
        let rb = &callee.blocks[r as usize];
        let Some(k_inst) = rb.insts.iter().find(|i| matches!(i.op, Op::ResumeKind)) else { continue };
        let k = k_inst.dst;
        let is_eq = |b: &Block, num: f64| -> Option<(BlockId, BlockId)> {
            let Term::Branch(c, t, ta, e, ea) = &b.term else { return None };
            if !ta.is_empty() || !ea.is_empty() {
                return None;
            }
            let cmp = b.insts.iter().find(|i| i.dst == *c)?;
            let Op::Bin(BinOp::StrictEq, a, b2) = cmp.op else { return None };
            let other = if a == k { b2 } else if b2 == k { a } else { return None };
            let ok = b.insts.iter().any(|i| i.dst == other && matches!(i.op, Op::Const(Const::Num(x)) if x == num));
            ok.then_some((*t, *e))
        };
        if let Some((bt, bn)) = is_eq(rb, 1.0)
            && ps[bn as usize].as_slice() == [r]
            && let Some((br_in, bc)) = is_eq(&callee.blocks[bn as usize], 2.0)
        {
            resume_split.insert(r, (bt, br_in, bc));
        }
    }

    let mut changed = true;
    while changed {
        changed = false;
        for bi in 0..n {
            let bi_id = bi as BlockId;
            if let Some(&(bt, br_in, bc)) = resume_split.get(&bi_id) {
                for (t, s) in [(bt, NORM), (br_in, ABRUPT), (bc, NORM)] {
                    if (in_state[t as usize] & s) != s {
                        in_state[t as usize] |= s;
                        changed = true;
                    }
                }
                continue;
            }
            let st = if resume_blocks.contains(&bi_id) { NORM | ABRUPT } else { in_state[bi] };
            if st == 0 {
                continue;
            }
            let b = &callee.blocks[bi];
            if matches!(b.term, Term::Yield { .. }) {
                // `resume` resets state from `ResumeKind`; propagate only exception edges out of instructions in `b`.
                for i in &b.insts {
                    if let Exc::To(h, _) = &i.exc
                        && (in_state[*h as usize] & st) != st
                    {
                        in_state[*h as usize] |= st;
                        changed = true;
                    }
                }
                continue;
            }
            for (t, _) in mir::edges(b) {
                if resume_blocks.contains(&t) {
                    continue;
                }
                if (in_state[t as usize] & st) != st {
                    in_state[t as usize] |= st;
                    changed = true;
                }
            }
        }
    }

    let need_ab_flag = callee.blocks.iter().enumerate().any(|(bi, b)| matches!(b.term, Term::Return(_)) && in_state[bi] == (NORM | ABRUPT));
    Some((resume_blocks, need_ab_flag, in_state))
}

/// Replace `v_from` by `v_to` in block `bi` only.
fn replace_in_block(b: &mut Block, v_from: ValId, v_to: ValId) {
    let r = |v: ValId| if v == v_from { v_to } else { v };
    for i in b.insts.iter_mut() {
        i.op = map_op(&i.op, &r);
        if let Exc::To(_, a) = &mut i.exc {
            a.iter_mut().for_each(|x| *x = r(*x));
        }
    }
    b.term = match &b.term {
        Term::Jump(t, a) => Term::Jump(*t, a.iter().map(|&x| r(x)).collect()),
        Term::Branch(c, t, ta, e, ea) => Term::Branch(r(*c), *t, ta.iter().map(|&x| r(x)).collect(), *e, ea.iter().map(|&x| r(x)).collect()),
        Term::Return(v) => Term::Return(r(*v)),
        Term::Throw(v, e, o) => Term::Throw(
            r(*v),
            match e {
                Exc::To(h, a) => Exc::To(*h, a.iter().map(|&x| r(x)).collect()),
                e => e.clone(),
            },
            *o,
        ),
        Term::Yield { val, resume } => Term::Yield { val: r(*val), resume: *resume },
        Term::Await { val, resume } => Term::Await { val: r(*val), resume: *resume },
        Term::Unreachable => Term::Unreachable,
    };
}

/// Inline one sync `yield*` site `s` in `f` (function `fi`) with a copy of `callee`.
fn inline_yield_star(f: &mut Func, s: &YsSite, callee: &Func, fi: u32, prov: &mut Prov) -> bool {
    let Some((resume_blocks, need_ab_flag, in_state)) = analyze_callee(callee) else {
        return false;
    };
    let ps = preds_of(f);
    // Re-locate `DelegateIter(s.call_dst)` (blocks may have shifted from earlier sites in this caller).
    let Some((b_di, di_pos)) = f
        .blocks
        .iter()
        .enumerate()
        .find_map(|(bi, b)| b.insts.iter().position(|i| matches!(i.op, Op::DelegateIter(v) if v == s.call_dst)).map(|p| (bi as BlockId, p)))
    else {
        return false;
    };
    let Some(m) = match_yield_star(f, &ps, b_di, di_pos) else {
        return false;
    };

    // 0. Strip loop-invariant pass-through params on `head` so fast-path joins (`exit` / `br`) never reference `head` params.
    if !m.pass_through.is_empty() {
        let mut repl: FxHashMap<ValId, ValId> = FxHashMap::default();
        let mut drop_idx: FxHashSet<usize> = FxHashSet::default();
        for &(idx, hp, ov) in &m.pass_through {
            repl.insert(hp, ov);
            drop_idx.insert(idx);
        }
        let strip = |vs: &mut Vec<ValId>| {
            let mut k = 0usize;
            vs.retain(|_| {
                let keep = !drop_idx.contains(&k);
                k += 1;
                keep
            });
        };
        strip(&mut f.blocks[m.head as usize].params);
        if let Term::Jump(_, a) = &mut f.blocks[m.di_end as usize].term {
            strip(a);
        }
        if let Term::Jump(_, a) = &mut f.blocks[m.resume as usize].term {
            strip(a);
        }
        inline::replace_uses(f, &repl);
    }

    // 1. Rewire `br` to take `ret_v` as a block param, passing `m.val` from `m.bd_end`.
    let ret_v = new_val(f, MTy::V);
    f.blocks[m.br as usize].params.push(ret_v);
    replace_in_block(&mut f.blocks[m.br as usize], m.val, ret_v);
    if let Term::Branch(_, t, ta, e, ea) = &mut f.blocks[m.bd_end as usize].term {
        if *t == m.br {
            ta.push(m.val);
        } else if *e == m.br {
            ea.push(m.val);
        } else {
            unreachable!("mir_yieldstar: br not a branch target of bd_end");
        }
    }

    // 2. Split `m.b_call` right before `m.call_pos`: `slow` gets the original call + tail (leading to DelegateIter).
    let bi = m.b_call as usize;
    let tail: Vec<Inst> = f.blocks[bi].insts.drain(m.call_pos + 1..).collect();
    let call = f.blocks[bi].insts.pop().unwrap();
    let old_term = std::mem::replace(&mut f.blocks[bi].term, Term::Unreachable);

    let (args, this, slow_call_op, guard_arg): (Vec<ValId>, Option<ValId>, Op, Option<ValId>) = match &call.op {
        Op::CallDirect(_, a) => (a.clone(), None, call.op.clone(), None),
        Op::Call(_, t, a) => (a.clone(), Some(*t), call.op.clone(), None),
        Op::CallMethod(o, key, a, load) => {
            let mval = match load {
                Some(mv) => {
                    let l = f.blocks.iter_mut().flat_map(|b| b.insts.iter_mut()).find(|i| i.dst == *mv).expect("the method call's load");
                    l.op = Op::GetProp(*o, key.clone());
                    *mv
                }
                None => {
                    let mv = new_val(f, MTy::V);
                    f.blocks[bi].insts.push(Inst { dst: mv, op: Op::GetProp(*o, key.clone()), hint: call.hint.clone(), exc: call.exc.clone(), src: call.src });
                    mv
                }
            };
            let g_arg = if s.guarded_method { Some(mval) } else { None };
            (a.clone(), Some(*o), Op::Call(mval, *o, a.clone()), g_arg)
        }
        _ => unreachable!("mir_yieldstar: not a call"),
    };

    // Emit the runtime guard in `bi`:
    //   - guarded method: `tsn2p_isfnc(m, e_<callee>) && tsn2_gen_proto_plain()`
    //   - proven target:  `tsn2_gen_proto_plain()`
    let gt = new_val(f, MTy::V);
    let gop = match guard_arg {
        Some(mval) => Op::Native(format!("{GENIS}{:016x}", callee.id.0), vec![mval]),
        None => Op::Native(format!("{GENIS}plain"), Vec::new()),
    };
    f.blocks[bi].insts.push(inst(gt, gop, u32::MAX));
    let eq = new_val(f, MTy::Bool);
    f.blocks[bi].insts.push(inst(eq, Op::Truthy(gt), u32::MAX));

    // Create the `slow` fallback block with the original call + DelegateIter chain.
    let slow = f.blocks.len() as BlockId;
    let mut slow_insts = Vec::with_capacity(1 + tail.len());
    slow_insts.push(Inst { dst: call.dst, op: slow_call_op, hint: call.hint.clone(), exc: call.exc.clone(), src: call.src });
    slow_insts.extend(tail);
    f.blocks.push(Block { params: Vec::new(), insts: slow_insts, term: old_term });

    let mut undef: Option<ValId> = None;
    let mut get_undef = |f: &mut Func| -> ValId {
        *undef.get_or_insert_with(|| {
            let u = new_val(f, MTy::V);
            f.blocks[bi].insts.push(inst(u, Op::Const(Const::Undef), u32::MAX));
            u
        })
    };

    // 3. Merge source locations for `Error.stack` (exact same frame-chaining as `inline.rs`).
    let mut off_map: FxHashMap<u32, u32> = FxHashMap::default();
    let mut next_off = f.locs.iter().map(|l| l.off).chain(callee.locs.iter().map(|l| l.off)).max().map_or(0, |mx| mx + 1);
    let frame = |g: &Func, l: &mir::Loc| mir::InlFrame {
        id: g.id.0,
        name: if g.is_init { String::new() } else { g.name.clone() },
        kind: mir::sym_kind(&g.kind),
        url: l.url.clone(),
        line: l.line,
        col: l.col,
    };
    let site_chain: Vec<mir::InlFrame> = match f.locs.iter().find(|x| x.off == call.src) {
        Some(cl) if !cl.inl.is_empty() => cl.inl.clone(),
        Some(cl) => vec![frame(f, cl)],
        None => vec![mir::InlFrame { id: f.id.0, name: if f.is_init { String::new() } else { f.name.clone() }, kind: mir::sym_kind(&f.kind), url: String::new(), line: 0, col: 0 }],
    };
    let callee_locs: Vec<mir::Loc> = callee
        .locs
        .iter()
        .map(|l| {
            let mut l2 = l.clone();
            let mut ch = if l.inl.is_empty() { vec![frame(callee, l)] } else { l.inl.clone() };
            ch.extend(site_chain.iter().cloned());
            l2.inl = ch;
            l2
        })
        .collect();
    for l in &callee_locs {
        match f.locs.iter().find(|x| x.off == l.off) {
            Some(x) if x == l => {}
            Some(_) => {
                let mut l2 = l.clone();
                l2.off = next_off;
                next_off += 1;
                off_map.insert(l.off, l2.off);
                f.locs.push(l2);
            }
            None => f.locs.push(l.clone()),
        }
    }
    f.locs.sort_by_key(|l| l.off);
    let off = |o: u32| -> u32 { off_map.get(&o).copied().unwrap_or(o) };

    // 4. Value map for `callee` -> `f`.
    let mut map: Vec<ValId> = vec![ValId::MAX; callee.tys.len()];
    let base = f.blocks.len() as BlockId;
    for b in &callee.blocks {
        for &p in &b.params {
            map[p as usize] = new_val(f, callee.tys[p as usize]);
        }
        for i in &b.insts {
            map[i.dst as usize] = match &i.op {
                Op::Param(n) if callee.rest && *n + 1 == callee.nparams => {
                    let r = new_val(f, MTy::V);
                    let xs = args.get(*n as usize..).map(|x| x.to_vec()).unwrap_or_default();
                    f.blocks[bi].insts.push(inst(r, Op::NewArr(xs), u32::MAX));
                    r
                }
                Op::Param(n) => match args.get(*n as usize) {
                    Some(&a) => a,
                    None => get_undef(f),
                },
                Op::This => match this {
                    Some(t) => t,
                    None => get_undef(f),
                },
                Op::NewTarget => get_undef(f),
                Op::EnvCell(n) | Op::EnvVal(n) => match &s.cells {
                    Some(cs) => cs[*n as usize],
                    None => unreachable!("mir_yieldstar: EnvCell of a callee without captures"),
                },
                _ => new_val(f, callee.tys[i.dst as usize]),
            };
        }
    }

    // Optional `abrupt_ret` SSA flag (only when `callee` has an ambiguous `Term::Return`, e.g. `try/finally` around `yield`).
    let mut ab_param: Vec<Option<ValId>> = vec![None; callee.blocks.len()];
    let entry_args = if need_ab_flag {
        let cf = new_val(f, MTy::Bool);
        f.blocks[bi].insts.push(inst(cf, Op::Const(Const::Bool(false)), u32::MAX));
        for cb in 0..callee.blocks.len() {
            if !resume_blocks.contains(&(cb as BlockId)) {
                ab_param[cb] = Some(new_val(f, MTy::Bool));
            }
        }
        vec![cf]
    } else {
        Vec::new()
    };

    // 5. Copy `callee`'s blocks into `f`.
    let mv = |v: ValId| map[v as usize];
    let mvs = |vs: &[ValId]| vs.iter().map(|&v| map[v as usize]).collect::<Vec<_>>();
    const ABRUPT: u8 = 2;

    for (cb, b) in callee.blocks.iter().enumerate() {
        let mut params: Vec<ValId> = b.params.iter().map(|&p| mv(p)).collect();
        if let Some(ab) = ab_param[cb] {
            params.push(ab);
        }
        let is_resume = resume_blocks.contains(&(cb as BlockId));
        let mut insts = Vec::with_capacity(b.insts.len() + if need_ab_flag && is_resume { 2 } else { 0 });
        let mut ab_val = ab_param[cb];
        let mut rk_val: Option<ValId> = None;

        for i in &b.insts {
            if matches!(i.op, Op::Param(_) | Op::This | Op::NewTarget | Op::EnvCell(_) | Op::EnvVal(_)) {
                continue;
            }
            let dst = mv(i.dst);
            if matches!(i.op, Op::ResumeKind) {
                rk_val = Some(dst);
            }
            let src = if i.src != u32::MAX {
                off(i.src)
            } else if callee.locs.is_empty() && !matches!(i.exc, Exc::None) {
                call.src
            } else {
                u32::MAX
            };
            // Note: `i.exc` is rewritten below once `ab_val` is finalized for this block.
            insts.push(Inst { dst, op: map_op(&i.op, &mv), hint: i.hint.clone(), exc: i.exc.clone(), src });
        }

        if need_ab_flag && is_resume {
            let rk = rk_val.expect("mir_yieldstar: resume block without ResumeKind");
            // Insert `c2 = 2.0; ab = (rk === 2.0)` right after `ResumeKind` / `ResumeVal`.
            let pos = insts.iter().take_while(|i| matches!(i.op, Op::ResumeKind | Op::ResumeVal)).count();
            let c2 = new_val(f, MTy::F64);
            let ab = new_val(f, MTy::Bool);
            insts.insert(pos, inst(c2, Op::Const(Const::Num(2.0)), u32::MAX));
            insts.insert(pos + 1, inst(ab, Op::Bin(BinOp::StrictEq, rk, c2), u32::MAX));
            ab_val = Some(ab);
        }

        let mexc = |e: &Exc| match e {
            Exc::None => Exc::None,
            Exc::Ret => m.ds_exc.clone(),
            Exc::To(h, a) => {
                let mut xs = mvs(a);
                if let Some(ab) = ab_val
                    && ab_param[*h as usize].is_some()
                {
                    xs.push(ab);
                }
                Exc::To(h + base, xs)
            }
        };
        for i in &mut insts {
            i.exc = mexc(&i.exc);
        }

        let add_ab = |t: BlockId, mut xs: Vec<ValId>| -> Vec<ValId> {
            if let Some(ab) = ab_val
                && ab_param[t as usize].is_some()
            {
                xs.push(ab);
            }
            xs
        };
        let term = match &b.term {
            Term::Jump(t, a) => Term::Jump(t + base, add_ab(*t, mvs(a))),
            Term::Branch(c, t, ta, e, ea) => Term::Branch(mv(*c), t + base, add_ab(*t, mvs(ta)), e + base, add_ab(*e, mvs(ea))),
            Term::Return(v) => {
                let rv = mv(*v);
                if need_ab_flag {
                    let ab = ab_val.expect("mir_yieldstar: missing abrupt_ret flag");
                    Term::Branch(ab, m.br, vec![rv], m.exit, vec![rv])
                } else if in_state[cb] == ABRUPT {
                    Term::Jump(m.br, vec![rv])
                } else {
                    Term::Jump(m.exit, vec![rv])
                }
            }
            Term::Unreachable => Term::Unreachable,
            Term::Throw(v, e, o) => Term::Throw(mv(*v), mexc(e), if *o == u32::MAX { *o } else { off(*o) }),
            Term::Yield { val, resume } => Term::Yield { val: mv(*val), resume: *resume + base },
            Term::Await { .. } => unreachable!("mir_yieldstar: await in sync generator"),
        };
        f.blocks.push(Block { params, insts, term });
    }

    // 6. Record copied site-making instructions in `prov` so `predict::predict_again` keeps exact sites.
    let ci = s.callee;
    for i in callee.blocks.iter().flat_map(|b| b.insts.iter()) {
        if predict::makes_site(&i.op)
            && let Some(o) = prov.origin(ci, i.dst)
        {
            prov.map.insert((fi, map[i.dst as usize]), o);
        }
    }

    // 7. Branch `bi` to inlined `callee` (`base`) when guard passes, else `slow`.
    f.blocks[bi].term = Term::Branch(eq, base, entry_args, slow, Vec::new());
    true
}

/// Inline small sync `yield*` callees into sync generators bottom-up over the `yield*` call-graph SCCs.
pub fn run(funcs: &mut Vec<Func>, preds: &Predictions, fidx: &FxHashMap<DeclId, u32>, cells: &super::mir_cells::Stores, prov: &mut Prov, done: &mut Vec<String>) {
    if !on() {
        return;
    }
    if !preds.gen_proto_intact {
        if std::env::var_os("TSN_V2_STATS").is_some() {
            eprintln!("v2 yieldstar: skipped (gen_proto_intact=false)");
        }
        return;
    }
    let has_sync_gen = funcs.iter().any(|f| f.gk == GenKind::Generator);
    if !has_sync_gen {
        return;
    }
    let gm = collect_gen_methods(funcs, fidx);
    let n = funcs.len();
    let all_sites: Vec<Vec<YsSite>> = funcs
        .iter()
        .enumerate()
        .map(|(fi, f)| find_sites(f, fi as u32, preds.funcs.get(&f.id), fidx, funcs, &gm))
        .collect();
    let edges: Vec<Vec<u32>> = all_sites.iter().map(|ss| ss.iter().map(|s| s.callee).collect()).collect();
    let order = predict::sccs(n, &edges);
    let mut scc_of = vec![0usize; n];
    for (k, c) in order.iter().enumerate() {
        for &f in c {
            scc_of[f as usize] = k;
        }
    }

    let max_c = max_callee();
    let max_s = max_single();
    let max_caller_sz = max_caller();
    let dbg = std::env::var_os("TSN_V2_YS_DEBUG").is_some();
    let mut site_count = vec![0usize; n];
    for ss in &all_sites {
        for s in ss {
            site_count[s.callee as usize] += 1;
        }
    }
    let mut total_inlined = 0usize;
    let mut total_funcs = 0usize;

    for c in &order {
        for &fi in c {
            let fi = fi as usize;
            if funcs[fi].gk != GenKind::Generator || all_sites[fi].is_empty() {
                continue;
            }
            let mut g = funcs[fi].clone();
            let mut changed = false;
            let mut seen_calls: FxHashSet<ValId> = FxHashSet::default();
            for round in 0..ROUNDS {
                let p = if round == 0 { preds.funcs.get(&g.id) } else { None };
                let todo = find_sites(&g, fi as u32, p, fidx, funcs, &gm);
                let mut any = false;
                for s in &todo {
                    if !seen_calls.insert(s.call_dst) {
                        continue;
                    }
                    let callee = &funcs[s.callee as usize];
                    let csz = size(callee);
                    let lim = if site_count[s.callee as usize] == 1 { max_s } else { max_c };
                    if scc_of[s.callee as usize] == scc_of[fi] {
                        if dbg {
                            eprintln!("ysdbg: skip {} -> {} (same SCC, sz={csz})", g.name, callee.name);
                        }
                        continue;
                    }
                    if skipped(&callee.name) {
                        continue;
                    }
                    if csz > lim || size(&g) + csz > max_caller_sz {
                        if dbg {
                            eprintln!(
                                "ysdbg: skip {} -> {} (sz={csz} lim={lim} sites={} caller={})",
                                g.name,
                                callee.name,
                                site_count[s.callee as usize],
                                size(&g)
                            );
                        }
                        continue;
                    }
                    if inline_yield_star(&mut g, s, callee, fi as u32, prov) {
                        done.push(format!(
                            "yield* {} into {}{}",
                            if callee.name.is_empty() { "<anonymous>" } else { callee.name.as_str() },
                            g.name,
                            if s.guarded_method { " (guarded)" } else { "" }
                        ));
                        total_inlined += 1;
                        any = true;
                    }
                }
                if !any {
                    break;
                }
                changed = true;
            }
            if !changed {
                continue;
            }
            post_inline_cleanup(&mut g, cells);
            funcs[fi] = g;
            prov.changed[fi] = true;
            total_funcs += 1;
        }
    }

    if std::env::var_os("TSN_V2_STATS").is_some() {
        eprintln!("v2 yieldstar: {total_inlined} sites in {total_funcs} generators (max_callee={max_c}, max_single={max_s})");
    }
}
