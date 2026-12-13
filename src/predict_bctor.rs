//! Objects made by built-in constructors (docs/design-v2-ir.md §3.5, "Built-in constructions"): `new Array(...)` /
//! `Array(...)`, and `new WeakMap()` / `new WeakSet()` without arguments, of the built-in global (`global_fixed`), are
//! sites instead of unknown values.
//!
//! Arrays: `new Array(n)` with a number n is an array of n holes (a hole reads as undefined, as any index past the end of
//! an array site), with anything else (or 0 / 2+ arguments) an array of the arguments: they are its elements
//! (`NK::Elem(s)`), they do not escape. The site is `SiteKind::Arr`, not a literal (`lit_arr`: no elements kinds).
//! `Array(...)` is the same (the site every Call makes).
//!
//! Weak collections (`SiteKind::Weak`): a weak collection never hands its keys to any code: it has no iteration, no size,
//! no forEach, and putting a key in or looking one up runs none of the key's code (CanBeHeldWeakly tests the kind only).
//! So on such a site, with the prototype method intact (`intact(k)`: no write of the name to an unknown receiver):
//!   - WeakMap `set(k, v)`: k does not escape; v is stored (`NK::Elem(s)`); the result is the map;
//!   - WeakMap `get(k)`: what was stored, or undefined; `has(k)` / `delete(k)`: a boolean;
//!   - WeakSet `add(k)`: the set; `has(k)` / `delete(k)`: a boolean.
//! A named read of a prototype key (`m.set` before the call) gives the built-in (Top) and runs nothing; anything else done
//! with the site (a property write, a computed key, another method, a spread, any built-in given it) makes it escape:
//! then unknown code may store anything (`read` joins Top), and what it held escapes with it. The collection's own nodes
//! are `NK::Elem(s)` only (no keys are kept).
use super::*;

/// `new Array(...)`, `new WeakMap()`, `new WeakSet()`: their sites (in function order, after the other sites)
pub(super) fn find(funcs: &[mir::Func], sites: &mut Vec<SiteKind>, site_at: &mut FxHashMap<(u32, ValId), u32>) {
    for (fi, f) in funcs.iter().enumerate() {
        let mut globals: FxHashMap<ValId, &str> = FxHashMap::default();
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            if let Op::Global(n) = &i.op {
                globals.insert(i.dst, n.as_str());
            }
        }
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            let Op::Construct(c, args, nt, text) = &i.op else { continue };
            if nt != c || text == "Super constructor" || site_at.contains_key(&(fi as u32, i.dst)) {
                continue;
            }
            let k = match globals.get(c) {
                Some(&"Array") => SiteKind::Arr,
                Some(&"WeakMap") if args.is_empty() => SiteKind::Weak(true),
                Some(&"WeakSet") if args.is_empty() => SiteKind::Weak(false),
                _ => continue,
            };
            site_at.insert((fi as u32, i.dst), sites.len() as u32);
            sites.push(k);
        }
    }
}

impl G<'_> {
    /// `new G(args)` at instruction `dst` of function `fi`, G the global read into `c`: the site, while the global is the
    /// built-in (None: not such a site; the construct is generic)
    pub(super) fn bctor_construct(&mut self, fi: u32, dst: ValId, c: ValId, args: &[AV]) -> Option<AV> {
        let s = *self.site_at.get(&(fi, dst))?;
        let name = match self.sites[s as usize] {
            SiteKind::Weak(map) => if map { "WeakMap" } else { "WeakSet" },
            SiteKind::Arr if self.global_name(fi, c) == Some("Array") => "Array",
            _ => return None,
        };
        if pspec::all_off() || !self.global_fixed(name) {
            self.escape(&AV::site(s)); // (what an earlier evaluation produced joins Top)
            return None;
        }
        if name == "Array" {
            self.array_elems(s, args);
        }
        Some(AV::site(s))
    }
    /// `Array(args)` (a call of the built-in global read into `f`) at instruction `dst` of function `fi`: as `new Array`
    pub(super) fn bctor_call(&mut self, fi: u32, dst: ValId, f: ValId, args: &[AV]) -> Option<AV> {
        if self.global_name(fi, f) != Some("Array") {
            return None;
        }
        let s = *self.site_at.get(&(fi, dst))?;
        if !matches!(self.sites[s as usize], SiteKind::Arr) {
            return None;
        }
        if pspec::all_off() || !self.global_fixed("Array") {
            self.escape(&AV::site(s)); // (what an earlier evaluation produced joins Top)
            return None;
        }
        self.array_elems(s, args);
        Some(AV::site(s))
    }
    /// the elements of `new Array(args)`: none for one number (holes), else the arguments
    fn array_elems(&mut self, s: u32, args: &[AV]) {
        if args.len() == 1 && args[0].only_num() {
            return;
        }
        for a in args {
            self.flow(NK::Elem(s), a);
        }
    }
    /// method `k` of weak collection site `s` (not escaped) called with `args`: the result, None when not modeled
    pub(super) fn weak_method(&mut self, s: u32, map: bool, k: &str, args: &[AV]) -> Option<AV> {
        let known = if map { matches!(k, "set" | "get" | "has" | "delete") } else { matches!(k, "add" | "has" | "delete") };
        if !known || !self.intact(k) {
            return None;
        }
        Some(match k {
            "set" => {
                let v = args.get(1).cloned().unwrap_or(AV::prim(P_UNDEF));
                self.flow(NK::Elem(s), &v);
                AV::site(s)
            }
            "add" => AV::site(s),
            "get" => {
                let mut r = self.read(NK::Elem(s));
                r.join(&AV::prim(P_UNDEF));
                r
            }
            _ => AV::prim(P_BOOL),
        })
    }
}

impl G<'_> {
    /// [[Get]] of named key `k` on weak collection site `s` (`m.set` before the call, `m.constructor`): a key of the
    /// prototype holds a built-in (Top; the collection runs no code and gives nothing out); any other key is
    /// Object.prototype's (no own key: writing one makes the site escape) — an accessor there receives the collection
    pub(super) fn weak_get(&mut self, s: u32, k: &str) -> AV {
        if !matches!(k, "constructor" | "set" | "get" | "has" | "delete" | "add") {
            let (_, acc) = self.inherited_obj(k);
            if acc {
                self.escape(&AV::site(s));
            }
        }
        AV::top()
    }
}
