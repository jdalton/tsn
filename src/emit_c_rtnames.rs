//! The names the runtime interns at a start (REPORT-v2pi §41): rt/tsn2_startnames.txt of the tsn installation, one a
//! line (tools/pi/v2-startnames.sh writes it: a runtime built with -DTSN2_INTERN_LOG, pi's `--version`). A start interns its
//! built-in objects' names (tsn2_iname, tsn2_defn, …); one that is also a constant of the program interns to that constant
//! (rt/tsn2_str.h tsn2_stab_find), which the start then reads. emit_c_layout.rs puts those constants first, together,
//! so they share a few pages instead of costing a 64 KB fault-around each. Only the layout depends on this: a stale or
//! missing list costs memory, never correctness.
use rustc_hash::FxHashSet;

pub fn names() -> FxHashSet<String> {
    let Some(home) = crate::driver::tsn_home() else { return FxHashSet::default() };
    let Ok(t) = std::fs::read_to_string(home.join("rt/tsn2_startnames.txt")) else { return FxHashSet::default() };
    t.lines().filter(|l| !l.is_empty()).map(str::to_string).collect()
}
