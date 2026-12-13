//! The solved call graph as function layout uses it (emit_c_layout.rs): per function, the functions its calls may reach
//! (direct calls, closures called by value or as methods, callbacks handed to calls). Calls of unknown code are left out: this only
//! orders code in the executable, nothing relies on it being complete.
use super::*;

/// The edges of every function reachable from the module inits.
pub(super) fn init_calls(g: &G, inits: &[DeclId]) -> FxHashMap<DeclId, Vec<DeclId>> {
    let e = callee_edges(g);
    let n = g.funcs.len() as u32; // (the virtual node: unknown code)
    let mut out = FxHashMap::default();
    let mut st: Vec<u32> = inits.iter().filter_map(|d| g.fidx.get(d).copied()).collect();
    while let Some(x) = st.pop() {
        let id = g.funcs[x as usize].id;
        if out.contains_key(&id) {
            continue;
        }
        let ts: Vec<u32> = e[x as usize].iter().copied().filter(|&t| t < n).collect();
        out.insert(id, ts.iter().map(|&t| g.funcs[t as usize].id).collect());
        st.extend(ts);
    }
    out
}
