//! Types as facts (docs/design-v2-ir.md §3.6): an experiment behind `TSN_V2_TYPES` (default off: no check point is made, the
//! generated C is the same as without this file).
//!
//! A check point (`TChk`) says what a value is by its TypeScript type. HIR makes them (hir_types.rs, the only part that
//! reads the checker); MIR carries them as `Op::TypeChk`.
//! - Debug builds find type lies, early and precisely: every point is checked, proven or not, object types by their fields
//!   too, and the value passes through (the generated code relies on nothing). `debug`: a mismatch throws a TypeError.
//!   `report` (or `count`): it is recorded (rt/tsn2_types.h) and the program goes on.
//! - Release builds use the primitive types' facts. `on`: a point is checked unless proven, a mismatch throws, and what
//!   follows is compiled for the type. `trust`: no check at all (measurement: a type lie is undefined behaviour).
use super::mir::{self, Op};
use super::predict::{IPred, Predictions, P_BIG, P_BOOL, P_NULL, P_NUM, P_STR, P_UNDEF};
use rustc_hash::{FxHashMap, FxHashSet};
use std::sync::OnceLock;
use tsrs_ast::SourceFile;
use tsrs_core::{P, Tristate};

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Mode {
    Off,
    Report,
    Debug,
    On,
    Trust,
    /// statistics only: what the receivers of the property operations are by their types (`RECV`), at build time
    /// (`TSN_V2_TYPES_STATS`) and by executions (the program writes them to `TSN2_TYPES_OUT` at exit)
    Stat,
}

impl Mode {
    /// the value passes through the point, which looks at everything the type says
    pub fn debug(self) -> bool {
        matches!(self, Mode::Report | Mode::Debug | Mode::Stat)
    }
    /// a mismatch throws
    pub fn throws(self) -> bool {
        matches!(self, Mode::Debug | Mode::On)
    }
}

pub fn mode() -> Mode {
    static M: OnceLock<Mode> = OnceLock::new();
    *M.get_or_init(|| match std::env::var("TSN_V2_TYPES").as_deref() {
        Err(_) | Ok("" | "off" | "resolve") => Mode::Off,
        Ok("count" | "report") => Mode::Report,
        Ok("debug") => Mode::Debug,
        Ok("on" | "known") => Mode::On,
        Ok("trust") => Mode::Trust,
        Ok("stat") => Mode::Stat,
        Ok(x) => {
            eprintln!("error TSN2V2: TSN_V2_TYPES={x}: off, report, debug, on, known, trust or stat");
            std::process::exit(1);
        }
    })
}

/// `TSN_V2_TYPES=known`: `on`, but a value the solve knows nothing about is not checked either (it may come from a .d.ts).
pub fn known_only() -> bool {
    static M: OnceLock<bool> = OnceLock::new();
    *M.get_or_init(|| std::env::var("TSN_V2_TYPES").is_ok_and(|v| v == "known"))
}

/// Where the checked value comes from (the categories the experiment measures one by one: `TSN_V2_TYPES_KINDS`, a comma list
/// of these names; all when unset).
#[derive(Clone, Copy, PartialEq, Eq, Debug, Hash, PartialOrd, Ord)]
pub enum Kind {
    /// a parameter with a type annotation
    Param,
    /// a parameter whose type comes from its context (a callback)
    Ctx,
    /// the result of a call
    Call,
    /// the value of an `await`
    Await,
    /// a property read, and object patterns
    Prop,
    /// an element read, and array patterns
    Elem,
    /// a for-of variable
    Iter,
    /// a variable captured by a closure
    Cap,
    /// a module variable, a declared global
    Mod,
    /// after `x as T`, and an untyped value given to an annotated variable
    As,
    /// after `x!`
    NonNull,
    /// `Mode::Stat`
    Recv,
    /// an assumption point of TSN_V2_OPT=assume (src/assume.rs): `at` its key, `desc` the assumption
    Assume,
    /// a read of a class field declared `number` (hir_types.rs `field_num`; release, whatever the mode: §11.2)
    Field,
    /// a `return` value of a function whose return type is annotated with primitive types (hir_types.rs `ret_chk`; release,
    /// whatever the mode: docs/REPORT-v2int.md)
    Ret,
    /// an element read `o.f[i]` of a class field declared `string[]` (hir_types.rs `elem_hint`; release, whatever the mode):
    /// no fact and no check — the value passes through as it is (IPred::TyPass). Only the lowering of a `.length` read of it
    /// looks: the string's length inline, anything else through the generic read (lir.rs, tsn2p_slen)
    Hint,
}

/// `Mode::Stat`: the receiver is an instance of a class of the program, `this` in one of its methods, an interface or object type, …
pub const RECV: [&str; 15] = ["class", "this", "interface", "array", "dts", "primitive", "function", "module", "union", "intersection", "generic", "any", "js", "lib", "this-other"];

/// the kinds of `TSN_V2_TYPES_KINDS`
fn listed() -> &'static Option<Vec<String>> {
    static K: OnceLock<Option<Vec<String>>> = OnceLock::new();
    K.get_or_init(|| std::env::var("TSN_V2_TYPES_KINDS").ok().filter(|s| !s.is_empty()).map(|s| s.split(',').map(str::to_string).collect()))
}

impl Kind {
    pub fn name(self) -> &'static str {
        match self {
            Kind::Param => "param",
            Kind::Ctx => "ctx",
            Kind::Call => "call",
            Kind::Await => "await",
            Kind::Prop => "prop",
            Kind::Elem => "elem",
            Kind::Iter => "iter",
            Kind::Cap => "cap",
            Kind::Mod => "mod",
            Kind::As => "as",
            Kind::NonNull => "nonnull",
            Kind::Recv => "recv",
            Kind::Assume => "assume",
            Kind::Field => "field",
            Kind::Ret => "ret",
            Kind::Hint => "hint",
        }
    }
    pub fn selected(self) -> bool {
        listed().as_ref().is_none_or(|l| l.iter().any(|k| k == self.name()))
    }
    /// Release builds do not trust the types of `x as T`, `x!` and element reads (TypeScript does not check them): like what a
    /// .d.ts describes. (Named in TSN_V2_TYPES_KINDS: trusted, for measurements.)
    pub fn distrusted(self) -> bool {
        matches!(self, Kind::As | Kind::NonNull | Kind::Elem) && listed().as_ref().is_none_or(|l| !l.iter().any(|k| k == self.name()))
    }
}

/// A check point.
#[derive(Clone, PartialEq, Debug)]
pub struct TChk {
    /// the kinds (predict.rs P_* bits) the value has by its type; 0: the type is not made of primitive ones; release builds:
    /// the point only marks a value that a .d.ts describes (AV::ext)
    pub tf: u8,
    pub kind: Kind,
    pub mode: Mode,
    /// `known_only`
    pub known: bool,
    /// source offset (error location)
    pub off: u32,
    /// debug builds: `file:line:col`, the type as rt/tsn2_types.h reads it, and as TypeScript writes it
    pub at: String,
    pub desc: String,
    pub exp: String,
    /// `Kind::Field`: the declaring class's constructor (DeclId) and the key; the solve uses the point only when that
    /// constructor initializes the key first (predict_class.rs `field_ok`)
    pub field: Option<(u64, String)>,
}

impl TChk {
    /// what the records name the point by
    pub fn label(&self) -> String {
        format!("{} {} {} {}", self.kind.name(), if self.tf != 0 { tf_name(self.tf) } else { "object".into() }, self.at, self.exp)
    }
}

pub fn tf_name(tf: u8) -> String {
    let all = [(P_NUM, "number"), (P_BOOL, "boolean"), (P_STR, "string"), (P_BIG, "bigint"), (P_UNDEF, "undefined"), (P_NULL, "null")];
    all.iter().filter(|(b, _)| tf & b != 0).map(|x| x.1).collect::<Vec<_>>().join("|")
}

// ---------------------------------------------------------------------------------------------------------------------
// which files have type facts

static STRICT_NULL: OnceLock<bool> = OnceLock::new();

/// main.rs, every build: whether the project checks with strictNullChecks (without it `x: number` may hold null)
pub fn set_strict_null(on: bool) {
    let _ = STRICT_NULL.set(on);
}

/// Do declared `number` fields get their read check (hir_types.rs `field_num`; §11.2)? Contracts on (or count), the program
/// with strictNullChecks; `TSN_V2_CONTRACT_F64=off` (or `contract_f64=off` in TSN_V2_OPT) turns it off.
/// Return checks (`Kind::Ret`): `retchk=on` in TSN_V2_OPT (or TSN_V2_RETCHK=on) turns them on; only with strictNullChecks
pub fn ret_trust() -> bool {
    static M: OnceLock<bool> = OnceLock::new();
    *M.get_or_init(|| {
        let opt = std::env::var("TSN_V2_OPT").unwrap_or_default();
        let v = std::env::var("TSN_V2_RETCHK").ok().or_else(|| opt.split(',').find_map(|t| t.trim().strip_prefix("retchk=").map(str::to_string)));
        // (default off: a lie throws a TypeError where Node goes on; tests/v2 has programs that lie through `any` — docs/REPORT-v2int.md)
        v.as_deref() == Some("on")
    }) && STRICT_NULL.get().copied().unwrap_or(false)
}

/// `Kind::Hint` points (hir_types.rs `elem_hint`): on unless TSN_V2_ELEM_HINT=off (or `elemhint=off` in TSN_V2_OPT)
pub fn elem_hint() -> bool {
    static M: OnceLock<bool> = OnceLock::new();
    *M.get_or_init(|| {
        let opt = std::env::var("TSN_V2_OPT").unwrap_or_default();
        let v = std::env::var("TSN_V2_ELEM_HINT").ok().or_else(|| opt.split(',').find_map(|t| t.trim().strip_prefix("elemhint=").map(str::to_string)));
        v.as_deref() != Some("off")
    })
}

pub fn field_trust() -> bool {
    static M: OnceLock<bool> = OnceLock::new();
    *M.get_or_init(|| {
        let opt = std::env::var("TSN_V2_OPT").unwrap_or_default();
        let v = std::env::var("TSN_V2_CONTRACT_F64").ok().or_else(|| opt.split(',').find_map(|t| t.trim().strip_prefix("contract_f64=").map(str::to_string)));
        v.as_deref() != Some("off") && super::predict::contract::mode() != 0
    }) && STRICT_NULL.get().copied().unwrap_or(false)
}

/// The write side of the declared `number` fields (w-v2slot R5): slot kinds (rt/tsn2_kind.h, predict_class.rs
/// `num_fields`) and the check points of number-typed stores (hir_types.rs `field_store`). On with `field_trust`;
/// `TSN_V2_SLOT_KIND=off` (or `slot_kind=off` in TSN_V2_OPT) turns it off (the read checks alone, as before 12-09).
pub fn slot_kind() -> bool {
    static M: OnceLock<bool> = OnceLock::new();
    *M.get_or_init(|| {
        let opt = std::env::var("TSN_V2_OPT").unwrap_or_default();
        let v = std::env::var("TSN_V2_SLOT_KIND").ok().or_else(|| opt.split(',').find_map(|t| t.trim().strip_prefix("slot_kind=").map(str::to_string)));
        v.as_deref() != Some("off")
    }) && field_trust()
}

#[derive(Default)]
struct Distrust {
    all: bool,
    files: FxHashSet<String>,
}
static DISTRUST: OnceLock<Distrust> = OnceLock::new();

/// Before the build: which files' types are not trusted (the whole program without strictNullChecks, files with type errors:
/// only with TSN_NO_TYPECHECK, a program with errors is refused otherwise), and the configuration the facts are computed
/// under: the project's with noUncheckedIndexedAccess, so that everything inferred from an element read includes undefined.
pub fn prepare(program: &'static tsrs_compiler::Program, files: &[P<SourceFile>], strict_null: bool, config: &tsrs_tsoptions::ParsedCommandLine) -> Option<tsrs_tsoptions::ParsedCommandLine> {
    if mode() == Mode::Off {
        return None;
    }
    let mut d = Distrust { all: !strict_null, ..Default::default() };
    if strict_null && std::env::var_os("TSN_NO_TYPECHECK").is_some() {
        for &f in files.iter().filter(|f| has_types(**f)) {
            let ctx = tsrs_core::Context::default();
            let mut ds = program.get_syntactic_diagnostics(&ctx, Some(f));
            ds.extend(program.get_semantic_diagnostics(&ctx, Some(f)));
            if let Some(e) = ds.iter().find(|x| x.category() == tsrs_diagnostics::Category::Error) {
                if std::env::var_os("TSN_V2_STATS").is_some() {
                    eprintln!("v2 types: {} has type errors (first: TS{}): no type facts", f.file_name(), e.code());
                }
                d.files.insert(f.file_name().to_string());
            }
        }
    }
    let all = d.all;
    let _ = DISTRUST.set(d);
    if all {
        return None;
    }
    let mut o = (*config.compiler_options()?).clone();
    o.no_unchecked_indexed_access = Tristate::True;
    let mut c = config.with_file_names(config.file_names().to_vec());
    c.parsed_config.compiler_options = Some(P::new(o));
    Some(c)
}

fn has_types(f: P<SourceFile>) -> bool {
    !f.is_declaration_file() && !super::npm::is_js(f) && !super::nodelib::is_lib_file(f)
}

/// Do expressions of this file get check points?
pub fn file_on(f: P<SourceFile>) -> bool {
    mode() != Mode::Off && has_types(f) && DISTRUST.get().is_some_and(|d| !d.all && !d.files.contains(f.file_name()))
}

// ---------------------------------------------------------------------------------------------------------------------
// the checks the solve proved

/// Release builds: remove the proven checks (the value replaces the result), so that the code is the one without types; true
/// when any was (the predictions are then those of the program before).
pub fn may_drop_proven() -> bool {
    super::assume::mode() == super::assume::M::On
        || matches!(mode(), Mode::On | Mode::Trust)
        || std::env::var("TSN_V2_TYPES").is_ok_and(|v| v == "resolve")
}

pub fn drop_proven(funcs: &mut [mir::Func], preds: &Predictions) -> bool {
    if super::assume::mode() == super::assume::M::On && !matches!(mode(), Mode::On | Mode::Trust) {
        return super::assume::drop_proven(funcs, preds);
    }
    if !matches!(mode(), Mode::On | Mode::Trust) {
        // `TSN_V2_TYPES=resolve`, the control of the measurements: `off` with the solves that `on` adds
        return std::env::var("TSN_V2_TYPES").is_ok_and(|v| v == "resolve");
    }
    let mut any = false;
    for f in funcs.iter_mut() {
        let Some(p) = preds.funcs.get(&f.id) else { continue };
        let mut repl = FxHashMap::default();
        for b in &mut f.blocks {
            b.insts.retain(|i| match &i.op {
                Op::TypeChk(x, _) if matches!(p.insts.get(&i.dst), Some(IPred::TyProven | IPred::TyPass)) => {
                    repl.insert(i.dst, *x);
                    false
                }
                _ => true,
            });
        }
        if !repl.is_empty() {
            any = true;
            super::inline::replace_uses(f, &repl);
            if f.gk == super::hir::GenKind::None {
                super::inline::clear_unreachable(f);
            }
        }
    }
    any
}

// ---------------------------------------------------------------------------------------------------------------------
// the statistics of the experiment

/// `TSN_V2_TYPES_STATS=file` (appended to): one line per source check point: proven / dead (never runs) / open, its label; a point copied
/// by inlining is proven when every copy is. Release builds: before the proven checks are dropped. (pass: `AV::unchecked`)
pub fn report(funcs: &[mir::Func], preds: &Predictions) {
    let Some(path) = std::env::var_os("TSN_V2_TYPES_STATS") else { return };
    let mut pts: std::collections::BTreeMap<String, u8> = Default::default();
    for f in funcs {
        let p = preds.funcs.get(&f.id);
        for (bi, b) in f.blocks.iter().enumerate() {
            for (j, i) in b.insts.iter().enumerate() {
                let Op::TypeChk(_, c) = &i.op else { continue };
                let dead = p.is_some_and(|p| p.dead_fn || p.dead_blocks.contains(&(bi as u32)) || p.traps.get(&(bi as u32)).is_some_and(|&t| j as u32 >= t));
                if c.tf == 0 && c.kind != Kind::Recv {
                    continue; // (an object type, a mark: nothing to prove)
                }
                let st = if dead {
                    0
                } else if p.is_some_and(|p| p.insts.get(&i.dst) == Some(&IPred::TyProven)) {
                    1
                } else if p.is_some_and(|p| p.insts.get(&i.dst) == Some(&IPred::TyPass)) {
                    2
                } else {
                    3
                };
                let key = if c.kind == Kind::Recv {
                    format!("recv {} {:016x}:{}", c.desc, f.id.0, c.off)
                } else if c.at.is_empty() { format!("{} {} {:016x}:{}", c.kind.name(), tf_name(c.tf), f.id.0, c.off) } else { c.label() };
                let e = pts.entry(key).or_insert(0);
                *e = st.max(*e);
            }
        }
    }
    let text: String = pts.iter().map(|(k, s)| format!("{} {k}\n", ["dead", "proven", "pass", "open"][*s as usize])).collect();
    let mut o = std::fs::OpenOptions::new();
    if o.append(true).create(true).open(&path).and_then(|mut f| std::io::Write::write_all(&mut f, text.as_bytes())).is_err() {
        eprintln!("v2 types: cannot write {path:?}");
    }
}
