//! Copying own data properties (docs/design-v2-ir.md §3.5, "Copies"): `{ ...src }` (CopyDataProperties) and
//! `Object.assign(target, ...sources)` of the built-in.
//!
//! Neither runs code of a source that is an object literal of the program without accessors (`accessor_keys`), not
//! escaped, with no key added after it was made (`unsealed`: no accessor can have been defined on it): its own keys are
//! data properties, read by [[GetOwnProperty]] / [[Get]] on the object itself. So the source does not escape; what it
//! holds is copied to where the solve does not track it by key: it escapes (`leak_contents`, now and later; a key added
//! to the source later unseals it, and a leaked site that unseals escapes). A string source gives its characters;
//! other primitives nothing.
//! A source that is no such literal runs as unknown code (its getters): it escapes; an unknown source gives Top values.
//! The target gets unknown keys holding those values: an object literal or plain object of the program (no class
//! instance / prototype, no accessor of its own; with Object.assign's [[Set]] also no accessor Object.prototype may have,
//! `INH_ALL` / `INH_ACC`), or one that escaped already, is unsealed and its computed-key node (`NK::Dyn`) gets Top.
//! Any other target: not modeled (the generic unknown call).
use super::*;

impl G<'_> {
    /// CopyDataProperties(target, src) (`assign`: Object.assign's [[Set]] of each key): the target, None when not modeled
    pub(super) fn copy_props(&mut self, target: &AV, srcs: &[AV], assign: bool) -> Option<AV> {
        if pspec::all_off() || target.top || target.prim != 0 || target.objs.is_empty() {
            return None;
        }
        let plain = |g: &Self, s: u32| {
            matches!(g.sites[s as usize], SiteKind::Obj(..))
                && !g.cls.inst.contains(&s)
                && !g.cls.proto_class.contains_key(&s)
                && !g.cls.fproto.contains_key(&s)
                && !g.cls.finst.contains_key(&s)
                && !g.cls.accessor_keys.get(&s).is_some_and(|k| !k.is_empty())
        };
        // (an escaped target: unknown code has it already; what goes into it has escaped)
        if !target.objs.iter().all(|&s| self.esc[s as usize] || plain(self, s)) {
            return None;
        }
        let proto_acc = assign && (!self.read(NK::Inh(INH_ALL)).is_empty() || !self.read(NK::Inh(INH_ACC)).is_empty());
        if proto_acc && target.objs.iter().any(|&s| !self.esc[s as usize]) {
            return None;
        }
        // (what the target gets: the named keys of the literals, their computed-key values, and Top when a source is unknown)
        let mut named: Vec<(String, AV)> = Vec::new();
        let mut dynv = AV::default();
        for a in srcs {
            if a.top || a.prim & !(P_UNDEF | P_NULL | P_STR | P_NUM | P_BOOL | P_BIG) != 0 {
                // (an unknown source: its getters are unknown code, which gets nothing of ours; what they give is Top)
                self.unknown_call(a, &[], None);
                dynv.join(&AV::top());
                continue;
            }
            if a.prim & P_STR != 0 {
                dynv.join(&AV::prim(P_STR)); // (a string's characters at index keys)
            }
            for &s in &a.objs {
                if plain(self, s) && !self.esc[s as usize] && !self.unsealed[s as usize] {
                    // (a sealed literal: its own keys are the literal's; each is copied to the target's same key — while it
                    // stays so: `copy_lost`)
                    let e = self.copied_to.entry(s).or_default();
                    for &t in &target.objs {
                        if !e.contains(&t) {
                            e.push(t);
                        }
                    }
                    let keys = match &self.sites[s as usize] {
                        SiteKind::Obj(_, ks) => ks.clone(),
                        _ => Vec::new(),
                    };
                    for k in keys.into_iter().filter(|k| k != "__proto__") {
                        let ki = self.key(&k);
                        let v = self.read(NK::Field(s, ki));
                        match named.iter_mut().find(|(x, _)| *x == k) {
                            Some((_, w)) => {
                                w.join(&v);
                            }
                            None => named.push((k, v)),
                        }
                    }
                    let d = self.read(NK::Dyn(s));
                    if !d.is_empty() {
                        // (a computed-key write to one of its keys: any of them may hold it)
                        named.iter_mut().for_each(|(_, w)| {
                            w.join(&d);
                        });
                        dynv.join(&d);
                    }
                } else {
                    // (its own accessors may run with it: as an unknown call)
                    let x = AV::site(s);
                    self.escape(&x);
                    self.unknown_call(&x, &[], None);
                    dynv.join(&AV::top());
                }
            }
        }
        // (an escaped target — maybe a class whose statics the solve fixes, `cstatic` — gets unknown keys as before;
        // register this function as a reader of `NK::Dyn(t)` so if `t` escapes later, this copy re-runs and maintains fixpoint)
        for &t in &target.objs {
            let _ = self.read(NK::Dyn(t));
        }
        if target.objs.iter().any(|&t| self.esc[t as usize] || !plain(self, t)) {
            dynv.join(&AV::top());
        }
        let tv = AV { objs: target.objs.clone(), ..AV::default() };
        for (k, v) in &named {
            self.define_own(&tv, k, v);
        }
        if !dynv.is_empty() {
            for &t in &target.objs {
                self.unseal(t);
                self.flow(NK::Dyn(t), &dynv);
            }
        }
        Some(AV { objs: target.objs.clone(), ..AV::default() })
    }
    /// literal `s`, copied key by key, gained a key or escaped: what its copies got may have any key
    pub(super) fn copy_lost(&mut self, s: u32) {
        for t in self.copied_to.remove(&s).unwrap_or_default() {
            self.unseal(t);
            self.flow(NK::Dyn(t), &AV::top());
        }
    }
}
