//! A direct call whose result nothing uses (`init();`) does not read the callee's result.
//!
//! The solve re-evaluates every reader of a fact that grows. The loaders of `import()` and of `require()` of an ES module call one
//! module init after the other, up to thousands in one function, and each init's result grows once (no value → undefined): read,
//! that re-evaluates the whole loader once per module (eliminated 97 % of the solve on a large Node.js daemon).
//!
//! What stays: the call's operands are evaluated, its arguments and `this` flow into the callee (`enter_fn`), its exception edge is
//! one of the block's edges. Nothing can read the missing value during the solve: no instruction, terminator or edge of the
//! function has it as an operand (`used`), and the code the solve proves never runs (predict_reach.rs) is found by *operands*
//! without a value, so a call that never returns cuts nothing when its result is unused, before as now.
//! At the end of a solve the value gets what the callee's result then holds (`fill_unused`), which is what reading it would
//! have given: the facts, and the code, are the same.
use super::*;

/// Per value of `f`: some instruction, terminator or edge reads it.
pub(super) fn used(f: &mir::Func) -> Vec<bool> {
    let mut u = vec![false; f.tys.len()];
    for b in &f.blocks {
        for x in b.insts.iter().flat_map(|i| operands(&i.op)) {
            u[x as usize] = true;
        }
        for (_, args) in mir::edges(b) {
            args.iter().for_each(|&x| u[x as usize] = true);
        }
        match &b.term {
            Term::Branch(x, ..) | Term::Return(x) | Term::Throw(x, ..) | Term::Yield { val: x, .. } | Term::Await { val: x, .. } => u[*x as usize] = true,
            Term::Jump(..) | Term::Unreachable => {}
        }
    }
    u
}

impl G<'_> {
    /// The result of the direct call `dst` of function `fi` is unused (a dry run keeps its own values: never there).
    pub(super) fn unused_result(&mut self, fi: u32, dst: ValId) -> bool {
        if self.dry.is_some() {
            return false;
        }
        let funcs = self.funcs;
        let u = self.used[fi as usize].get_or_insert_with(|| used(&funcs[fi as usize]));
        !u[dst as usize]
    }

    /// The values `unused_result` left out, after a complete solve.
    pub(super) fn fill_unused(&mut self) {
        let funcs = self.funcs;
        for (fi, f) in funcs.iter().enumerate() {
            // (no table: no direct call of the function was evaluated)
            let Some(u) = &self.used[fi] else { continue };
            for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
                let Op::CallDirect(d, args) = &i.op else { continue };
                if u[i.dst as usize] || args.iter().any(|&x| self.vals[fi][x as usize].is_empty()) {
                    continue;
                }
                let Some(&t) = self.fidx.get(d) else { continue };
                let Some(&n) = self.nid.get(&NK::Ret(t)) else { continue };
                let r = self.nodes[n as usize].clone();
                let v = &mut self.vals[fi][i.dst as usize];
                v.join(&r);
                // (as `store`; the sites are the callee's result's: they escaped when that became Top)
                if v.top {
                    v.objs.clear();
                }
            }
        }
    }
}
