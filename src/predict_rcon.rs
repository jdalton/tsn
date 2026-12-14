//! Receiver contracts with a generic fallback (docs/design-v2-ir.md §11 1b / §14.7 item 2; docs/REPORT-v2slot.md R9):
//! a hot function whose body reads / writes keys of `this` or of a parameter, where the program shows which layout that
//! receiver has, gets a clone compiled for that layout. The function's direct entry checks each such receiver once (its
//! first keys are the layout's, own writable data properties in inline slots that stay inline: rt/tsn2_contract.h
//! `TSN2_RCON_OK`, cached per hidden class) and calls the clone; the clone reads / writes those keys at their slots with no
//! test (IPred::InstSlot proven). Any other receiver runs the original body, compiled as before (nothing is trusted: an
//! object that does not have the layout is legal JavaScript, so a failed check never throws).
//!
//! Where a layout comes from:
//!   - `this` of an object-literal method (`{ k: 1, m() { this.k } }`, valibot's `'~run'(dataset, config)`): the keys of
//!     the one literal that holds the method (the keys a later [[Set]] adds come after them: still that prefix);
//!   - `this` of a class method the §11 contract refused (a method read as a value or written by name, a dynamic class):
//!     the class chain's layout (§14.7 item 2: contracts that survive a method read as a value);
//!   - a parameter the solve gives only object-literal sites of known shape, or only instances of one class: the common
//!     prefix of those shapes' keys / the class chain's init prefix (predict_contract.rs `layout`).
//!
//! `TSN_V2_RCON` (or `rcon=` in TSN_V2_OPT): `off`, `this`, `param`, `on` (the default: both). Needs contracts on
//! (TSN_V2_CONTRACT=on). `TSN_V2_RCON_COUNT=1` / `rcon_count`: each entry counts specialized / generic runs, printed at exit.
//! `TSN_V2_RCON_WHY=1`: each candidate's verdict on stderr (compile time). `TSN_V2_RCON_MIN=<w>`: the least weight
//! a clone must improve (default 4): its receivers' accesses, ×4 per loop level up to 3; an access outside the loops
//! counts 1 when a loop calls the function directly (heat hot), else 0 — a check that only replaces as many inline-cache
//! tests as it costs is not worth the clone's code.
use super::*;

/// One receiver the entry checks: `at` the parameter index (u32::MAX: `this`), its first `keys` (writes: the body
/// writes that key).
#[derive(Clone, Debug, PartialEq, Eq, Hash)]
pub struct RconRecv {
    pub at: u32,
    /// "\u{1}<environment slot>" / "\u{1}": a private name (the method's cell holding it / some private name)
    pub keys: Vec<String>,
    pub writes: Vec<bool>,
    /// methods the prototype chain must resolve to these functions (a class contract's CHA calls)
    pub methods: Vec<(String, DeclId)>,
}

/// The entry of a function with a receiver-contract clone `id`.
#[derive(Clone, Debug, PartialEq, Eq, Hash)]
pub struct Rcon {
    pub id: DeclId,
    pub recv: Vec<RconRecv>,
    pub count: bool,
    /// a class `this` contract (predict_contract.rs): a caller whose own check covered this one passes new.target TSN2_TRUE
    /// (lir_contract.rs `finish`), which goes to the clone directly
    pub trusted: bool,
}

pub const THIS: u32 = u32::MAX;

fn setting(var: &str, name: &str) -> Option<String> {
    std::env::var(var).ok().or_else(|| {
        let opt = std::env::var("TSN_V2_OPT").unwrap_or_default();
        opt.split(',').map(str::trim).find_map(|t| if t == name { Some("1".to_string()) } else { t.strip_prefix(name).and_then(|x| x.strip_prefix('=')).map(str::to_string) })
    })
}

/// (this, param)
fn mode() -> (bool, bool) {
    static M: std::sync::OnceLock<(bool, bool)> = std::sync::OnceLock::new();
    *M.get_or_init(|| match setting("TSN_V2_RCON", "rcon").as_deref() {
        Some("off" | "0") => (false, false),
        Some("this") => (true, false),
        Some("param") => (false, true),
        _ => (true, true),
    })
}

fn two_cfg(var: &str, name: &str, default: usize) -> usize {
    setting(var, name).and_then(|v| v.parse().ok()).unwrap_or(default)
}

/// a function of the runtime's own modules (lib/): `contract_two_lib=0` leaves those to the generic body alone (no two
/// bodies, no receiver clone): they are in every program that loads the module
fn lib_fn(f: &mir::Func) -> bool {
    // (its own locations: MIR inlining brings in the callee's, a lib function's into a program's)
    let mut own = f.locs.iter().filter(|l| l.inl.is_empty()).peekable();
    own.peek().is_some() && own.all(|l| l.url.starts_with("tsn:/lib/"))
}
fn lib_ok() -> bool {
    static M: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    *M.get_or_init(|| two_cfg("TSN_V2_CONTRACT_TWO_LIB", "contract_two_lib", 0) != 0)
}

fn count() -> bool {
    static M: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    *M.get_or_init(|| setting("TSN_V2_RCON_COUNT", "rcon_count").is_some_and(|v| !v.is_empty() && v != "0"))
}

fn why_on() -> bool {
    static M: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    *M.get_or_init(|| std::env::var("TSN_V2_RCON_WHY").is_ok_and(|v| v == "1"))
}

fn min_weight() -> usize {
    static M: std::sync::OnceLock<usize> = std::sync::OnceLock::new();
    *M.get_or_init(|| setting("TSN_V2_RCON_MIN", "rcon_min").and_then(|v| v.parse().ok()).unwrap_or(4))
}

const MAX_INSTS: usize = 3000;

/// the program's budget of cloned MIR instructions (`rcon_budget=`; strict: pi's .text grew by 589 KB when a clone whose
/// weight was at least its size was always made)
fn budget() -> usize {
    static M: std::sync::OnceLock<usize> = std::sync::OnceLock::new();
    *M.get_or_init(|| setting("TSN_V2_RCON_BUDGET", "rcon_budget").and_then(|v| v.parse().ok()).unwrap_or(700))
}

/// keys a literal's slots hold in this order (no index key: those are elements; no `__proto__`; no duplicate)
fn lit_keys_ok(keys: &[String]) -> bool {
    let mut seen: FxHashSet<&str> = FxHashSet::default();
    keys.iter().all(|k| k != "__proto__" && !is_index_key(k) && seen.insert(k.as_str()))
}

/// For each function: the keys of the one object literal that holds it as a value (an object-literal method), with every
/// literal key in slot order. None: in no literal, or in more than one.
fn literal_owners(g: &G) -> FxHashMap<DeclId, Option<Vec<String>>> {
    let mut out: FxHashMap<DeclId, Option<Vec<String>>> = FxHashMap::default();
    for f in g.funcs.iter() {
        let def: FxHashMap<ValId, &Op> = f.blocks.iter().flat_map(|b| b.insts.iter()).map(|i| (i.dst, &i.op)).collect();
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            let Op::NewObj(keys, vals) = &i.op else { continue };
            for v in vals {
                if let Some(Op::MakeClosure(d, _)) = def.get(v) {
                    let e = out.entry(*d).or_insert_with(|| Some(keys.clone()));
                    if e.as_ref() != Some(keys) {
                        *e = None;
                    }
                }
            }
        }
    }
    out
}

/// the layout of a parameter value: every object the solve gives it is a literal site of known shape (common key prefix)
/// or every one an instance of one class (the chain's layout); with the least inline capacity of those objects
fn param_layout(g: &G, a: &AV) -> Option<(Vec<String>, usize)> {
    if a.top || a.objs.is_empty() {
        return None;
    }
    let inst_class: FxHashMap<u32, u32> = g.cls.inst_of.iter().map(|(&c, &i)| (i, c)).collect();
    let mut pre: Option<Vec<String>> = None;
    let mut cap = contract::CAP_MAX;
    for &o in &a.objs {
        let ks: Vec<String> = match (&g.sites[o as usize], inst_class.get(&o)) {
            // (a class's constructors get capacity layout + 1, predict_contract.rs `need`)
            (_, Some(&c)) => contract::layout_of(g, c)?.into_iter().take_while(|k| !k.starts_with(['\u{1}', '\u{2}'])).collect(),
            (SiteKind::Obj(Some(sh), _), _) if lit_keys_ok(&sh.keys) => {
                cap = cap.min(sh.cap as usize);
                sh.keys.clone()
            }
            _ => return None,
        };
        pre = Some(match pre {
            None => ks,
            Some(p) => p.iter().zip(ks.iter()).take_while(|(x, y)| x == y).map(|(x, _)| x.clone()).collect(),
        });
    }
    pre.filter(|p| !p.is_empty()).map(|p| (p, cap))
}

/// What the clone of fi would improve: per receiver, its key layout, the accesses (instruction, slot), the keys written; the
/// weight of the accesses that are not already proven.
struct Cand {
    /// receiver, its keys, its values in the body, the least inline capacity of its objects
    recv: Vec<(u32, Vec<String>, FxHashSet<ValId>, usize)>,
}

/// Receiver-contract clone budget statistics (reported by `tsn audit`).
#[derive(Clone, Debug, Default)]
pub struct BudgetStats {
    pub rcon_clones: usize,
    pub rcon_insts_used: usize,
    pub rcon_insts_budget: usize,
    pub rcon_dropped: usize,
    pub rcon_dropped_fns: Vec<String>,
    pub contract_two_clones: usize,
    pub contract_two_insts_used: usize,
    pub contract_two_insts_budget: usize,
    pub contract_two_dropped: usize,
    pub contract_two_dropped_fns: Vec<String>,
}

/// Receiver-contract clones of the hot functions (`finish`): the clone's predictions are fi's with the receivers' key
/// accesses proven at their slots.
pub(super) fn clones(g: &G, funcs: &mut FxHashMap<DeclId, FuncPred>, out: &mut Vec<HintClone>, lib: &std::collections::BTreeSet<DeclId>) -> BudgetStats {
    let mut stats = BudgetStats {
        rcon_insts_budget: budget(),
        contract_two_insts_budget: two_cfg("TSN_V2_CONTRACT_TWO_BUDGET", "contract_two_budget", 4000),
        ..Default::default()
    };
    if contract::mode() != 1 {
        return stats;
    }
    generic_contracts(g, funcs, out, &mut stats);
    let (m_this, m_param) = mode();
    if !(m_this || m_param) {
        return stats;
    }
    let owners = if m_this { literal_owners(g) } else { FxHashMap::default() };
    let mut picked: Vec<(u32, usize, usize, BTreeMap<ValId, IPred>, Vec<RconRecv>, bool)> = Vec::new();
    for (fi, f) in g.funcs.iter().enumerate() {
        let fi = fi as u32;
        // (lib's functions: our runtime's code is shared by every program, a clone of it is code every program carries)
        if lib.contains(&f.id) || f.is_init || f.rest || is_gen(f) || !matches!(f.kind, FnKind::Normal | FnKind::Method | FnKind::Arrow) || g.cls.init.contains_key(&fi) {
            continue;
        }
        let Some(p) = funcs.get(&f.id) else { continue };
        if p.hint.is_some() || p.dead_fn || p.rcon.is_some() {
            continue;
        }
        let n: usize = f.blocks.iter().map(|b| b.insts.len()).sum();
        let heat = contract::heat(g, fi);
        if n > MAX_INSTS || heat == crate::heat::Heat::Cold {
            continue;
        }
        // (hot: a loop calls the function, at most two calls away; its accesses count 4 times a warm function's)
        let hot = heat == crate::heat::Heat::Hot;
        // (`contract_two_warm=0`: a warm function's accesses outside its own loops do not count, as before 12-10)
        let warm0 = two_cfg("TSN_V2_CONTRACT_TWO_WARM", "contract_two_warm", 1) != 0;
        let mut cand = Cand { recv: Vec::new() };
        // `this` of an object-literal method (a class method has its own contract: predict_contract.rs)
        if m_this
            && f.kind != FnKind::Arrow
            && !g.cls.method_class.contains_key(&fi)
            && p.contract.is_none()
            && let Some(Some(keys)) = owners.get(&f.id)
            && lit_keys_ok(keys)
        {
            let this: FxHashSet<ValId> = contract::this_vals(f);
            if !this.is_empty() {
                // (a literal's objects have its key count as inline capacity: tsn2_lit_hc)
                cand.recv.push((THIS, keys.clone(), this, keys.len().min(contract::CAP_MAX)));
            }
        }
        // `this` of a class method the §11 contract refused (its name read as a value or written somewhere, a class whose
        // prototype other objects inherit): the class chain's layout, checked like a parameter's (any other `this` runs the
        // generic body; no method calls are resolved)
        if m_this
            && cand.recv.is_empty()
            && p.contract.is_none()
            && let Some(&c) = g.cls.method_class.get(&fi)
            && let Some(keys) = contract::layout_of(g, c)
        {
            let keys: Vec<String> = keys.into_iter().take_while(|k| !k.starts_with(['\u{1}', '\u{2}'])).collect();
            let this: FxHashSet<ValId> = contract::this_vals(f);
            if !keys.is_empty() && !this.is_empty() {
                // (the constructors' capacity is the layout's length + 1: predict_contract.rs `need`)
                let cap = (keys.len() + 1).min(contract::CAP_MAX);
                cand.recv.push((THIS, keys, this, cap));
            }
        }
        if m_param {
            for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
                let Op::Param(k) = i.op else { continue };
                if p.sig.params.get(k as usize) != Some(&Rep::V) {
                    continue;
                }
                let Some(a) = g.vals[fi as usize].get(i.dst as usize) else { continue };
                if let Some((keys, cap)) = param_layout(g, a) {
                    cand.recv.push((k, keys, [i.dst].into_iter().collect(), cap));
                }
            }
        }
        if cand.recv.is_empty() {
            continue;
        }
        let depth = super::hot::loop_depth(f);
        let mut insts = p.insts.clone();
        let mut recv: Vec<RconRecv> = Vec::new();
        let mut weight = 0usize;
        let mut nacc = 0usize;
        for (at, keys, vals, cap) in &cand.recv {
            let mut used = 0usize;
            let mut wr: FxHashSet<usize> = FxHashSet::default();
            let mut acc: Vec<(ValId, u32)> = Vec::new();
            for (bi, b) in f.blocks.iter().enumerate() {
                let d = depth.get(bi).copied().unwrap_or(0).min(3);
                let w = if d == 0 && !hot && !warm0 { 0 } else { (1usize << (2 * d)) * if hot { 4 } else { 1 } };
                for i in &b.insts {
                    let (o, k, set) = match &i.op {
                        Op::GetProp(o, k) => (*o, k, false),
                        Op::SetProp(o, k, _) => (*o, k, true),
                        _ => continue,
                    };
                    if !vals.contains(&o) {
                        continue;
                    }
                    let Some(s) = keys.iter().position(|x| x == k) else { continue };
                    // (slot s+1 < every capacity: the entry check asks for more inline slots than the keys it checks, so
                    // a key added later never moves them out of line)
                    if s + 1 >= *cap {
                        continue;
                    }
                    // already proven (a sealed literal's slot, a contract's slot): nothing to gain
                    if matches!(p.insts.get(&i.dst), Some(IPred::Slot(..) | IPred::InstSlot(_, _, true) | IPred::SrField(_))) {
                        continue;
                    }
                    acc.push((i.dst, s as u32));
                    used = used.max(s + 1);
                    if set {
                        wr.insert(s);
                    }
                    weight += w;
                    nacc += 1;
                }
            }
            if acc.is_empty() {
                continue;
            }
            for (v, s) in acc {
                insts.insert(v, IPred::InstSlot(f.id, s, true));
            }
            recv.push(RconRecv { at: *at, keys: keys[..used].to_vec(), writes: (0..used).map(|s| wr.contains(&s)).collect(), methods: Vec::new() });
        }
        // (rcon_min counts accesses of a hot function outside loops: the same number for a warm one)
        let ok = !recv.is_empty() && weight >= min_weight() * if hot { 4 } else { 1 } && nacc >= 2;
        if why_on() {
            eprintln!("rcon {}: {} (weight {weight}, {nacc} accesses, {n} instructions; {})", f.name, if ok { "candidate" } else { "no" }, recv.iter().map(|r| format!("{}:{}", if r.at == THIS { "this".to_string() } else { format!("p{}", r.at) }, r.keys.len())).collect::<Vec<_>>().join(" "));
        }
        if ok && !lib_ok() && lib_fn(f) {
            if why_on() {
                eprintln!("rcon {}: lib", f.name);
            }
        } else if ok {
            picked.push((fi, weight, n, insts, recv, hot));
        }
    }
    // the program's budget of cloned instructions: the most weight per instruction first (a large function whose gain is a
    // few accesses is not worth its copy; pi's .text)
    picked.sort_by(|a, b| (b.1 * a.2).cmp(&(a.1 * b.2)).then(a.0.cmp(&b.0)));
    let mut spent = 0usize;
    let rcon_cap = budget();
    for (fi, weight, n, insts, recv, _) in picked {
        let f = &g.funcs[fi as usize];
        if spent + n > rcon_cap {
            if why_on() {
                eprintln!("rcon {}: over the budget ({spent} + {n} instructions, weight {weight})", f.name);
            }
            stats.rcon_dropped += 1;
            if stats.rcon_dropped_fns.len() < 12 {
                stats.rcon_dropped_fns.push(f.name.clone());
            }
            continue;
        }
        spent += n;
        stats.rcon_clones += 1;
        if why_on() {
            eprintln!("rcon {}: clone", f.name);
        }
        let p = &funcs[&f.id];
        let mut h = crate::driver::Fnv::new();
        h.field(&f.id.0.to_le_bytes()).field(b"rcon-clone");
        let id = DeclId(u64::from_str_radix(&h.hex()[..16], 16).unwrap_or(0));
        let mut cp = p.clone();
        cp.insts = insts;
        cp.rcon = None;
        let orig = funcs.get_mut(&f.id).unwrap();
        orig.rcon = Some(Rcon { id, recv, count: count(), trusted: false });
        out.push(HintClone { orig: f.id, id, pred: cp });
    }
    stats.rcon_insts_used = spent;
    stats
}

/// The §11 `this` contracts with a generic fallback (2026-12-09): a function whose contract applies gets its contract
/// body as a clone (no check of its own: OnFail::Generic), and its own body becomes the generic one (predicted without the
/// contract, `FuncPred::ctr_generic`; the contract keeps only what MIR inlining reads, `noinl`). Its entry checks the
/// contract (layout, methods) and calls the clone; a `this` that fails runs the generic body (cold). A function that already
/// has a hinted clone gets only the generic body.
fn generic_contracts(g: &G, funcs: &mut FxHashMap<DeclId, FuncPred>, out: &mut Vec<HintClone>, stats: &mut BudgetStats) {
    let all = setting("TSN_V2_CONTRACT_TWO", "contract_two").as_deref() == Some("all");
    let why = std::env::var("TSN_V2_CONTRACT_TWO_WHY").is_ok_and(|v| v == "1");
    // two bodies (contract body + cold generic body) by benefit density, within a budget (2026-12-09): the benefit is
    // what the contract proves (the values whose prediction differs from the generic body's: fixed-slot accesses, direct
    // calls), each weighted by its loop depth (4^depth, at most 3), in functions that are not cold (heat::func); a hot
    // function's (a loop calls it, or its hint) count 4 times. Densest first (benefit / MIR size, at least
    // contract_two_dens percent) until contract_two_budget MIR instructions; a hinted hot function always. Every other
    // function gets the generic body alone.
    let mut cand: Vec<(u32, usize, usize, bool, bool)> = Vec::new(); // (fi, size, weight, hinted, hot)
    for (fi, f) in g.funcs.iter().enumerate() {
        let Some(p) = funcs.get(&f.id) else { continue };
        let Some(generic) = p.ctr_generic.as_ref() else { continue };
        let heat = contract::heat(g, fi as u32);
        if !lib_ok() && lib_fn(f) {
            if why {
                eprintln!("v2 two: {} size={} generic only: lib", f.name, contract::size(f));
            }
            continue;
        }
        if p.hint.is_some() || heat == crate::heat::Heat::Cold {
            if why {
                eprintln!("v2 two: {} size={} generic only: {}", f.name, contract::size(f), if p.hint.is_some() { "has a hinted clone" } else { "cold" });
            }
            continue;
        }
        // (a warm function — no loop calls it — counts its accesses inside its own loops: Tokenizer.parse's loop calling
        // the state methods; htmlparser2 1.226 without it)
        let hot = heat == crate::heat::Heat::Hot;
        // (`contract_two_warm=0`: a warm function's accesses outside its own loops do not count, as before 12-10)
        let warm0 = two_cfg("TSN_V2_CONTRACT_TWO_WARM", "contract_two_warm", 1) != 0;
        let depth = super::hot::loop_depth(f);
        // per call: the accesses the contract proves, each 4^(its loop depth, at most 3)
        let gains: Vec<u32> = f
            .blocks
            .iter()
            .zip(&depth)
            .flat_map(|(b, &d)| b.insts.iter().map(move |i| (i.dst, d)))
            .filter(|(v, _)| p.insts.get(v).is_some_and(|x| generic.insts.get(v) != Some(x)))
            .map(|(_, d)| d)
            .collect();
        let per_call: usize = gains.iter().map(|&d| if d == 0 && !hot && !warm0 { 0 } else { 4usize.pow(d.min(3)) }).sum();
        // its own loops: a proven access inside a loop of the function runs on every turn of that loop, as a hot function's
        // body does on every call from its caller's loop (Tokenizer.parse: no loop calls it, its own loop runs per character)
        let own_loop = gains.iter().any(|&d| d > 0);
        // (the entry's check and its call of the contract body cost about what two or three proven accesses save: a
        // function that gains less per call is slower with two bodies — lru-cache's #isBackgroundFetch, one access, called
        // on every get: 4% of the workload; `contract_two_min`, default 2 since R16: yaml's two-access lexer methods charAt / peek /
        // hasChars, 0.94 with them, lru-cache unchanged once the entry reads private names lazily)
        if per_call < two_cfg("TSN_V2_CONTRACT_TWO_MIN", "contract_two_min", 2) {
            if why {
                eprintln!("v2 two: {} size={} generic only: gains {per_call} per call ({heat:?})", f.name, contract::size(f));
            }
            continue;
        }
        let w = per_call * if hot { 4 } else { 1 };
        let hinted = crate::heat::hinted(f.id) == Some(crate::heat::Heat::Hot);
        cand.push((fi as u32, contract::size(f), w, hinted, hot || own_loop && two_cfg("TSN_V2_CONTRACT_TWO_OWNLOOP", "contract_two_ownloop", 1) != 0));
    }
    // (densest first; a hot function's accesses count 4 times a warm one's — the body of a function a loop calls runs about
    // as often as a loop body of a function that is merely repeated, i.e. further than two calls from a loop: lru-cache's
    // #get behind the workload's wrapper, Tokenizer.parse's own loop; ties by id, so the choice does not depend on the order
    // of the functions)
    // The budget goes to the hot ones first (a loop calls them, or they gain inside their own loops: `hot` below), densest
    // first within each group: by density alone a large hot function sat at the budget's edge, behind warm ones that run once
    // per call of the workload, and fell out when the program changed (htmlparser2's Tokenizer.parse, 232 instructions:
    // 606 -> 721 ms after 411219f8d; `contract_two_ownloop=0`: own loops do not make a function hot; `contract_two_tier=0`:
    // density alone, as before 12-10 19:30Z)
    let tier = two_cfg("TSN_V2_CONTRACT_TWO_TIER", "contract_two_tier", 1) != 0;
    cand.sort_by(|a, b| (tier && b.4).cmp(&(tier && a.4)).then((b.2 * a.1).cmp(&(a.2 * b.1))).then(g.funcs[a.0 as usize].id.cmp(&g.funcs[b.0 as usize].id)));
    let dens = two_cfg("TSN_V2_CONTRACT_TWO_DENS", "contract_two_dens", 5);
    // (4000 / rcon 700 without lib's functions, 12-10 R16: pi's .text +97 KB over the throwing contracts; of the 12 library
    // workloads only htmlparser2 needs more than 2100 (3953: 3500 leaves out handlers it runs per token, 1.13))
    let cap = two_cfg("TSN_V2_CONTRACT_TWO_BUDGET", "contract_two_budget", 4000);
    let mut left = cap;
    let mut two: FxHashSet<u32> = FxHashSet::default();
    for &(fi, n, w, hinted, hot) in &cand {
        let dense_enough = w * 100 >= dens * n;
        let take = all || hinted || (dense_enough && n <= left);
        if take {
            two.insert(fi);
            stats.contract_two_clones += 1;
            if !all && !hinted {
                left -= n;
            }
        } else if dense_enough && n > left {
            stats.contract_two_dropped += 1;
            if stats.contract_two_dropped_fns.len() < 12 {
                stats.contract_two_dropped_fns.push(g.funcs[fi as usize].name.clone());
            }
        }
        if why {
            eprintln!("v2 two: {} size={n} w={w} hot={hot} hinted={hinted} two={take} lib={} provable={:?}", g.funcs[fi as usize].name, lib_fn(&g.funcs[fi as usize]), contract::provable(g, fi));
        }
    }
    stats.contract_two_insts_used = cap - left;
    for (fi, f) in g.funcs.iter().enumerate() {
        let Some(p) = funcs.get_mut(&f.id) else { continue };
        let Some(generic) = p.ctr_generic.take() else { continue };
        let Some(c) = p.contract.clone() else { continue };
        let clone = two.contains(&(fi as u32)).then(|| {
            let mut cp = p.clone();
            if let Some(cc) = cp.contract.as_mut() {
                cc.on_fail = contract::OnFail::Generic;
            }
            cp
        });
        // the generic body: predicted without the contract (predict.rs `func_pred`, generic), with what `finish` set on this one
        let mut gp = *generic;
        gp.hint = p.hint.take();
        gp.check = p.check;
        gp.dead_fn = p.dead_fn;
        gp.traps = std::mem::take(&mut p.traps);
        gp.dead_blocks = std::mem::take(&mut p.dead_blocks);
        gp.nothrow_calls = std::mem::take(&mut p.nothrow_calls);
        gp.local_mods = std::mem::take(&mut p.local_mods);
        gp.const_mods = std::mem::take(&mut p.const_mods);
        *p = gp;
        p.contract = Some(contract::Contract { keys: Vec::new(), methods: Vec::new(), writes: Vec::new(), trusted: Vec::new(), apply: false, ..c.clone() });
        let Some(cp) = clone else { continue };
        let mut h = crate::driver::Fnv::new();
        h.field(&f.id.0.to_le_bytes()).field(b"contract-clone");
        let id = DeclId(u64::from_str_radix(&h.hex()[..16], 16).unwrap_or(0));
        p.rcon = Some(Rcon { id, recv: vec![RconRecv { at: THIS, keys: c.keys.clone(), writes: c.writes.clone(), methods: c.methods.clone() }], count: count(), trusted: true });
        out.push(HintClone { orig: f.id, id, pred: cp });
    }
}
