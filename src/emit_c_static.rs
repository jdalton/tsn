//! Emission of static modules' bindings (src/modeval.rs, docs/design-v2-ir.md §10.2).
//! - Build-time constants (numbers, booleans, undefined, null) are the C initializers of the module variables and cells.
//! - Cells the module's closures capture are `static TsnV mc_<init>_<n>` in the module's unit (.data: the collector scans
//!   .data / .bss conservatively at every collection, tsn2_gc_impl.h tsn2_scan_statics, so a heap value stored into one
//!   later is seen without a barrier; tsn2_wb ignores addresses outside the heap).
//! - Strings, BigInts and function objects are made by the runtime at startup, before any module init, by the module's
//!   `si_<init>()` (called from its unit's `ti_` / main's prelude): the replacement point for §10.3's static strings and
//!   static function objects. A closure is made once and copied to every variable / cell holding it.
use super::super::hir::DeclId;
use super::super::lir::LTy;
use super::super::modeval::{c_const, c_double, needs_startup, obj_name, Image, ObjImg, SVal};
use super::{c_str, ename, f_ctor, gname, intern_expr, nmname};
use std::collections::{BTreeMap, BTreeSet};
use std::fmt::Write;

/// Declaration tail of module variable `d` of C type `t`: ` = <init>` when it has a constant value.
pub fn init_tail(img: &Image, d: DeclId, t: LTy) -> String {
    img.c_init(d, t).map(|e| format!(" = {e}")).unwrap_or_default()
}

/// The module variable has a static value: its C initializer or a store by its module's `si_` (which may run before
/// the `ti_` of the unit defining the variable), so no startup store of undefined.
pub fn has_init(img: &Image, d: DeclId) -> bool {
    img.vars.contains_key(&d)
}

fn cell_name(init: DeclId, n: u32) -> String {
    format!("mc_{:016x}_{n}", init.0)
}
fn si_name(init: DeclId) -> String {
    format!("si_{:016x}", init.0)
}

/// The static inits whose module needs a startup function (sorted): a value the runtime makes, or an object literal
/// (its class is set at startup).
pub fn with_startup(img: &Image) -> Vec<DeclId> {
    img.by_init.keys().copied().filter(|i| !reach(img, *i).is_empty()).collect()
}

/// The call of init `init`'s startup function (in a `ti_` / main).
pub fn call(init: DeclId) -> String {
    format!("  {}();\n", si_name(init))
}

/// What init `init`'s module variables reach of its build-time heap: (cells, objects, arrays, closures).
#[derive(Default)]
struct Reach {
    cells: BTreeSet<u32>,
    objs: BTreeSet<u32>,
    arrs: BTreeSet<u32>,
    closures: BTreeMap<u32, (DeclId, Vec<u32>)>,
    startup: bool,
}
impl Reach {
    fn is_empty(&self) -> bool {
        self.objs.is_empty() && !self.startup
    }
}

fn reach(img: &Image, init: DeclId) -> Reach {
    let mut r = Reach::default();
    let Some(vars) = img.by_init.get(&init) else { return r };
    let mut work: Vec<&SVal> = vars.iter().filter_map(|d| img.vars.get(d)).collect();
    // class operations are replayed whole (they define the classes the values reach)
    let ops = img.class_ops.get(&init).map(|v| v.as_slice()).unwrap_or(&[]);
    r.startup |= !ops.is_empty();
    work.extend(ops.iter().flat_map(|(_, a)| a.iter()));
    while let Some(v) = work.pop() {
        r.startup |= needs_startup(v);
        match v {
            SVal::Closure(f, i, n, cs) if *i == init => {
                if r.closures.insert(*n, (*f, cs.clone())).is_none() {
                    for &c in cs {
                        if r.cells.insert(c) {
                            work.extend(img.cells.get(&(init, c)));
                        }
                    }
                }
            }
            SVal::Obj(i, n) if *i == init => {
                if r.objs.insert(*n) {
                    work.extend(img.objs.get(&(init, *n)).map(|o| o.vals.iter()).into_iter().flatten());
                }
            }
            SVal::Arr(i, n) if *i == init => {
                if r.arrs.insert(*n) {
                    work.extend(img.arrs.get(&(init, *n)).into_iter().flatten());
                }
            }
            _ => {}
        }
    }
    r
}

/// a made-at-startup value's holder (closures, arrays): `static TsnV mv_<init>_<n>`
fn made_name(init: DeclId, n: u32) -> String {
    format!("mv_{:016x}_{n}", init.0)
}

/// A value as a C expression at startup (after the closures and arrays were made into their mv_ holders).
fn startup_expr(v: &SVal) -> String {
    match v {
        SVal::Str(s) => format!("tsn2_sv({})", intern_expr(s)),
        SVal::BigInt(s) => format!("tsn2_big_lit({}, {})", c_str(s), s.len()),
        SVal::Func(f) => format!("tsn2_funcobj(&fo_{:016x}, {}, {}, {})", f.0, ename(*f), f_ctor(*f), nmname(*f)),
        SVal::Closure(_, i, n, _) | SVal::Arr(i, n) => made_name(*i, *n),
        SVal::Proto(i, n) => format!("tsn2_get({}, tsn2_k_prototype, &ic_)", made_name(*i, *n)),
        v => c_const(v, LTy::V).unwrap_or_else(|| "TSN2_UNDEF".into()),
    }
}

/// The cells, object literals and the startup function of static init `init` (empty when it needs none): C text to put
/// before the `ti_` / `main` calling it. Names the module variables it sets (`g_`), so split emission declares them.
///
/// Object literals are static data: `{ header, class, slots }` with the GC block header a heap object has (never read:
/// the object is outside the heap), the class set at startup to `tsn2_lit_hc` of its keys (the class tsn2_new_obj gives
/// the same literal), constant slots initialized in place. Arrays are still made by the runtime (tsn2_new_arr) at
/// startup: their element storage is private to rt/tsn2_arr.h (replacement point).
pub fn module_fn(img: &Image, init: DeclId) -> String {
    let r = reach(img, init);
    if r.is_empty() {
        return String::new();
    }
    let Some(vars) = img.by_init.get(&init) else { return String::new() };
    let mut o = String::new();
    for &c in &r.cells {
        let tail = img.cells.get(&(init, c)).and_then(|v| c_const(v, LTy::V)).map(|e| format!(" = {e}")).unwrap_or_default();
        let _ = writeln!(o, "static TsnV {}{tail};", cell_name(init, c));
    }
    for &n in r.closures.keys().chain(r.arrs.iter()) {
        let _ = writeln!(o, "static TsnV {};", made_name(init, n));
    }
    // objects: declared by obj_decls (before the module variables pointing at them), defined here
    for &n in &r.objs {
        let Some(ob) = img.objs.get(&(init, n)) else { continue };
        let mut slots: Vec<String> = vec!["0".into(); cap(ob)];
        for (k, v) in ob.keys.iter().zip(&ob.vals) {
            slots[slot(ob, k)] = c_const(v, LTy::V).unwrap_or_else(|| "0".into());
        }
        let nm = obj_name(init, n);
        let _ = writeln!(o, "static struct t{nm} {nm} = {{ {{ {}, TSN2_GK_OBJ, 0, 0 }}, NULL, {{ {} }} }};", cap(ob) + 1, slots.join(", "));
    }
    let _ = writeln!(o, "static {}void {}(void) {{", super::split::INIT_SEC, si_name(init));
    // 1. object classes (one lookup per distinct key list)
    let mut hcs: BTreeMap<String, String> = BTreeMap::new();
    for &n in &r.objs {
        let Some(ob) = img.objs.get(&(init, n)) else { continue };
        // the class the init's LIR would give it: the predicted shape's (lir_opt.rs NewLit), else tsn2_new_obj's
        let (ks, mk): (&[String], String) = match &ob.shape {
            Some(sh) => (sh.keys.as_slice(), format!("tsn2p_shape_hc({}, ", sh.cap)),
            None => (ob.keys.as_slice(), "tsn2_lit_hc(".into()),
        };
        let id = format!("{mk}{}", ks.join("\u{1}"));
        let h = match hcs.get(&id) {
            Some(h) => h.clone(),
            None => {
                let h = format!("h{}", hcs.len());
                let keys: Vec<String> = ks.iter().map(|k| intern_expr(k)).collect();
                let arr = if keys.is_empty() { "NULL".to_string() } else { format!("(TsnStr2 *[]){{{}}}", keys.join(", ")) };
                let _ = writeln!(o, "  TsnHC2 *{h} = {mk}{}, {arr});", keys.len());
                hcs.insert(id, h.clone());
                h
            }
        };
        let _ = writeln!(o, "  {}.hc = {h};", obj_name(init, n));
    }
    // 2. closures (their cells are static data), then arrays, innermost first (an array's elements are made before it)
    for (&n, (f, cs)) in &r.closures {
        let env = if cs.is_empty() { "0, NULL".to_string() } else { format!("{}, (TsnV *const[]){{{}}}", cs.len(), cs.iter().map(|&c| format!("&{}", cell_name(init, c))).collect::<Vec<_>>().join(", ")) };
        let _ = writeln!(o, "  {} = tsn2_closure_u({}, {}, {}, {env});", made_name(init, n), ename(*f), f_ctor(*f), nmname(*f));
    }
    let mut done: BTreeSet<u32> = BTreeSet::new();
    for &n in &r.arrs {
        arr_post(img, init, n, &mut done, &mut o);
    }
    // 3. the class operations, in evaluation order, through the runtime entries the init would have called
    if let Some(ops) = img.class_ops.get(&init) {
        o.push_str("  TsnIC2 ic_ = {0}; (void)ic_;\n");
        for (op, args) in ops {
            let a: Vec<String> = args.iter().map(startup_expr).collect();
            let _ = writeln!(o, "  {}({});", op.rt(), a.join(", "));
        }
    }
    // 4. the holders of values made at startup: module variables, cells, object slots
    for d in vars {
        if let Some(v) = img.vars.get(d).filter(|v| needs_startup(v)) {
            let _ = writeln!(o, "  {} = {};", gname(*d), startup_expr(v));
        }
    }
    for &c in &r.cells {
        if let Some(v) = img.cells.get(&(init, c)).filter(|v| needs_startup(v)) {
            let _ = writeln!(o, "  {} = {};", cell_name(init, c), startup_expr(v));
        }
    }
    for &n in &r.objs {
        let Some(ob) = img.objs.get(&(init, n)) else { continue };
        for (k, v) in ob.keys.iter().zip(&ob.vals) {
            if needs_startup(v) {
                let _ = writeln!(o, "  {}.s[{}] = {};", obj_name(init, n), slot(ob, k), startup_expr(v));
            }
        }
    }
    o.push_str("}\n");
    o
}

fn cap(ob: &ObjImg) -> usize {
    match &ob.shape {
        Some(sh) => sh.cap as usize,
        None if ob.keys.is_empty() => 4,
        None => ob.keys.len(),
    }
}

/// the slot of key `k` (the predicted shape's position, else the literal's)
fn slot(ob: &ObjImg, k: &String) -> usize {
    let ks = ob.shape.as_ref().map_or(&ob.keys, |sh| &sh.keys);
    ks.iter().position(|x| x == k).unwrap_or(0)
}

/// The declarations of static init `init`'s object literals: before the module variables (whose C initializers may
/// point at them) and before each other's definitions.
pub fn obj_decls(img: &Image, init: DeclId) -> String {
    let mut o = String::new();
    for n in reach(img, init).objs {
        let Some(ob) = img.objs.get(&(init, n)) else { continue };
        let nm = obj_name(init, n);
        let _ = writeln!(o, "struct t{nm} {{ TsnGcHdr2 h; TsnHC2 *hc; TsnV s[{}]; }}; static struct t{nm} {nm};", cap(ob));
    }
    o
}

/// array `n` of init `init` made by the runtime after the arrays it contains
fn arr_post(img: &Image, init: DeclId, n: u32, done: &mut BTreeSet<u32>, o: &mut String) {
    if !done.insert(n) {
        return;
    }
    let Some(vs) = img.arrs.get(&(init, n)) else { return };
    for v in vs {
        if let SVal::Arr(i, m) = v
            && *i == init
        {
            arr_post(img, init, *m, done, o);
        }
    }
    // in double storage when the init's LIR made it so (IPred::NewArrF64, lir_opt.rs NewArrF)
    if img.arrs_f64.contains(&(init, n)) {
        let els: Vec<String> = vs.iter().map(|v| if let SVal::Num(x) = v { c_double(*x) } else { "0".into() }).collect();
        let arg = if els.is_empty() { "NULL".to_string() } else { format!("(const double[]){{{}}}", els.join(", ")) };
        let _ = writeln!(o, "  {} = tsn2p_new_arr_f64({}, {arg});", made_name(init, n), els.len());
        return;
    }
    let els: Vec<String> = vs.iter().map(startup_expr).collect();
    let arg = if els.is_empty() { "NULL".to_string() } else { format!("(TsnV[]){{{}}}", els.join(", ")) };
    let _ = writeln!(o, "  {} = tsn2_new_arr({}, {arg});", made_name(init, n), els.len());
}
