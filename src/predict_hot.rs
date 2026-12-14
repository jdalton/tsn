//! Which functions may run many times (code size, REPORT-v2pi §29): the runtime's larger fast paths are inlined only where a
//! loop may run them (emit_c_cold.rs). A function is "repeated" when a loop may reach it: called in a block on a cycle, handed
//! to a call as an argument (a native may call it once per element), part of a recursion, or called by such a function.
//! Calls are the solver's (predict.rs `callee_edges`); a method, accessor or constructor of a receiver the solver does not
//! know is every function of that name. A call of a value the solver does not know (a callback parameter, a stored
//! closure) leads nowhere unless `unknown`: then to every function that escaped. Nothing but speed depends on this.
use super::*;

/// The MIR blocks of `f` on a cycle (exception and resume edges too).
fn loop_blocks(f: &mir::Func) -> Vec<bool> {
    let e: Vec<Vec<u32>> = f.blocks.iter().map(|b| mir::edges(b).iter().map(|x| x.0).collect()).collect();
    on_cycle(&e)
}

/// The loop nesting depth of each MIR block of `f` (exception and resume edges too): a cycle's blocks are one deeper, its
/// header (lowest block number: the builder numbers a loop's head before its body) removed, the rest decomposed again.
pub(super) fn loop_depth(f: &mir::Func) -> Vec<u32> {
    let e: Vec<Vec<u32>> = f.blocks.iter().map(|b| mir::edges(b).iter().map(|x| x.0).collect()).collect();
    let mut depth = vec![0u32; e.len()];
    let mut work: Vec<Vec<u32>> = vec![(0..e.len() as u32).collect()];
    while let Some(nodes) = work.pop() {
        // the subgraph of `nodes`, renumbered
        let ix: FxHashMap<u32, u32> = nodes.iter().enumerate().map(|(i, &x)| (x, i as u32)).collect();
        let sub: Vec<Vec<u32>> = nodes.iter().map(|&x| e[x as usize].iter().filter_map(|t| ix.get(t).copied()).collect()).collect();
        for c in sccs(sub.len(), &sub) {
            if c.len() == 1 && !sub[c[0] as usize].contains(&c[0]) {
                continue;
            }
            let mut inner: Vec<u32> = c.iter().map(|&x| nodes[x as usize]).collect();
            inner.iter().for_each(|&x| depth[x as usize] += 1);
            inner.sort_unstable();
            inner.remove(0);
            if !inner.is_empty() && depth[inner[0] as usize] < 8 {
                work.push(inner);
            }
        }
    }
    depth
}

/// A guarded getter takes considerably more space than an ordinary PIC. Spend
/// that space on the inner work and its driver. Consider separate loop nests
/// independently, so an unrelated deep loop cannot evict a hot single loop.
pub(super) fn getter_sites(f: &mir::Func, depth: &[u32]) -> Vec<bool> {
    let mut hot: Vec<_> = depth.iter().map(|&d| d != 0).collect();
    if depth.iter().any(|&d| d > 2) {
        let edges: Vec<Vec<u32>> = f.blocks.iter().map(|b| mir::edges(b).iter().map(|x| x.0).collect()).collect();
        restrict_getters(&mut hot, depth, &edges);
    }
    hot
}

fn restrict_getters(hot: &mut [bool], depth: &[u32], edges: &[Vec<u32>]) {
    for component in sccs(edges.len(), edges) {
        let max = component.iter().map(|&b| depth[b as usize]).max().unwrap_or(0);
        for b in component {
            hot[b as usize] &= depth[b as usize] + 1 >= max;
        }
    }
}

#[test]
fn separate_getter_loops() {
    // Entry, an independent loop and a nest of three loops.
    let edges = [vec![1], vec![1, 2], vec![3], vec![2, 4], vec![3, 4]];
    let mut hot = [false, true, true, true, true];
    restrict_getters(&mut hot, &[0, 1, 1, 2, 3], &edges);
    assert_eq!(hot, [false, true, false, true, true]);
}

/// How far `loop_callees` reaches: call depth from a loop and, per kind of call, the most targets a call may have to count
/// (TSN_V2_HOT=depth,known,callback,byname for measurements; REPORT-v2pi §39).
#[derive(Clone, Copy)]
pub(super) struct Reach {
    pub depth: u32,
    /// a direct call, a method of a known receiver
    pub known: usize,
    /// a call of a closure value (a callback parameter: every closure passed there)
    pub cb: usize,
    /// a method of an unknown receiver: every function of that name
    pub by_name: usize,
}

impl Reach {
    pub fn get() -> Reach {
        let d = Reach { depth: 2, known: 2, cb: 2, by_name: 2 };
        let Ok(v) = std::env::var("TSN_V2_HOT") else { return d };
        let n: Vec<usize> = v.split(',').filter_map(|x| x.parse().ok()).collect();
        if n.len() != 4 {
            return d;
        }
        Reach { depth: n[0] as u32, known: n[1], cb: n[2], by_name: n[3] }
    }
}

/// The functions a loop calls directly, by a call whose target the solver knows (at most two candidates), and those they call
/// so (depth 2): the per-element work of a loop (a tokenizer's state functions). Much narrower than `repeated` (callbacks, calls by
/// name, recursion and everything below them): there the inline fast paths of property loads cost pi 4.9 MB (REPORT-v2pi §37).
pub(super) fn loop_callees(g: &G) -> FxHashSet<DeclId> {
    if let Ok(v) = std::env::var("TSN_V2_HOT_STATS") {
        // measurement: for each variant `d,k,c,n` (`;`-separated) the functions and their property / method sites outside loops
        let base = reach(g, Reach { depth: 2, known: 2, cb: 2, by_name: 2 });
        for var in v.split(';') {
            let n: Vec<usize> = var.split(',').filter_map(|x| x.parse().ok()).collect();
            if n.len() != 4 {
                continue;
            }
            let set = reach(g, Reach { depth: n[0] as u32, known: n[1], cb: n[2], by_name: n[3] });
            let sites = |fs: &[bool], only_new: bool| -> (usize, usize) {
                let (mut nf, mut ns) = (0, 0);
                for (fi, f) in g.funcs.iter().enumerate() {
                    if !fs[fi] || (only_new && base[fi]) {
                        continue;
                    }
                    nf += 1;
                    for (b, lp) in f.blocks.iter().zip(loop_blocks(f)) {
                        if !lp {
                            ns += b.insts.iter().filter(|i| matches!(i.op, Op::GetProp(..) | Op::CallMethod(..) | Op::LoadMethod(..))).count();
                        }
                    }
                }
                (nf, ns)
            };
            let (a, b) = sites(&set, false);
            let (c, d) = sites(&set, true);
            eprintln!("v2 hot {var}: {a} functions, {b} property/method sites outside loops; beyond 2,2,2,2: {c} functions, {d} sites");
        }
    }
    let r = Reach::get();
    let cur = reach(g, r);
    let nf = g.funcs.len();
    (0..nf).filter(|&x| cur[x]).map(|x| g.funcs[x].id).collect()
}

fn reach(g: &G, r: Reach) -> Vec<bool> {
    let nf = g.funcs.len();
    let mut named: FxHashMap<&str, Vec<u32>> = FxHashMap::default();
    for (i, f) in g.funcs.iter().enumerate() {
        named.entry(f.name.as_str()).or_default().push(i as u32);
    }
    // (a method of an unknown receiver whose holder the names called with it give: that function, predict_names.rs)
    let co = if names::conames_heat() { names::co_named(g, g.opts) } else { FxHashMap::default() };
    // TSN_V2_HOTGUESS=1: a method of class instances found on their prototypes is a known target (method_guess). Off by
    // default: fuse.js 1.025-1.039 slower (its search functions' inline paths, .text +2.3 %), pi .text +37 KB, and the gain
    // it was made for (lru-cache) the inline prototype reads give alone (REPORT-v2pi §55)
    let guess = std::env::var("TSN_V2_HOTGUESS").is_ok_and(|v| v == "1");
    let defs = Defs::new(g);
    // the known targets of the calls of block b of function fi
    let targets = |fi: usize, b: &mir::Block| -> Vec<u32> {
        let vals = &g.vals[fi];
        let closures = |v: &AV| v.objs.iter().filter_map(|&s| if let SiteKind::Closure(t) = g.sites[s as usize] { Some(t) } else { None }).collect::<Vec<u32>>();
        let mut out = Vec::new();
        for i in &b.insts {
            let (to, max): (Vec<u32>, usize) = match &i.op {
                Op::CallDirect(d, _) => (g.fidx.get(d).copied().into_iter().collect(), r.known),
                Op::Call(v, _, _) => {
                    let to = closures(&vals[*v as usize]);
                    match to.is_empty().then(|| defs.closures(fi, *v, r.cb)).flatten() {
                        Some(t) => (t, r.cb),
                        None => (to, r.cb),
                    }
                }
                Op::CallMethod(o, k, _, _) => {
                    let mut to = Vec::new();
                    for &s in &vals[*o as usize].objs {
                        let ns = [g.key_ix.get(k.as_str()).and_then(|&ki| g.nid.get(&NK::Field(s, ki))), g.nid.get(&NK::Dyn(s))];
                        for n in ns.into_iter().flatten() {
                            to.extend(closures(&g.nodes[*n as usize]));
                        }
                    }
                    if to.is_empty() && guess {
                        // a method of class instances: found on their prototypes (predict_class.rs method_guess)
                        if let Some(v) = class::method_guess(g, &vals[*o as usize], k) {
                            to = closures(&v);
                        }
                    }
                    if !to.is_empty() {
                        (to, r.known)
                    } else if let Some(&t) = co.get(&(fi as u32, i.dst)) {
                        (vec![t], r.known)
                    } else {
                        (named.get(k.as_str()).cloned().unwrap_or_default(), r.by_name)
                    }
                }
                _ => (Vec::new(), 0),
            };
            if to.len() <= max {
                out.extend(to);
            }
        }
        out
    };
    let mut d1 = vec![false; nf];
    // TSN_V2_HOTCB=0 off: a small closure handed to a built-in that calls it once per element (`a.sort(byScore)`,
    // `a.map(x => x.k)`) is run by that loop wherever the call is (minisearch's comparator: 72 M reads of `.score` out of
    // line, REPORT-v2pi §56). Small: at most HOTCB_BLOCKS blocks, so the inline paths it gets stay few. One-file programs
    // only: in pi (split) it was +430 KB of .text for nothing measured there.
    let cb_on = std::env::var_os("TSN_V2_SPLIT").is_none_or(|d| d.is_empty()) && std::env::var("TSN_V2_HOTCB").map_or(true, |v| v != "0");
    const ITER: &[&str] = &["sort", "toSorted", "map", "forEach", "filter", "reduce", "reduceRight", "some", "every", "find", "findIndex", "findLast", "findLastIndex", "flatMap"];
    const HOTCB_BLOCKS: usize = 8;
    for (fi, f) in g.funcs.iter().enumerate() {
        for (b, lp) in f.blocks.iter().zip(loop_blocks(f)) {
            if lp {
                targets(fi, b).into_iter().for_each(|t| d1[t as usize] = true);
            }
            if cb_on {
                for i in &b.insts {
                    if let Op::CallMethod(_, k, args, _) = &i.op
                        && ITER.contains(&k.as_str())
                        && let Some(&a0) = args.first()
                    {
                        let cl: Vec<u32> = g.vals[fi][a0 as usize].objs.iter().filter_map(|&s| if let SiteKind::Closure(t) = g.sites[s as usize] { Some(t) } else { None }).collect();
                        if cl.len() <= r.cb {
                            for t in cl {
                                if g.funcs[t as usize].blocks.len() <= HOTCB_BLOCKS {
                                    d1[t as usize] = true;
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    let mut cur = d1;
    for _ in 1..r.depth {
        let mut next = cur.clone();
        for (fi, f) in g.funcs.iter().enumerate() {
            if cur[fi] {
                f.blocks.iter().flat_map(|b| targets(fi, b)).for_each(|t| next[t as usize] = true);
            }
        }
        cur = next;
    }
    cur
}

/// The functions of `g` a loop may run.
pub(super) fn repeated(g: &G, unknown: bool) -> FxHashSet<DeclId> {
    let nf = g.funcs.len();
    let mut e = callee_edges(g);
    if !unknown {
        e[nf].clear();
    }
    let mut named: FxHashMap<&str, Vec<u32>> = FxHashMap::default();
    for (i, f) in g.funcs.iter().enumerate() {
        named.entry(f.name.as_str()).or_default().push(i as u32);
    }
    let by_name = |n: &str| named.get(n).cloned().unwrap_or_default();
    let defs = Defs::new(g);
    let mut seed = vec![false; nf + 1];
    for (fi, f) in g.funcs.iter().enumerate() {
        let vals = &g.vals[fi];
        let closures = |v: &AV| v.objs.iter().filter_map(|&s| if let SiteKind::Closure(t) = g.sites[s as usize] { Some(t) } else { None }).collect::<Vec<u32>>();
        let funcs_of = |v: ValId| closures(&vals[v as usize]);
        let lp = loop_blocks(f);
        for (b, &lp) in f.blocks.iter().zip(&lp) {
            for i in &b.insts {
                let (mut to, mut cb): (Vec<u32>, &[ValId]) = (Vec::new(), &[]);
                match &i.op {
                    Op::CallDirect(d, _) => to.extend(g.fidx.get(d)),
                    Op::EvalMods(steps) => to.extend(steps.iter().filter_map(|s| g.fidx.get(&s.func))),
                    Op::Call(v, _, a) => {
                        to = funcs_of(*v);
                        if to.is_empty() {
                            to = defs.closures(fi, *v, usize::MAX).unwrap_or_default();
                        }
                        cb = a;
                    }
                    Op::Construct(v, a, _, text) => {
                        to = funcs_of(*v);
                        if to.is_empty() {
                            to = by_name(text);
                        }
                        cb = a;
                    }
                    Op::CallMethod(o, k, a, _) => {
                        for &s in &vals[*o as usize].objs {
                            let ns = [g.key_ix.get(k.as_str()).and_then(|&ki| g.nid.get(&NK::Field(s, ki))), g.nid.get(&NK::Dyn(s))];
                            for n in ns.into_iter().flatten() {
                                to.extend(closures(&g.nodes[*n as usize]));
                            }
                        }
                        if to.is_empty() {
                            to = by_name(k);
                        }
                        cb = a;
                    }
                    Op::GetProp(_, k) | Op::LoadMethod(_, k) if named.contains_key(format!("get {k}").as_str()) => to = by_name(&format!("get {k}")),
                    Op::SetProp(_, k, _) if named.contains_key(format!("set {k}").as_str()) => to = by_name(&format!("set {k}")),
                    _ => {}
                }
                for &t in &to {
                    if lp {
                        seed[t as usize] = true;
                    }
                    if !e[fi].contains(&t) {
                        e[fi].push(t);
                    }
                }
                if unknown && lp && may_run_code(&i.op) && (matches!(i.op, Op::CallMethodElem(..)) || vals[i.dst as usize].top) {
                    seed[nf] = true;
                }
                cb.iter().flat_map(|&a| funcs_of(a)).for_each(|t| seed[t as usize] = true);
            }
        }
    }
    for (x, c) in on_cycle(&e).into_iter().enumerate() {
        seed[x] |= c;
    }
    let mut st: Vec<u32> = (0..=nf as u32).filter(|&x| seed[x as usize]).collect();
    while let Some(x) = st.pop() {
        for &t in &e[x as usize] {
            if !seed[t as usize] {
                seed[t as usize] = true;
                st.push(t);
            }
        }
    }
    (0..nf).filter(|&x| seed[x]).map(|x| g.funcs[x].id).collect()
}

/// TSN_V2_HOTDEF=0 off: the closures a called value is by its definitions, for a call the solve has no closure for (Top: a
/// block parameter or a captured value that also holds what an options object passed, `const eq = typeof o.f === "function"
/// ? o.f : (a, b) => ...`): through block parameters to the values jumped there, and through a value captured by a closure to
/// what the function that made the closure captured (yaml's `mapIncludes`: its `isEqual` ran 9.8 M times from the `.some`
/// callback with every read out of line, REPORT-v2pi §58). Heat only (`loop_callees`, `repeated`): nothing else depends on it.
/// Followed: block parameters, `EnvVal` captures; not cells (`let` reassigned), module variables, returns.
struct Defs<'a> {
    g: &'a G<'a>,
    on: bool,
    makers: FxHashMap<DeclId, Vec<(u32, &'a [ValId])>>,
    defs: Vec<Vec<Option<&'a mir::Inst>>>,
    incoming: Vec<FxHashMap<ValId, Vec<ValId>>>,
}

impl<'a> Defs<'a> {
    fn new(g: &'a G<'a>) -> Defs<'a> {
        // (one-file programs only: in pi, split, it was +1,920 B of .text for nothing measured there)
        let on = std::env::var_os("TSN_V2_SPLIT").is_none_or(|d| d.is_empty()) && std::env::var("TSN_V2_HOTDEF").map_or(true, |v| v != "0");
        let mut d = Defs { g, on, makers: FxHashMap::default(), defs: Vec::new(), incoming: Vec::new() };
        if !on {
            return d;
        }
        for (fi, f) in g.funcs.iter().enumerate() {
            let mut df: Vec<Option<&mir::Inst>> = vec![None; f.tys.len()];
            let mut inc: FxHashMap<ValId, Vec<ValId>> = FxHashMap::default();
            for b in &f.blocks {
                for i in &b.insts {
                    if let Some(x) = df.get_mut(i.dst as usize) {
                        *x = Some(i);
                    }
                    if let Op::MakeClosure(dc, caps) = &i.op {
                        d.makers.entry(*dc).or_default().push((fi as u32, caps.as_slice()));
                    }
                }
                for (t, a) in mir::edges(b) {
                    for (k, &x) in a.iter().enumerate() {
                        if let Some(&p) = f.blocks.get(t as usize).and_then(|tb| tb.params.get(k)) {
                            inc.entry(p).or_default().push(x);
                        }
                    }
                }
            }
            d.defs.push(df);
            d.incoming.push(inc);
        }
        d
    }

    /// the closures value v of function fi may be by its definitions (None: none found, or more than `max`)
    fn closures(&self, fi: usize, v: ValId, max: usize) -> Option<Vec<u32>> {
        if !self.on {
            return None;
        }
        let mut out: Vec<u32> = Vec::new();
        let mut seen: FxHashSet<(usize, ValId)> = FxHashSet::default();
        let mut work = vec![(fi, v)];
        let mut steps = 0;
        while let Some((fi, v)) = work.pop() {
            steps += 1;
            if steps > 32 || !seen.insert((fi, v)) {
                continue;
            }
            if let Some(ps) = self.incoming[fi].get(&v) {
                work.extend(ps.iter().map(|&x| (fi, x)));
                continue;
            }
            match self.defs[fi].get(v as usize).copied().flatten().map(|i| &i.op) {
                Some(Op::MakeClosure(d, _)) | Some(Op::FuncObj(d)) => {
                    if let Some(&t) = self.g.fidx.get(d)
                        && !out.contains(&t)
                    {
                        out.push(t);
                    }
                }
                Some(Op::EnvVal(n)) => {
                    for &(pf, caps) in self.makers.get(&self.g.funcs[fi].id).map(|v| v.as_slice()).unwrap_or(&[]) {
                        if let Some(&c) = caps.get(*n as usize) {
                            work.push((pf as usize, c));
                        }
                    }
                }
                _ => {}
            }
        }
        (!out.is_empty() && out.len() <= max).then_some(out)
    }
}
