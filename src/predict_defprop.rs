//! `Object.defineProperty(o, "k", { value: v, writable / enumerable / configurable })` of the built-in on objects the solve
//! follows (docs/design-v2-ir.md §3.5, "Defined properties").
//!
//! With a data descriptor that is an object literal of the program — sealed, not escaped, no accessor of its own, only
//! the keys value / writable / enumerable / configurable, and Object.prototype giving `undefined` for every descriptor key
//! it lacks (ToPropertyDescriptor reads `get` / `set` / … through the prototype chain: an inherited `get` would make it an
//! accessor) — the call runs no code of the program: it defines own data property k of the target holding the
//! descriptor's `value` (or keeps the old value: `undefined` joined, a superset), calls no setter. So the target does not
//! escape when it is an object literal / plain object / instance of the program that never escaped (no class or
//! prototype object, no accessor of its own); it is marked `G::integ` (attributes may change: writes and its hidden class
//! are no proof, as after Object.freeze) and the value flows into `Field(o, k)` (a key outside an instance's certain list
//! makes it unproven: predict_class.rs `inst_keys_proven`). The descriptor does not escape: its value is tracked where it
//! went. Anything else: not modeled (the generic unknown call).
use super::*;

const DESC_KEYS: [&str; 6] = ["value", "writable", "enumerable", "configurable", "get", "set"];

impl G<'_> {
    pub(super) fn define_prop(&mut self, fi: u32, o: ValId, args: &[ValId], avs: &[AV]) -> Option<AV> {
        if pspec::all_off() || args.len() < 3 || self.global_name(fi, o) != Some("Object") || !self.gobj_key_fixed("Object", "defineProperty") {
            return None;
        }
        let k = match self.const_strs(fi, args[1]) {
            Some(ks) if ks.len() == 1 => ks[0].clone(),
            _ => return None,
        };
        if super::inh::num_like(&k) || k == "__proto__" {
            return None;
        }
        let (t, d) = (&avs[0], &avs[2]);
        if t.top || t.prim != 0 || t.objs.is_empty() || d.top || d.prim != 0 || d.objs.is_empty() {
            return None;
        }
        let target_ok = |g: &Self, s: u32| {
            !g.esc[s as usize]
                && matches!(g.sites[s as usize], SiteKind::Obj(..))
                && !g.cls.proto_class.contains_key(&s)
                && !g.cls.fproto.contains_key(&s)
                && !g.cls.class.contains_key(&s)
                && !g.cls.accessor_keys.get(&s).is_some_and(|a| !a.is_empty())
        };
        let desc_ok = |g: &Self, s: u32| {
            !g.esc[s as usize]
                && !g.unsealed[s as usize]
                && !g.cls.inst.contains(&s)
                && !g.cls.accessor_keys.get(&s).is_some_and(|a| !a.is_empty())
                && matches!(&g.sites[s as usize], SiteKind::Obj(Some(_), lk) if lk.iter().all(|x| DESC_KEYS[..4].contains(&x.as_str())))
        };
        if !t.objs.iter().all(|&s| target_ok(self, s)) || !d.objs.iter().all(|&s| desc_ok(self, s)) {
            return None;
        }
        // (a descriptor key a literal lacks is read from Object.prototype: it must give `undefined` there)
        for x in DESC_KEYS {
            let lacks = d.objs.iter().any(|&s| matches!(&self.sites[s as usize], SiteKind::Obj(_, lk) if !lk.iter().any(|y| y == x)));
            if lacks && self.inherited_obj(x).0 != AV::prim(P_UNDEF) {
                return None;
            }
        }
        let mut v = AV::default();
        for &s in &d.objs.clone() {
            let x = self.get_site(s, "value");
            v.join(&x);
        }
        for &s in &t.objs {
            if self.integ.insert(s) {
                self.grew += 1;
            }
        }
        let t = t.clone();
        self.define_own(&t, &k, &v);
        Some(t)
    }
}
