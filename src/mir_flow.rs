//! MIR of switch and labeled statements (hir_flow.rs).
use super::*;

impl Builder {
    /// `switch`: tests in order (strict equality, each evaluated only when reached), then default; bodies are
    /// consecutive blocks (fall-through), `break` leaves the switch, `continue` belongs to the enclosing loop.
    pub(super) fn switch(&mut self, disc: &HExpr, cases: &[(Option<HExpr>, Vec<HStmt>)]) -> Res<()> {
        let d = self.expr(disc)?;
        let bodies: Vec<BlockId> = cases.iter().map(|_| self.new_block()).collect();
        let exit = self.new_block();
        for (i, (test, _)) in cases.iter().enumerate() {
            let Some(t) = test else { continue };
            let tv = self.expr(t)?;
            let eq = self.emit(Op::Bin(BinOp::StrictEq, d, tv), HTy::Bool);
            let next = self.new_block();
            self.terminate(Term::Branch(eq, bodies[i], vec![], next, vec![]));
            self.seal(next);
            self.switch_to(next);
        }
        let dflt = cases.iter().position(|c| c.0.is_none());
        self.jump(match dflt {
            Some(i) => bodies[i],
            None => exit,
        });
        let cont = self.loops.last().map(|l| l.1).unwrap_or(BlockId::MAX);
        self.loops.push((exit, cont));
        for (i, (_, body)) in cases.iter().enumerate() {
            // every jump into this body is known now: the tests above and the previous body's fall-through
            self.switch_to(bodies[i]);
            self.seal(bodies[i]);
            self.stmts(body)?;
            if i + 1 < cases.len() {
                self.jump(bodies[i + 1]);
            } else {
                self.jump(exit);
            }
        }
        self.loops.pop();
        self.seal(exit);
        self.switch_to(exit);
        if self.preds[exit as usize].is_empty() {
            self.done = true;
        }
        Ok(())
    }

    pub(super) fn labeled(&mut self, label: &str, body: &[HStmt], is_loop: bool) -> Res<()> {
        let exit = self.new_block();
        self.labels.push((label.to_string(), exit, None));
        if is_loop {
            self.pending_label = Some(label.to_string());
        }
        self.stmts(body)?;
        self.pending_label = None;
        self.labels.retain(|l| l.0 != label || l.1 != exit);
        self.jump(exit);
        self.seal(exit);
        self.switch_to(exit);
        if self.preds[exit as usize].is_empty() {
            self.done = true;
        }
        Ok(())
    }

    pub(super) fn break_label(&mut self, label: &str, cont: bool) -> Res<()> {
        let i = self
            .labels
            .iter()
            .rposition(|l| l.0 == label && (!cont || l.2.is_some()))
            .ok_or_else(|| format!("v2: label {label} not found"))?;
        self.do_exit(super::exc::Exit::Label(i, cont));
        Ok(())
    }

    /// `p &&= v` / `p ||= v` / `p ??= v`
    pub(super) fn logical_assign(&mut self, place: &Place, kind: u8, v: &HExpr, h: HTy) -> Res<ValId> {
        let p = self.place(place)?;
        let cur = self.read_place(&p, h);
        let test = match kind {
            0 => self.emit(Op::Truthy(cur), HTy::Bool),
            1 => {
                let t = self.emit(Op::Truthy(cur), HTy::Bool);
                self.emit(Op::Unary(UnOp::Not, t), HTy::Bool)
            }
            _ => self.emit(Op::IsNullish(cur), HTy::Bool),
        };
        let v = v.clone();
        self.merge(
            test,
            |s| {
                let nv = s.expr(&v)?;
                s.write_place(&p, nv);
                Ok(nv)
            },
            |_| Ok(cur),
        )
    }
}
