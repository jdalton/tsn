//! Regular expressions known at build time → C matchers (docs/REPORT-v2re.md).
//!
//! A matcher is one C function per subject encoding (one-byte strings; two-byte strings, for patterns without the u flag):
//!   int f(const unit *s, int from, int len, int *off)
//! tries the start positions from `from` on (with y: only `from`); on a match it fills off[0 .. 2*captures) (-1: the group did
//! not participate) and returns 1, otherwise 0. Nothing but speed depends on a matcher: the runtime (rt/tsn2_regex.h) runs
//! libregexp where there is none, and TSN2_VERIFY builds run both and compare.
//!
//! Every node of the pattern becomes straight C with four ports (Byrd boxes): it is entered at the top with the position in
//! `pos`; it succeeds by falling through; a failure jumps to the `fail` label it was given (with captures and the stack as at
//! entry); and when what follows fails, that jumps to the node's `resume` label, which looks for its next way to match and
//! falls through again, or fails. All jumps are static. What a node must remember to resume lives in C locals (`r<n>`), so
//! there is no backtrack stack — except in a loop whose iterations can be resumed: each iteration pushes the state of the one
//! before. Loops that never give anything back (the follow set excludes the body's first characters, or nothing after the
//! loop can fail) keep nothing.
//!
//! In a program: a pattern's mark (`mark`) is among its unit's strings, like a BigInt's; `defs` writes the matcher
//! `rx_<hash of pattern and flags>`, and `table` the program's table of all matchers, by which the runtime finds the one of a
//! pattern it compiles.
use super::regex_parse::{self as rp, Node, Set};
use std::fmt::Write;

/// in front of "<flags>/<pattern>" in a unit's strings: the matcher of a pattern
pub const MARK: &str = "\u{1}rx/";

/// behind MARK in a unit's strings: "this pattern also wants its matcher for two-byte subjects" (`wide_mark`)
const WIDE: char = '\u{2}';

/// Which patterns get a matcher for two-byte subjects (rx16) next to the one-byte one. A subject with any unit above 255
/// — one CJK character or emoji in a Markdown document — is two-byte as a whole, and without rx16 every match on it is the
/// engine's (marked: 13 % of the run, REPORT-v2pi §54). The second matcher doubles the pattern's C, so it is given by heat:
/// the patterns of hot functions (their literals, the patterns their sites are predicted to work on) and the predicted
/// init patterns that got a matcher. TSN_V2_REGEX_C16: `0` none, `1` every pattern, `heat` the rule; unset: the rule in
/// one-file programs, none in split builds (2026-12-10: pi's .text budget is "no increase"; the rule there was
/// +46 KB of 57.7 MB with no measured gain on pi — REPORT-v2pi §54).
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Wide {
    None,
    Heat,
    All,
}
pub fn wide_mode() -> Wide {
    static M: std::sync::OnceLock<Wide> = std::sync::OnceLock::new();
    *M.get_or_init(|| match std::env::var("TSN_V2_REGEX_C16").ok().as_deref() {
        Some("0") => Wide::None,
        Some("heat") => Wide::Heat,
        Some(_) => Wide::All,
        None if std::env::var_os("TSN_V2_SPLIT").is_none_or(|d| d.is_empty()) => Wide::Heat,
        None => Wide::None,
    })
}

/// For a mark: the string that asks for the pattern's two-byte matcher too (a unit of a hot function adds it to its strings).
pub fn wide_mark(mark: &str) -> Option<String> {
    (wide_mode() == Wide::Heat).then(|| format!("{MARK}{WIDE}{}", &mark[MARK.len()..]))
}

/// matchers with more C than this (each encoding; both together when every pattern has both) stay with libregexp
const MAX_TEXT: usize = 24 << 10;

/// Under the heat rule a pattern whose one-byte matcher has at most this much C gets its two-byte matcher too, hot or not
/// (a character class, a short literal: entities' `/["&'<>]/g` is ~0.6 KB; the heat rule cannot see a module literal handed
/// to a hot function as an argument). `TSN_V2_REGEX_C16_SMALL=<bytes>` (0: off).
fn small16() -> usize {
    static N: std::sync::OnceLock<usize> = std::sync::OnceLock::new();
    *N.get_or_init(|| std::env::var("TSN_V2_REGEX_C16_SMALL").ok().and_then(|v| v.parse().ok()).unwrap_or(2048))
}

/// The string that stands for the matcher of a pattern in a unit's strings; None: it has none.
pub fn mark(pattern: &str, flags: &str) -> Option<String> {
    if std::env::var_os("TSN_V2_NO_REGEX_C").is_some() {
        return None;
    }
    compile("x", pattern, flags, false, false).map(|_| format!("{MARK}{flags}/{pattern}"))
}

/// `mark` and the pattern's captures (including 0).
pub fn mark_ncap(pattern: &str, flags: &str) -> Option<(String, u32)> {
    if std::env::var_os("TSN_V2_NO_REGEX_C").is_some() {
        return None;
    }
    compile("x", pattern, flags, false, false).map(|(_, re, _)| (format!("{MARK}{flags}/{pattern}"), re.ncap as u32))
}

/// The size of the matcher's C text (what the cap of predicted patterns counts, re_pred.rs); None: no matcher.
pub fn c_len(pattern: &str, flags: &str, want16: bool) -> Option<usize> {
    if std::env::var_os("TSN_V2_NO_REGEX_C").is_some() {
        return None;
    }
    compile("x", pattern, flags, want16, false).map(|(t, _, _)| t.len())
}

/// `new RegExp(<string constant>[, <string constant>])` (or the same with any callee: a matcher only depends on the pattern
/// text, the runtime finds it by that whatever made the RegExp): the mark of its pattern.
pub fn mark_construct(m: &super::mir::Func, f: super::mir::ValId, args: &[super::mir::ValId]) -> Option<String> {
    use super::mir::{Const, Op};
    if args.is_empty() || args.len() > 2 {
        return None;
    }
    let def = |v: super::mir::ValId| m.blocks.iter().flat_map(|b| b.insts.iter()).find(|i| i.dst == v).map(|i| &i.op);
    if !matches!(def(f), Some(Op::Global(g)) if g == "RegExp") {
        return None;
    }
    let s = |v| match def(v) {
        Some(Op::Const(Const::Str(s))) => Some(s.clone()),
        _ => None,
    };
    let (p, fl) = (s(args[0])?, if args.len() == 2 { s(args[1])? } else { String::new() });
    mark(&p, &fl)
}

/// (pattern, flags) of a mark
pub fn unmark(s: &str) -> Option<(&str, &str)> {
    s.strip_prefix(MARK).filter(|r| !r.starts_with(WIDE))?.split_once('/').map(|(f, p)| (p, f))
}

/// (pattern, flags) of a `wide_mark`.
fn unmark_wide(s: &str) -> Option<(&str, &str)> {
    s.strip_prefix(MARK)?.strip_prefix(WIDE)?.split_once('/').map(|(f, p)| (p, f))
}

/// What the rest of the pattern accepts at a position: it can only go on when the next character is in `set`, or it ends the
/// match there whatever comes (`end`); `wb`: it starts with \b.
#[derive(Clone, Debug)]
struct Fol {
    set: Set,
    end: bool,
    wb: bool,
}

fn end() -> Option<Fol> {
    Some(Fol { set: Set::default(), end: true, wb: false })
}
fn fol(set: Set) -> Option<Fol> {
    Some(Fol { set, end: false, wb: false })
}

fn fol_union(a: Option<Fol>, b: Option<Fol>) -> Option<Fol> {
    let (mut a, b) = (a?, b?);
    a.set.union(&b.set);
    Some(Fol { set: a.set, end: a.end || b.end, wb: a.wb && b.wb })
}

/// the least number of units a match of n takes
fn min_len(n: &Node) -> u64 {
    match n {
        Node::Set(_) => 1,
        Node::Seq(v) => v.iter().map(min_len).sum(),
        Node::Alt(v) => v.iter().map(min_len).min().unwrap_or(0),
        Node::Group(_, b) => min_len(b),
        Node::Rep { min, body, .. } => (*min as u64 * min_len(body)).min(1 << 28),
        _ => 0,
    }
}

/// the number of units every match of n takes
fn fixed_len(n: &Node) -> Option<u64> {
    match n {
        Node::Set(_) => Some(1),
        Node::Seq(v) => v.iter().map(fixed_len).sum(),
        Node::Alt(v) => {
            let l = fixed_len(v.first()?)?;
            v.iter().all(|x| fixed_len(x) == Some(l)).then_some(l)
        }
        Node::Group(_, b) => fixed_len(b),
        Node::Rep { min, max, body, .. } if Some(*min) == *max => Some((*min as u64 * fixed_len(body)?).min(1 << 28)),
        Node::Rep { .. } | Node::BackRef(_) | Node::NamedRef(_) => None,
        _ => Some(0),
    }
}

/// the first characters of n's non-empty matches; can n match the empty string (assertions always can)
fn first(n: &Node, max: u32) -> (Set, bool) {
    match n {
        Node::Set(s) => (s.clone(), false),
        Node::BackRef(_) | Node::NamedRef(_) => (Set::range(0, max), true),
        Node::Group(_, b) => first(b, max),
        Node::Rep { min, body, .. } => {
            let (f, e) = first(body, max);
            (f, e || *min == 0)
        }
        Node::Alt(v) => v.iter().fold((Set::default(), false), |(mut f, e), x| {
            let (g, h) = first(x, max);
            f.union(&g);
            (f, e || h)
        }),
        Node::Seq(v) => {
            let mut f = Set::default();
            for x in v {
                let (g, e) = first(x, max);
                f.union(&g);
                if !e {
                    return (f, false);
                }
            }
            (f, true)
        }
        _ => (Set::default(), true),
    }
}

fn anchored(n: &Node) -> bool {
    match n {
        Node::Bol => true,
        Node::Seq(v) => v.first().is_some_and(anchored),
        Node::Alt(v) => v.iter().all(anchored),
        Node::Group(_, b) => anchored(b),
        _ => false,
    }
}

fn any(n: &Node, f: &dyn Fn(&Node) -> bool) -> bool {
    f(n) || match n {
        Node::Seq(v) | Node::Alt(v) => v.iter().any(|x| any(x, f)),
        Node::Group(_, b) | Node::Rep { body: b, .. } | Node::Look { body: b, .. } => any(b, f),
        _ => false,
    }
}

/// the capture groups [a, b) inside n (groups are numbered by their opening parenthesis: a subtree's are consecutive)
fn caps_in(n: &Node) -> (u32, u32) {
    let (mut a, mut b) = (u32::MAX, 0);
    fn walk(n: &Node, a: &mut u32, b: &mut u32) {
        match n {
            Node::Group(k, x) => {
                *a = (*a).min(*k);
                *b = (*b).max(k + 1);
                walk(x, a, b)
            }
            Node::Seq(v) | Node::Alt(v) => v.iter().for_each(|x| walk(x, a, b)),
            Node::Rep { body: x, .. } | Node::Look { body: x, .. } => walk(x, a, b),
            _ => {}
        }
    }
    walk(n, &mut a, &mut b);
    if a == u32::MAX { (0, 0) } else { (a, b) }
}

fn size(n: &Node) -> usize {
    1 + match n {
        Node::Seq(v) | Node::Alt(v) => v.iter().map(size).sum(),
        Node::Group(_, b) | Node::Rep { body: b, .. } | Node::Look { body: b, .. } => size(b),
        _ => 0,
    }
}

/// the characters every match starts with
fn prefix(n: &Node, out: &mut Vec<u32>) -> bool {
    match n {
        Node::Set(s) => s.one().map(|c| out.push(c)).is_some(),
        Node::Seq(v) => v.iter().all(|x| prefix(x, out)),
        Node::Group(_, b) => prefix(b, out),
        _ => false,
    }
}

fn seq(mut v: Vec<Node>) -> Node {
    match v.len() {
        0 => Node::Empty,
        1 => v.pop().unwrap(),
        _ => Node::Seq(v),
    }
}

/// The same pattern for subjects of units up to `max`, normalized.
fn simplify(n: &Node, max: u32) -> Node {
    match n {
        Node::Set(s) => Node::Set(s.upto(max)),
        Node::Seq(v) => {
            let mut out = Vec::new();
            for x in v {
                match simplify(x, max) {
                    Node::Empty => {}
                    Node::Seq(w) => out.extend(w),
                    x => out.push(x),
                }
            }
            seq(out)
        }
        Node::Alt(v) => alt(v.iter().map(|x| simplify(x, max)).collect()),
        Node::Group(k, b) => Node::Group(*k, Box::new(simplify(b, max))),
        Node::Rep { max: Some(0), .. } => Node::Empty,
        Node::Rep { min: 1, max: Some(1), body, .. } => simplify(body, max),
        Node::Rep { min, max: m, greedy, body, caps } => Node::Rep { min: *min, max: *m, greedy: *greedy || Some(*min) == *m, body: Box::new(simplify(body, max)), caps: *caps },
        Node::Look { behind, neg, body, caps } => Node::Look { behind: *behind, neg: *neg, body: Box::new(simplify(body, max)), caps: *caps },
        _ => n.clone(),
    }
}

/// An alternation: neighbours that are single characters become one set; neighbours that start with the same character (or
/// assertion) share it.
fn alt(v: Vec<Node>) -> Node {
    let split = |n: Node| -> (Node, Vec<Node>) {
        match n {
            Node::Seq(mut w) => {
                let t = w.split_off(1);
                (w.pop().unwrap(), t)
            }
            n => (n, Vec::new()),
        }
    };
    let mut out: Vec<(Node, Vec<Vec<Node>>)> = Vec::new(); // (head, the rests of the alternatives that start with it)
    for x in v {
        let (h, t) = split(x);
        if let Some((h0, ts)) = out.last_mut() {
            if *h0 == h && matches!(h, Node::Set(_) | Node::Bol | Node::Eol | Node::WordB(_)) {
                ts.push(t);
                continue;
            }
            if let (Node::Set(a), Node::Set(b), true, true) = (&mut *h0, &h, t.is_empty(), ts.iter().all(|t| t.is_empty())) {
                a.union(b);
                ts.truncate(1);
                continue;
            }
        }
        out.push((h, vec![t]));
    }
    let mut alts: Vec<Node> = out
        .into_iter()
        .map(|(h, mut ts)| {
            let rest = if ts.len() == 1 { seq(ts.pop().unwrap()) } else { alt(ts.into_iter().map(seq).collect()) };
            match rest {
                Node::Empty => h,
                Node::Seq(mut w) => {
                    w.insert(0, h);
                    Node::Seq(w)
                }
                r => Node::Seq(vec![h, r]),
            }
        })
        .collect();
    if alts.len() == 1 { alts.pop().unwrap() } else { Node::Alt(alts) }
}

#[derive(Clone, Copy, PartialEq)]
enum Dir {
    Fwd,
    Back,
}

/// the code of a node
struct Code {
    text: String,
    /// where to jump when what follows fails
    resume: String,
    /// it has one way to match at most (resume only undoes captures)
    det: bool,
}

/// the fail label of the whole pattern: the next start position
const NEXT: &str = "NEXT";

struct Em {
    max: u32,
    multiline: bool,
    icase: bool,
    unicode: bool,
    /// blocks reached by jumps only
    later: String,
    labels: u32,
    regs: u32,
    /// the registers resuming may need, in the order they were made
    state: Vec<u32>,
    /// pushes emitted
    pushes: u32,
    tables: std::collections::BTreeMap<String, String>,
}

impl Em {
    fn wide(&self) -> bool {
        self.max > 255
    }
    fn label(&mut self) -> String {
        self.labels += 1;
        format!("L{}", self.labels)
    }
    /// a register only used while the node matches
    fn tmp(&mut self) -> u32 {
        self.regs += 1;
        self.regs - 1
    }
    /// a register resuming needs
    fn reg(&mut self) -> u32 {
        let r = self.tmp();
        self.state.push(r);
        r
    }
    fn first(&self, n: &Node) -> (Set, bool) {
        first(n, self.max)
    }

    // ---- characters ----

    /// the test of at most `lim` comparisons for c in s
    fn ranges(&self, s: &Set, lim: usize) -> Option<String> {
        if let [(a, b), (x, y)] = s.0[..] {
            // [A-Z] | [a-z] and the like: one bit apart
            let bit = x ^ a;
            if bit.is_power_of_two() && b ^ y == bit && a & bit == 0 && (a..=b).all(|c| c & bit == 0) {
                return Some(if x == y { format!("(c | {bit}) == {x}") } else { format!("(c | {bit}) - {x}u <= {}u", y - x) });
            }
        }
        if s.0.len() > lim {
            return None;
        }
        let one = |&(a, b): &(u32, u32)| {
            if a == b {
                format!("c == {a}")
            } else if a == 0 {
                format!("c <= {b}u")
            } else if b >= self.max {
                format!("c >= {a}u")
            } else {
                format!("c - {a}u <= {}u", b - a)
            }
        };
        Some(s.0.iter().map(one).collect::<Vec<_>>().join(" || "))
    }

    /// C expression: the unit in `c` (unsigned) is in s
    fn test(&mut self, s: &Set) -> String {
        let co = s.complement(self.max);
        if s.0.is_empty() {
            return "0".into();
        }
        if co.0.is_empty() {
            return "1".into();
        }
        for lim in 1..=2 {
            if let Some(t) = self.ranges(s, lim) {
                return t;
            }
            if let Some(t) = self.ranges(&co, lim) {
                return format!("!({t})");
            }
        }
        let low = |s: &Set, e: &mut Em| {
            if s.upto(127) == rp::word() && s.upto(255) == rp::word() {
                return "tsn2_rx_w[c]".to_string();
            }
            let mut w = [0u32; 8];
            for c in (0..256).filter(|&c| s.has(c)) {
                w[c as usize >> 5] |= 1 << (c & 31);
            }
            let name = format!("rxt_{}", w.map(|x| format!("{x:08x}")).concat());
            e.tables.insert(name.clone(), format!("static const uint32_t {name}[8] = {{{}}};", w.map(|x| format!("0x{x:x}")).join(", ")));
            format!("({name}[c >> 5] >> (c & 31) & 1)")
        };
        if !self.wide() {
            return low(s, self);
        }
        let hi = Set(s.0.iter().filter(|r| r.1 > 255).map(|&(a, b)| (a.max(256), b)).collect());
        let l = low(s, self);
        if hi.0.is_empty() {
            return format!("(c < 256 && {l})");
        }
        let hi_co = Set(hi.complement(self.max).0.into_iter().filter(|r| r.1 > 255).map(|(a, b)| (a.max(256), b)).collect());
        if hi_co.0.is_empty() {
            return format!("(c >= 256 || {l})");
        }
        let h = if hi.0.len() <= 3 {
            self.ranges(&hi, 3).unwrap()
        } else if hi_co.0.len() <= 3 {
            format!("!({})", self.ranges(&hi_co, 3).unwrap())
        } else {
            let (r, neg) = if hi_co.0.len() < hi.0.len() { (&hi_co, "!") } else { (&hi, "") };
            let v: Vec<String> = r.0.iter().map(|&(a, b)| format!("{a}, {b}")).collect();
            let name = format!("rxr_{:016x}", fnv(&v.join(",")));
            self.tables.insert(name.clone(), format!("static const uint16_t {name}[] = {{{}}};", v.join(", ")));
            format!("{neg}tsn2_rx_in({name}, {}, c)", r.0.len())
        };
        format!("(c < 256 ? {l} : ({h}))")
    }

    /// one character of s, or jump to `fail`
    fn one(&mut self, s: &Set, d: Dir, fail: &str) -> String {
        let t = self.test(s);
        let any = t == "1";
        match d {
            Dir::Fwd if any => format!("if (pos >= len) goto {fail}; pos++;\n"),
            Dir::Fwd => format!("if (pos >= len || (c = s[pos], !({t}))) goto {fail}; pos++;\n"),
            Dir::Back if any => format!("if (pos <= 0) goto {fail}; pos--;\n"),
            Dir::Back => format!("if (pos <= 0 || (c = s[pos - 1], !({t}))) goto {fail}; pos--;\n"),
        }
    }

    /// a run of sets and counted sets: one bounds check, then the characters
    fn run(&mut self, items: &[(&Set, u64)], fail: &str) -> String {
        let total: u64 = items.iter().map(|x| x.1).sum();
        let mut conds = vec![format!("len - pos < {total}")];
        let mut o = String::new();
        let (mut at, mut i) = (0, 0);
        let flush = |conds: &mut Vec<String>, o: &mut String| {
            if !conds.is_empty() {
                let _ = writeln!(o, "if ({}) goto {fail};", conds.join(" || "));
                conds.clear();
            }
        };
        while i < items.len() {
            // literal text: memcmp of at most 8 bytes (gcc compares words)
            let mut lit = Vec::new();
            while let Some(&(s, 1)) = items.get(i + lit.len()) {
                let Some(c) = s.one() else { break };
                lit.push(c);
            }
            if lit.len() >= 2 {
                lit.truncate(if self.wide() { 4 } else { 8 });
                let n = lit.len();
                if self.wide() {
                    let name = format!("rxl_{}", lit.iter().map(|c| format!("{c:04x}")).collect::<String>());
                    self.tables.insert(name.clone(), format!("static const uint16_t {name}[] = {{{}}};", lit.iter().map(|c| c.to_string()).collect::<Vec<_>>().join(", ")));
                    conds.push(format!("memcmp(s + pos + {at}, {name}, {})", 2 * n));
                } else {
                    conds.push(format!("memcmp(s + pos + {at}, \"{}\", {n})", c_bytes(&lit)));
                }
                at += n as u64;
                i += n;
                continue;
            }
            let (s, n) = items[i];
            let t = self.test(s);
            if t != "1" {
                if n <= 3 {
                    conds.extend((0..n).map(|k| format!("(c = s[pos + {}], !({t}))", at + k)));
                } else {
                    flush(&mut conds, &mut o);
                    let _ = writeln!(o, "for (t = 0; t < {n}; t++) if (c = s[pos + {at} + t], !({t})) goto {fail};");
                }
            }
            at += n;
            i += 1;
        }
        flush(&mut conds, &mut o);
        let _ = writeln!(o, "pos += {total};");
        o
    }

    // ---- what follows ----

    fn fol_seq(&self, v: &[Node], rest: Option<Fol>) -> Option<Fol> {
        let Some((h, t)) = v.split_first() else { return rest };
        let one = std::slice::from_ref::<Node>;
        match h {
            Node::Empty => self.fol_seq(t, rest),
            Node::Set(s) => fol(s.clone()),
            Node::Eol if !self.multiline => fol(Set::default()),
            Node::Eol => fol(rp::line_term().upto(self.max)),
            Node::WordB(true) => {
                let set = match self.fol_seq(t, rest) {
                    Some(f) if !f.end => f.set,
                    _ => Set::range(0, self.max),
                };
                Some(Fol { set, end: false, wb: true })
            }
            Node::Seq(w) => {
                let r = self.fol_seq(t, rest);
                self.fol_seq(w, r)
            }
            Node::Group(_, b) => {
                let r = self.fol_seq(t, rest);
                self.fol_seq(one(b), r)
            }
            Node::Alt(alts) => {
                let r = self.fol_seq(t, rest);
                let mut it = alts.iter().map(|a| self.fol_seq(one(a), r.clone()));
                let f = it.next()?;
                it.fold(f, fol_union)
            }
            Node::Rep { min, body, .. } => {
                let b = self.fol_seq(one(body), None);
                match (*min, min_len(body)) {
                    (1.., 1..) => b,
                    (0, _) => fol_union(b, self.fol_seq(t, rest)),
                    // the body must run and may fail without taking a character ($, a lookaround): nothing known past it
                    _ => fol_union(b, self.fol_seq(one(body), self.fol_seq(t, rest)).filter(|f| !f.end)),
                }
            }
            Node::Look { behind: false, neg, body, .. } => {
                let (f, nullable) = self.first(body);
                if !neg && !nullable {
                    return fol(f);
                }
                self.fol_seq(t, rest).filter(|f| !f.end)
            }
            _ => None,
        }
    }

    /// a greedy loop over s followed by f never gives a character back
    fn keeps(&self, s: &Set, min: u32, f: &Option<Fol>) -> bool {
        let Some(f) = f else { return false };
        f.end || s.disjoint(&f.set) || f.wb && min >= 1 && (s.subset(&rp::word()) || s.disjoint(&rp::word()))
    }

    // ---- nodes ----

    fn emit(&mut self, n: &Node, d: Dir, fail: &str, f: Option<Fol>) -> Code {
        let ends = f.as_ref().is_some_and(|f| f.end);
        let mut c = self.node(n, d, fail, f);
        if ends {
            // nothing after this node fails: resuming it only gives back its captures
            c.resume = self.undo(caps_in(n), fail);
            c.det = true;
        }
        c
    }

    fn node(&mut self, n: &Node, d: Dir, fail: &str, f: Option<Fol>) -> Code {
        let det = |text: String| Code { text, resume: fail.to_string(), det: true };
        match n {
            Node::Empty => det(String::new()),
            Node::Set(s) => det(self.one(s, d, fail)),
            Node::Seq(v) => self.seq(v, d, fail, f),
            Node::Alt(v) => self.alt(v, d, fail, f),
            Node::Group(k, b) => {
                let r = self.tmp();
                let b = self.emit(b, d, fail, f);
                if !b.det {
                    self.state.push(r);
                }
                let (x, y) = if d == Dir::Fwd { (format!("r{r}"), "pos".to_string()) } else { ("pos".to_string(), format!("r{r}")) };
                let resume = self.undo((*k, k + 1), &b.resume);
                Code { text: format!("r{r} = pos;\n{}s{k} = {x}; e{k} = {y};\n", b.text), resume, det: b.det }
            }
            Node::BackRef(k) => {
                let eq = |a: &str, b: &str| {
                    if self.icase {
                        format!("tsn2_rx_ieq{}(s + {a}, s + {b}, t, {})", if self.wide() { 16 } else { 8 }, self.unicode as u32)
                    } else {
                        format!("!memcmp(s + {a}, s + {b}, (size_t)t * sizeof *s)")
                    }
                };
                det(match d {
                    Dir::Fwd => format!("if (s{k} >= 0) {{ t = e{k} - s{k}; if (len - pos < t || !({})) goto {fail}; pos += t; }}\n", eq(&format!("s{k}"), "pos")),
                    Dir::Back => format!("if (s{k} >= 0) {{ t = e{k} - s{k}; if (pos < t || !({})) goto {fail}; pos -= t; }}\n", eq(&format!("s{k}"), "pos - t")),
                })
            }
            Node::NamedRef(_) => unreachable!(),
            Node::Bol if self.multiline => {
                let t = self.test(&rp::line_term().upto(self.max));
                det(format!("if (pos != 0 && (c = s[pos - 1], !({t}))) goto {fail};\n"))
            }
            Node::Bol => det(format!("if (pos != 0) goto {fail};\n")),
            Node::Eol if self.multiline => {
                let t = self.test(&rp::line_term().upto(self.max));
                det(format!("if (pos != len && (c = s[pos], !({t}))) goto {fail};\n"))
            }
            Node::Eol => det(format!("if (pos != len) goto {fail};\n")),
            Node::WordB(yes) => {
                let t = if self.wide() { "c < 256 && tsn2_rx_w[c]" } else { "tsn2_rx_w[c]" };
                let op = if *yes { "==" } else { "!=" };
                det(format!("if ((pos > 0 && (c = s[pos - 1], {t})) {op} (pos < len && (c = s[pos], {t}))) goto {fail};\n"))
            }
            Node::Look { behind, neg, body, caps } => {
                let p = self.tmp();
                let pushes = self.pushes;
                let lf = if *neg { self.label() } else { fail.to_string() };
                let b = self.emit(body, if *behind { Dir::Back } else { Dir::Fwd }, &lf, if *behind { None } else { end() });
                // a lookaround is left for good once it has matched: its stack entries go
                let (save, drop) = if self.pushes > pushes {
                    let q = self.tmp();
                    (format!("r{q} = sp; "), format!("sp = r{q}; "))
                } else {
                    Default::default()
                };
                if *neg {
                    det(format!("r{p} = pos; {save}\n{}{drop}{}goto {fail};\n{lf}: pos = r{p};\n", b.text, clear(*caps)))
                } else {
                    let resume = self.undo(*caps, fail);
                    Code { text: format!("r{p} = pos; {save}\n{}pos = r{p}; {drop}\n", b.text), resume, det: true }
                }
            }
            Node::Rep { min, max, greedy, body, caps } => self.rep(*min, *max, *greedy, body, *caps, d, fail, f),
        }
    }

    /// the label that clears the captures [a, b), then goes to `to` (`to` itself when nothing needs clearing)
    fn undo(&mut self, caps: (u32, u32), to: &str) -> String {
        if to == NEXT || caps.0 >= caps.1 {
            return to.to_string();
        }
        let l = self.label();
        let _ = writeln!(self.later, "{l}: {}goto {to};", clear(caps));
        l
    }

    fn seq(&mut self, v: &[Node], d: Dir, fail: &str, f: Option<Fol>) -> Code {
        let mut c = Code { text: String::new(), resume: fail.to_string(), det: true };
        if d == Dir::Back {
            for x in v.iter().rev() {
                let x = self.emit(x, d, &c.resume.clone(), None);
                c = Code { text: c.text + &x.text, resume: x.resume, det: c.det && x.det };
            }
            return c;
        }
        let mut i = 0;
        while i < v.len() {
            let mut items = Vec::new();
            while let Some(x) = v.get(i + items.len()) {
                match x {
                    Node::Set(s) => items.push((s, 1)),
                    Node::Rep { min, max, body, .. } if Some(*min) == *max && *min <= 64 => match &**body {
                        Node::Set(s) => items.push((s, *min as u64)),
                        _ => break,
                    },
                    _ => break,
                }
            }
            if items.iter().map(|x| x.1).sum::<u64>() >= 2 {
                c.text += &self.run(&items, &c.resume);
                i += items.len();
                continue;
            }
            let fx = self.fol_seq(&v[i + 1..], f.clone());
            let x = self.emit(&v[i], d, &c.resume.clone(), fx);
            c = Code { text: c.text + &x.text, resume: x.resume, det: c.det && x.det };
            i += 1;
        }
        c
    }

    fn alt(&mut self, v: &[Node], d: Dir, fail: &str, f: Option<Fol>) -> Code {
        let n = v.len();
        let firsts: Vec<(Set, bool)> = v.iter().map(|x| self.first(x)).collect();
        // alternative k excludes the later ones by its first character
        let excl: Vec<bool> = (0..n).map(|k| k + 1 < n && d == Dir::Fwd && !firsts[k].1 && firsts[k + 1..].iter().all(|x| !x.1 && x.0.disjoint(&firsts[k].0))).collect();
        let det = (0..n - 1).all(|k| excl[k]);
        let p = if det { self.tmp() } else { self.reg() };
        let done = self.label();
        let mut o = if det { String::new() } else { format!("r{p} = pos;\n") };
        let mut codes: Vec<Code> = Vec::new();
        let mut nexts = Vec::new();
        for (k, x) in v.iter().enumerate() {
            let next = if k + 1 < n { self.label() } else { fail.to_string() };
            let c = if excl[k] {
                if let Node::Set(s) = x {
                    let text = self.one(s, d, &next);
                    Code { text, resume: fail.to_string(), det: true }
                } else {
                    let t = self.test(&firsts[k].0);
                    let mut c = self.emit(x, d, fail, f.clone());
                    c.text.insert_str(0, &format!("if (pos >= len || (c = s[pos], !({t}))) goto {next};\n"));
                    c
                }
            } else {
                self.emit(x, d, &next, f.clone())
            };
            codes.push(c);
            nexts.push(next);
        }
        let det = det && codes.iter().all(|c| c.det);
        let same = codes.iter().all(|c| c.resume == codes[0].resume);
        // which alternative matched
        let w = if same { None } else { Some(self.reg()) };
        for (k, c) in codes.iter().enumerate() {
            o += &c.text;
            if let Some(w) = w {
                let _ = writeln!(o, "r{w} = {k};");
            }
            if k + 1 < n {
                let _ = writeln!(o, "goto {done};\n{}: {}", nexts[k], if excl[k] { ";".to_string() } else { format!("pos = r{p};") });
            }
        }
        let _ = writeln!(o, "{done}:;");
        let resume = match w {
            None => codes[0].resume.clone(),
            Some(w) => {
                let l = self.label();
                let cases: String = codes[1..].iter().enumerate().map(|(k, c)| format!("case {}: goto {}; ", k + 1, c.resume)).collect();
                let _ = writeln!(self.later, "{l}: switch (r{w}) {{ {cases}default: goto {}; }}", codes[0].resume);
                l
            }
        };
        Code { text: o, resume, det }
    }

    #[allow(clippy::too_many_arguments)]
    fn rep(&mut self, min: u32, max: Option<u32>, greedy: bool, body: &Node, caps: (u32, u32), d: Dir, fail: &str, f: Option<Fol>) -> Code {
        if let Node::Set(s) = body {
            return self.rep_set(min, max, greedy, s, d, fail, f);
        }
        let nullable = min_len(body) == 0;
        if (min, max) == (0, Some(1)) {
            return self.opt(greedy, body, caps, nullable, d, fail, f);
        }
        if Some(min) == max && caps.0 == caps.1 && !nullable && min as usize * size(body) <= 24 {
            return self.seq(&vec![body.clone(); min as usize], d, fail, f);
        }
        // what follows an iteration: another one, or what follows the loop
        let bf = match &f {
            Some(_) if d == Dir::Fwd && !nullable => fol_union(fol(self.first(body).0), f.clone()).map(|x| Fol { end: x.end && min <= 1, ..x }),
            _ => None,
        };
        let (itf, st0, push0) = (self.label(), self.state.len(), self.pushes);
        let cnt = self.reg();
        let ip = self.reg();
        let st1 = self.state.len();
        let b = self.emit(body, d, &itf, bf);
        let pushed = self.pushes > push0;
        let done = self.label();
        let looplab = self.label();
        let ends = f.as_ref().is_some_and(|f| f.end);
        let over = |l: &str| max.map_or(String::new(), |m| format!("if (r{cnt} >= {m}) goto {l};\n"));
        let keeps = greedy && d == Dir::Fwd && !nullable && (ends && min <= 1 || b.det && f.as_ref().is_some_and(|f| !f.end && self.first(body).0.disjoint(&f.set)));
        if keeps {
            // an iteration is never taken back: nothing is remembered
            self.state.truncate(st0);
            let saved: Vec<u32> = (0..2 * (caps.1 - caps.0)).map(|_| self.tmp()).collect();
            let cv: Vec<String> = (caps.0..caps.1).flat_map(|k| [format!("s{k}"), format!("e{k}")]).collect();
            let keep: String = saved.iter().zip(&cv).map(|(r, v)| format!("r{r} = {v}; ")).collect();
            let back: String = saved.iter().zip(&cv).map(|(r, v)| format!("{v} = r{r}; ")).collect();
            let (sv, dr) = if pushed {
                let q = self.tmp();
                (format!("r{q} = sp; "), format!("sp = r{q}; "))
            } else {
                Default::default()
            };
            let counted = min > 0 || max.is_some();
            let mut o = if counted { format!("r{cnt} = 0;\n") } else { String::new() };
            let _ = write!(o, "{looplab}:;\n{}r{ip} = pos; {keep}{}{sv}\n{}{dr}{}goto {looplab};\n", over(&done), clear(caps), b.text, if counted { format!("r{cnt}++; ") } else { String::new() });
            let _ = writeln!(o, "{itf}: pos = r{ip}; {back}");
            if min > 0 {
                let _ = writeln!(o, "if (r{cnt} < {min}) {{ {}goto {fail}; }}", clear(caps));
            }
            let _ = writeln!(o, "{done}:;");
            let resume = self.undo(caps, fail);
            return Code { text: o, resume, det: true };
        }
        if greedy && d == Dir::Fwd && b.det && caps.0 == caps.1 && !nullable && !pushed {
            if let Some(l) = fixed_len(body) {
                // iterations of one length: giving one back is a subtraction
                self.state.truncate(st0);
                self.state.extend([cnt, ip]);
                let (cur, t, text) = (cnt, self.tmp(), &b.text);
                let lo = ip; // the lowest position to give back to
                let bound = match max {
                    Some(m) => format!("if (pos - r{lo} >= {}) goto {itf};\n", (m - min) as u64 * l),
                    None => String::new(),
                };
                let o = format!("r{lo} = pos + {};\n{looplab}: r{t} = pos;\n{bound}{text}goto {looplab};\n{itf}: pos = r{t};\nif (pos < r{lo}) goto {fail};\nr{cur} = pos;\n{done}:;\n", min as u64 * l);
                let resume = self.label();
                let _ = writeln!(self.later, "{resume}: if (r{cur} <= r{lo}) goto {fail}; r{cur} -= {l}; pos = r{cur}; goto {done};");
                return Code { text: o, resume, det: false };
            }
        }
        if !greedy && b.det {
            // lazy, and an iteration that matched has no other way: when the next one fails, everything has been tried
            let ep = ip;
            self.state.retain(|&r| r != cnt);
            let counted = min > 0 || max.is_some();
            if counted {
                self.state.push(cnt);
            }
            let quit = self.undo(caps, fail);
            let it = self.tmp();
            let (resume, more) = (self.label(), self.label());
            let mut o = if counted { format!("r{cnt} = 0;\n") } else { String::new() };
            if min > 0 {
                let _ = writeln!(o, "{looplab}: if (r{cnt} < {min}) goto {more};");
            } else {
                let _ = writeln!(o, "{looplab}:;");
            }
            let _ = write!(o, "r{ep} = pos; goto {done};\n{resume}: pos = r{ep};\n{more}:;\n{}r{it} = pos; {}\n{}", over(&quit), clear(caps), b.text);
            if nullable {
                let _ = writeln!(o, "if (pos == r{it}{}) goto {quit};", if min > 0 { format!(" && r{cnt} >= {min}") } else { String::new() });
            }
            let _ = writeln!(o, "{}goto {looplab};\n{itf}: goto {quit};\n{done}:;", if counted { format!("r{cnt}++; ") } else { String::new() });
            return Code { text: o, resume, det: false };
        }
        // the general loop: each iteration pushes the state of the one before
        let mut frame: Vec<String> = vec![format!("r{ip}")];
        frame.extend(self.state[st1..].iter().map(|r| format!("r{r}")));
        frame.extend((caps.0..caps.1).flat_map(|k| [format!("s{k}"), format!("e{k}")]));
        self.pushes += 1;
        let n = frame.len();
        let push = format!("if (sp + {n} > cap) k = tsn2_rx_grow(sp + {n}, &cap); {}sp += {n};", frame.iter().enumerate().map(|(i, r)| format!("k[sp + {i}] = {r}; ")).collect::<String>());
        let pop = format!("sp -= {n}; {}", frame.iter().enumerate().map(|(i, r)| format!("{r} = k[sp + {i}]; ")).collect::<String>());
        let same = if nullable { format!("if (pos == r{ip}{}) goto {};\n", if min > 0 { format!(" && r{cnt} >= {min}") } else { String::new() }, b.resume) } else { String::new() };
        let resume = self.label();
        if greedy {
            let _ = writeln!(self.later, "{resume}: if (r{cnt} == 0) goto {fail}; r{cnt}--; goto {};", b.resume);
            let short = if min > 0 { format!("if (r{cnt} < {min}) goto {resume};\n") } else { String::new() };
            let o = format!(
                "r{cnt} = 0;\n{looplab}:;\n{}{push}\nr{ip} = pos; {}\n{}{same}r{cnt}++; goto {looplab};\n{itf}: pos = r{ip}; {pop}\n{short}{done}:;\n",
                over(&done),
                clear(caps),
                b.text
            );
            return Code { text: o, resume, det: false };
        }
        let ep = self.reg();
        let (more, quit) = (self.label(), self.label());
        let check = if min > 0 { format!("if (r{cnt} < {min}) goto {more};\n") } else { String::new() };
        let _ = writeln!(self.later, "{quit}: if (r{cnt} == 0) goto {fail}; r{cnt}--; goto {};", b.resume);
        let o = format!(
            "r{cnt} = 0;\n{looplab}:;\n{check}r{ep} = pos; goto {done};\n{resume}: pos = r{ep};\n{more}:;\n{}{push}\nr{ip} = pos; {}\n{}{same}r{cnt}++; goto {looplab};\n{itf}: {pop}goto {quit};\n{done}:;\n",
            over(&quit),
            clear(caps),
            b.text
        );
        Code { text: o, resume, det: false }
    }

    /// `body?` / `body??`
    #[allow(clippy::too_many_arguments)]
    fn opt(&mut self, greedy: bool, body: &Node, caps: (u32, u32), nullable: bool, d: Dir, fail: &str, f: Option<Fol>) -> Code {
        let done = self.label();
        // (an empty iteration fails after the body: then nothing is known of what follows it)
        let bf = if nullable { None } else { f.clone() };
        if !greedy {
            let (p, t) = (self.reg(), self.reg());
            let b = self.emit(body, d, fail, bf);
            let resume = self.label();
            let same = if nullable { format!("if (pos == r{p}) goto {};\n", b.resume) } else { String::new() };
            let o = format!("r{p} = pos; r{t} = 0; goto {done};\n{resume}: if (r{t}) goto {}; r{t} = 1; pos = r{p};\n{}{same}{done}:;\n", b.resume, b.text);
            return Code { text: o, resume, det: false };
        }
        let skip = self.label();
        let p = self.tmp();
        let st = self.state.len();
        let excl = d == Dir::Fwd && !nullable && f.as_ref().is_some_and(|f| f.end || self.first(body).0.disjoint(&f.set));
        let b = self.emit(body, d, &skip, bf);
        if excl && b.det {
            // without the body the rest could not match here either
            let resume = self.undo(caps, fail);
            return Code { text: format!("r{p} = pos;\n{}goto {done};\n{skip}: pos = r{p};\n{done}:;\n", b.text), resume, det: true };
        }
        self.state.insert(st, p);
        let t = self.reg();
        let resume = self.label();
        let same = if nullable { format!("if (pos == r{p}) goto {};\n", b.resume) } else { String::new() };
        let _ = writeln!(self.later, "{resume}: if (r{t}) goto {}; goto {fail};", b.resume);
        Code { text: format!("r{p} = pos;\n{}{same}r{t} = 1; goto {done};\n{skip}: pos = r{p}; r{t} = 0;\n{done}:;\n", b.text), resume, det: false }
    }

    #[allow(clippy::too_many_arguments)]
    fn rep_set(&mut self, min: u32, max: Option<u32>, greedy: bool, s: &Set, d: Dir, fail: &str, f: Option<Fol>) -> Code {
        let fwd = d == Dir::Fwd;
        let t = self.test(s);
        if greedy {
            let lim = match (max, fwd) {
                (None, true) => "len".to_string(),
                (None, false) => "0".to_string(),
                (Some(m), true) => format!("(len - pos > {m} ? pos + {m} : len)"),
                (Some(m), false) => format!("(pos > {m} ? pos - {m} : 0)"),
            };
            let scan = match (t.as_str(), fwd) {
                ("1", _) => format!("pos = {lim};\n"),
                (_, true) if max.is_none() => format!("while (pos < len && (c = s[pos], {t})) pos++;\n"),
                (_, false) if max.is_none() => format!("while (pos > 0 && (c = s[pos - 1], {t})) pos--;\n"),
                (_, true) => format!("t = {lim}; while (pos < t && (c = s[pos], {t})) pos++;\n"),
                (_, false) => format!("t = {lim}; while (pos > t && (c = s[pos - 1], {t})) pos--;\n"),
            };
            let (lt, sign) = if fwd { ("<", "+") } else { (">", "-") };
            if max == Some(min) || fwd && self.keeps(s, min, &f) {
                if min == 0 {
                    return Code { text: scan, resume: fail.to_string(), det: true };
                }
                let lo = self.tmp();
                return Code { text: format!("r{lo} = pos {sign} {min};\n{scan}if (pos {lt} r{lo}) goto {fail};\n"), resume: fail.to_string(), det: true };
            }
            let (lo, cur) = (self.reg(), self.reg());
            let (done, resume) = (self.label(), self.label());
            let o = format!("r{lo} = pos {sign} {min};\n{scan}if (pos {lt} r{lo}) goto {fail};\nr{cur} = pos;\n{done}:;\n");
            let le = if fwd { "<=" } else { ">=" };
            let step = if fwd { "--" } else { "++" };
            let _ = writeln!(self.later, "{resume}: if (r{cur} {le} r{lo}) goto {fail}; pos = {step}r{cur}; goto {done};");
            return Code { text: o, resume, det: false };
        }
        let mut o = String::new();
        if min > 0 {
            let one = self.one(s, d, fail);
            let m = self.tmp();
            let _ = writeln!(o, "for (r{m} = 0; r{m} < {min}; r{m}++) {{ {one} }}");
        }
        let ep = self.reg();
        let (done, resume) = (self.label(), self.label());
        let cap = max.map(|m| (self.reg(), m - min));
        let one = self.one(s, d, fail);
        if let Some((b, _)) = cap {
            let _ = write!(o, "r{b} = pos; ");
        }
        let _ = writeln!(o, "r{ep} = pos;\n{done}:;");
        let full = cap.map_or(String::new(), |(b, m)| if fwd { format!("if (r{ep} - r{b} >= {m}) goto {fail}; ") } else { format!("if (r{b} - r{ep} >= {m}) goto {fail}; ") });
        let _ = write!(self.later, "{resume}: {full}pos = r{ep};\n{one}r{ep} = pos; goto {done};\n");
        Code { text: o, resume, det: false }
    }
}

fn clear(caps: (u32, u32)) -> String {
    (caps.0..caps.1).map(|k| format!("s{k} = e{k} = -1; ")).collect()
}

fn c_bytes(v: &[u32]) -> String {
    v.iter()
        .map(|&c| match c as u8 {
            b'"' | b'\\' | b'?' => format!("\\{}", c as u8 as char),
            32..=126 => (c as u8 as char).to_string(),
            _ => format!("\\{c:03o}"),
        })
        .collect()
}

fn fnv(s: &str) -> u64 {
    s.bytes().fold(0xcbf29ce484222325, |h, b| (h ^ b as u64).wrapping_mul(0x100000001b3))
}

/// One matcher function.
fn function(name: &str, re: &rp::Regex, max: u32, tables: &mut std::collections::BTreeMap<String, String>) -> String {
    let ast = simplify(&re.ast, max);
    let mut e = Em { max, multiline: re.flags.multiline, icase: re.flags.icase, unicode: re.flags.unicode, later: String::new(), labels: 0, regs: 0, state: Vec::new(), pushes: 0, tables: Default::default() };
    let ml = min_len(&ast);
    let anch = !re.flags.multiline && anchored(&ast);
    let mut init = String::new();
    let sticky = re.flags.sticky;
    // a loop the pattern starts with: after a failure the starts inside the characters it took fail too
    let mut lead = None;
    let mut body = match &ast {
        Node::Seq(v) if !anch && !sticky && !any(&ast, &|n| matches!(n, Node::BackRef(_))) => match &v[0] {
            Node::Rep { min, max: None, greedy: true, body, .. } if matches!(**body, Node::Set(_)) => {
                let r = e.tmp();
                lead = Some(r);
                let f = e.fol_seq(&v[1..], end());
                let Node::Set(s) = &**body else { unreachable!() };
                let keeps = e.keeps(s, *min, &f);
                let t = e.test(s);
                let mut c = e.emit(&v[0], Dir::Fwd, NEXT, f);
                // (where the run of its characters ends)
                let scan = if t == "1" { format!("r{r} = len;\n") } else { format!("r{r} = start; while (r{r} < len && (c = s[r{r}], {t})) r{r}++;\n") };
                let _ = keeps;
                c.text.insert_str(0, &scan);
                let x = e.emit(&Node::Seq(v[1..].to_vec()), Dir::Fwd, &c.resume.clone(), end());
                c.text += &x.text;
                c.text
            }
            _ => e.emit(&ast, Dir::Fwd, NEXT, end()).text,
        },
        _ => e.emit(&ast, Dir::Fwd, NEXT, end()).text,
    };
    for k in 1..re.ncap {
        let _ = write!(init, "s{k} = e{k} = -1; ");
    }
    // the scan to the next possible start
    let mut scan = String::new();
    if !sticky && !anch {
        let mut pre = Vec::new();
        prefix(&ast, &mut pre);
        let (f, nullable) = e.first(&ast);
        if pre.len() >= 2 && max == 255 {
            scan = format!("start = tsn2_rx_find8(s, start, len, \"{}\", {}); if (start < 0) return 0;\n", c_bytes(&pre), pre.len());
        } else if !nullable && f.upto(255).count() < 250 {
            match f.one() {
                Some(c) if max == 255 => scan = format!("{{ const void *q = start < len ? memchr(s + start, {c}, (size_t)(len - start)) : 0; if (!q) return 0; start = (int)((const uint8_t *)q - s); }}\n"),
                _ => {
                    let t = e.test(&f);
                    scan = format!("while (start < len && (c = s[start], !({t}))) start++;\n");
                }
            }
        }
    }
    let (ty, fail) = (if max == 255 { "uint8_t" } else { "uint16_t" }, if anch || sticky { "return 0;" } else { ";" });
    let mut o = format!("static int {name}(const {ty} *s, int from, int len, int *off) {{\nint pos, t, start = from; unsigned c;");
    for r in 0..e.regs {
        let _ = write!(o, " int r{r};");
    }
    for k in 1..re.ncap {
        let _ = write!(o, " int s{k}, e{k};");
    }
    if e.pushes > 0 {
        o += " int *k = tsn2_rx_stk, sp, cap = tsn2_rx_cap;";
        init += "sp = 0; ";
    }
    o += "\n";
    if anch {
        o += "if (from != 0) return 0;\n";
    }
    let _ = write!(o, "for (;; start++) {{\n{scan}if (start > len - {ml}) return 0;\npos = start; {init}\n");
    body += "off[0] = start; off[1] = pos;";
    for k in 1..re.ncap {
        let _ = write!(body, " off[{}] = s{k}; off[{}] = e{k};", 2 * k, 2 * k + 1);
    }
    let _ = write!(o, "{body} return 1;\n{}NEXT: {fail}\n", e.later);
    if let Some(r) = lead {
        let _ = writeln!(o, "if (r{r} > start) start = r{r};");
    }
    o += "}\n}\n";
    tables.extend(e.tables);
    o
}

/// Is there a matcher for two-byte subjects. Not by default: it doubles the code (pi: 2189 patterns, +1.8 MB of text with both),
/// and two-byte subjects are the rarer case; libregexp serves them. TSN_V2_REGEX_C16=1 (the tests) makes them.
fn wide(re: &rp::Regex, want16: bool) -> bool {
    !re.flags.unicode && (want16 || wide_mode() == Wide::All)
}

/// (the small-pattern part of the heat rule: `small16`)
fn wide_small(re: &rp::Regex, len8: usize) -> bool {
    !re.flags.unicode && wide_mode() == Wide::Heat && len8 <= small16()
}

/// The C of the matcher `rx_<h>` (the program's definitions: tables, functions, descriptor).
/// `want16`: with the matcher for two-byte subjects (dropped when it is over MAX_TEXT); `small`: also when the one-byte
/// matcher is small (`small16`; the program's table only — the cap of predicted patterns counts one-byte matchers). → (C, tree, has rx16)
fn compile(h: &str, pattern: &str, flags: &str, want16: bool, small: bool) -> Option<(String, rp::Regex, bool)> {
    let re = rp::parse(pattern, flags)?;
    let mut tables = Default::default();
    let mut o = function(&format!("rx8_{h}"), &re, 255, &mut tables);
    if o.len() > MAX_TEXT {
        return None;
    }
    let mut has16 = false;
    if wide(&re, want16) || (small && wide_small(&re, o.len())) {
        let mut t16 = tables.clone();
        let o16 = function(&format!("rx16_{h}"), &re, 0xFFFF, &mut t16);
        if (if wide_mode() == Wide::All { o.len() + o16.len() } else { o16.len() }) <= MAX_TEXT {
            o += &o16;
            tables = t16;
            has16 = true;
        } else if wide_mode() == Wide::All {
            return None; // (as before the heat rule: a pattern is in both encodings or with the engine)
        }
    }
    // (several matchers of a file may use the same table)
    let t: String = tables.iter().map(|(n, d)| format!("#ifndef {n}\n#define {n} {n}\n{d}\n#endif\n")).collect();
    Some((t + &o, re, has16))
}

/// The program's matchers and the table the runtime finds them by. `consts`: (sname, text) of every string of the program,
/// marks among them. `ext`: declare the pattern strings `extern` first (split: they are defined in the units).
pub fn table(o: &mut String, consts: &[(String, &str)], ext: bool) {
    use super::emit_c::consts as ec;
    let mut tab: Vec<(u32, String)> = Vec::new();
    let want16: rustc_hash::FxHashSet<(&str, &str)> = consts.iter().filter_map(|(_, s)| unmark_wide(s)).collect();
    for (n, s) in consts {
        let Some((p, fl)) = unmark(s) else { continue };
        let h = &n[2..];
        let Some((text, re, has16)) = compile(h, p, fl, want16.contains(&(p, fl)), true) else { continue };
        let ks = ec::ks(&super::emit_c::sname(p));
        if ext {
            let _ = writeln!(o, "extern const TsnStr2 {ks};");
        }
        o.push_str(&text);
        let bits: String = fl.chars().map(|c| format!(" | TSN2_RXF_{c}")).collect();
        let names = if re.names.is_empty() {
            "0".to_string()
        } else {
            let mut v = vec![""; re.ncap as usize];
            for (n, k) in &re.names {
                v[*k as usize] = n;
            }
            format!("\"{}\"", v[1..].iter().map(|n| format!("{n}\\0")).collect::<String>())
        };
        let wide = if !has16 { "0".to_string() } else { format!("rx16_{h}") };
        let _ = writeln!(o, "static const TsnRx2 rx_{h} = {{ &{ks}, 0{bits}, {}, {names}, rx8_{h}, {wide} }};", re.ncap);
        tab.push((ec::hash(&super::emit_c::utf16_units(p)), h.to_string()));
    }
    tab.sort();
    let _ = writeln!(o, "const uint32_t tsn2_rxtab_n = {};\nconst TsnRx2 *const tsn2_rxtab[] = {{ {}0 }};", tab.len(), tab.iter().map(|t| format!("&rx_{}, ", t.1)).collect::<String>());
    // the patterns' hashes, in the same order: the search reads no pattern (each is a string constant elsewhere in
    // .rodata: a start's lookups would fault in their pages, REPORT-v2pi §41)
    let _ = writeln!(o, "const uint32_t tsn2_rxtab_h[] = {{ {}0 }};", tab.iter().map(|t| format!("{}u, ", t.0)).collect::<String>());
}
