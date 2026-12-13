//! The entry check of a function's contract (predict_contract.rs, docs/design-v2-ir.md §11): at the start of the body, once,
//! for both entries (direct calls from code the solve does not prove may pass any `this`). rt/tsn2_contract.h.
use super::lir::{LExc, LOp, LTy, Sp};
use super::lir_opt::OOp;
use super::mir::{self, Op};
use super::predict::IPred;
use super::predict::contract::{CAP_MAX, OnFail};

pub(super) fn entry(s: &mut Sp) {
    // (an assumed contract that falls back to the generic body: its caller's guard checks, `guard`)
    if s.pred.contract.as_ref().is_some_and(|c| c.on_fail == OnFail::Generic) {
        return;
    }
    check(s, false);
}

/// For a guarded clone (Contract::on_fail Generic, w-v2ago): the contract's check as a value, TSN2_TRUE when `this` passes,
/// TSN2_FALSE otherwise (never throws; the same cache as the entry check). None: no contract with keys or methods.
#[allow(dead_code)]
pub(super) fn guard(s: &mut Sp) -> Option<super::lir::LVal> {
    check(s, true)
}

fn check(s: &mut Sp, as_value: bool) -> Option<super::lir::LVal> {
    let c = s.pred.contract.as_ref().filter(|c| !c.keys.is_empty() || !c.methods.is_empty())?;
    // (a `$` in a key or name is written as the octal escape: the text is an OOp::Raw template, where `$<n>` names operand n;
    // a key "$2" previously triggered an index out of bounds in acccount::raw_text)
    let q = |x: &str| format!("\"{}\"", x.replace('\\', "\\\\").replace('"', "\\\"").replace('$', "\\044"));
    let t = s.push(LTy::V, LOp::This);
    // new.target TSN2_TRUE (never a value of a method's new.target): the caller's check covered this one (`finish`)
    let nt = s.push(LTy::V, LOp::NewTarget);
    let mut xs = vec![t, nt];
    let mut ks: Vec<String> = Vec::new();
    let mut pv: Vec<String> = Vec::new();
    let mut wr = String::new();
    for (k, &w) in c.keys.iter().zip(&c.writes) {
        match k.strip_prefix('\u{1}') {
            // a private name: the method's own environment cell holding it (else only "some private name")
            Some(e) => {
                ks.push("NULL".into());
                match e.parse::<u32>() {
                    Ok(e) => {
                        let cell = s.push(LTy::Cell, LOp::EnvCell(e));
                        xs.push(s.push(LTy::V, LOp::LoadCell(cell)));
                        pv.push(format!("${}", xs.len() - 1));
                        wr.push('c');
                    }
                    Err(_) => wr.push('u'),
                }
            }
            None => {
                ks.push(q(k));
                wr.push(if w { 'w' } else { 'r' });
            }
        }
    }
    let ms: Vec<String> = c.methods.iter().map(|(k, _)| q(k)).collect();
    let es: Vec<String> = c.methods.iter().map(|(_, d)| format!("(TsnCode2)e_{:016x}", d.0)).collect();
    // (the constant part is static data: the call site passes two pointers and the private names' values)
    let arr = |t: &str, n: &str, xs: &[String]| if xs.is_empty() { String::new() } else { format!("static const {t} {n}[] = {{{}}}; ", xs.join(", ")) };
    let text = format!(
        "({{ static TsnCtrC2 c_; {}{}{}static const TsnCtr2 d_ = {{{}, {}, {}, {}, \"{}\", {}, {}, {}}}; TsnV t_ = $0; if (__builtin_expect($1 != TSN2_TRUE && (!tsn2_isobj(t_) || tsn2_o(t_)->hc != c_.hc || c_.ep != tsn2_proto_epoch), 0)) tsn2_ctr_slow(t_, &c_, &d_, {}); {}TSN2_UNDEF; }})",
        arr("char *const", "ks_", &ks),
        arr("char *const", "ms_", &ms),
        arr("TsnCode2", "es_", &es),
        q(&c.name),
        c.apply as u8,
        ks.len(),
        ms.len(),
        wr,
        if ks.is_empty() { "NULL" } else { "ks_" },
        if ms.is_empty() { "NULL" } else { "ms_" },
        if es.is_empty() { "NULL" } else { "es_" },
        if pv.is_empty() { "NULL".to_string() } else { format!("(const TsnV[]){{{}}}", pv.join(", ")) },
        if c.apply { "" } else { "tsn2_ctr_cnt[0]++; " }
    );
    if as_value {
        let cache = text.split("TsnV t_ = $0;").next().unwrap_or("").to_string();
        let pv = if pv.is_empty() { "NULL".to_string() } else { format!("(const TsnV[]){{{}}}", pv.join(", ")) };
        let text = format!("{cache}TsnV t_ = $0; ($1 == TSN2_TRUE || (tsn2_isobj(t_) && tsn2_o(t_)->hc == c_.hc && c_.ep == tsn2_proto_epoch) || tsn2_ctr_pass(t_, &c_, &d_, {pv})) ? TSN2_TRUE : TSN2_FALSE; }})");
        return Some(s.push(LTy::V, LOp::Opt(OOp::Raw(text, xs, true))));
    }
    let l = s.push(LTy::V, LOp::Opt(OOp::Raw(text, xs, !c.apply)));
    if c.apply {
        s.out.blocks[s.cur].insts.last_mut().unwrap().exc = LExc::Ret;
    }
    Some(l)
}

/// A private field / brand of the contract's `this` at its slot (IPred::InstSlot proven on PrivGet / PrivSet).
pub(super) fn inst(s: &mut Sp, i: &mir::Inst) -> bool {
    if !s.pred.contract.as_ref().is_some_and(|c| c.apply) {
        return false;
    }
    let Some(IPred::InstSlot(_, slot, true)) = s.pred.insts.get(&i.dst) else { return false };
    // (a public key: only the contract's own, on `this`, past slot 30; the solver's proven slots stay InstGet / InstSet)
    let is_this = |v: mir::ValId| s.m.blocks.iter().flat_map(|b| b.insts.iter()).any(|j| j.dst == v && matches!(j.op, Op::This));
    if let Op::GetProp(o, _) | Op::SetProp(o, _, _) = &i.op
        && ((*slot as usize) < CAP_MAX - 1 || !is_this(*o))
    {
        return false;
    }
    // slots CAP_MAX-1.. of a class with more keys than CAP_MAX inline slots: out of line (the entry check saw capacity
    // CAP_MAX, overflowed)
    let m = CAP_MAX as u32 - 1;
    let at = if *slot < m { format!("tsn2_o($0)->s[{slot}]") } else { format!("((TsnV *)(uintptr_t)tsn2_o($0)->s[{m}])[{}]", slot - m) };
    let (text, xs) = match &i.op {
        Op::Class(mir::ClassOp::PrivGet(_), xs) => (format!("({at})"), vec![s.to(xs[0], LTy::V)]),
        Op::GetProp(o, _) => (format!("({at})"), vec![s.to(*o, LTy::V)]),
        Op::Class(mir::ClassOp::PrivSet(_), xs) => (format!("({{ TsnV *s_ = &{at}; TsnV x_ = $1; *s_ = x_; if (tsn2_isheapv(x_)) tsn2_wb(s_); TSN2_UNDEF; }})"), vec![s.to(xs[0], LTy::V), s.to(xs[2], LTy::V)]),
        Op::SetProp(o, _, v) => (format!("({{ TsnV *s_ = &{at}; TsnV x_ = $1; *s_ = x_; if (tsn2_isheapv(x_)) tsn2_wb(s_); TSN2_UNDEF; }})"), vec![s.to(*o, LTy::V), s.to(*v, LTy::V)]),
        _ => return false,
    };
    let l = s.push(LTy::V, LOp::Opt(OOp::Raw(text, xs, true)));
    s.map[i.dst as usize] = l;
    true
}

fn trust_priv() -> bool {
    static ON: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    *ON.get_or_init(|| !std::env::var("TSN_V2_TRUSTPRIV").is_ok_and(|v| v == "0"))
}

/// Calls of trusted callees (Contract::trusted) on this function's own `this`: past their check (new.target TSN2_TRUE).
pub(super) fn finish(s: &mut Sp) {
    let Some(c) = s.pred.contract.as_ref().filter(|c| c.apply && !c.trusted.is_empty()) else { return };
    let this: Vec<u32> = s.m.blocks.iter().flat_map(|b| b.insts.iter()).filter(|i| matches!(i.op, Op::This)).map(|i| s.map[i.dst as usize]).collect();
    for b in &mut s.out.blocks {
        for i in &mut b.insts {
            // `this.#m(...)`: the private method's function, called directly when it is an object (CallMaybe: the cell
            // before the class initialized it is not)
            // (TSN_V2_TRUSTPRIV=0: not; A/B runs only)
            if let LOp::Opt(OOp::CallMaybe { d, f, this: Some(t), args, ret }) = &i.op
                && trust_priv()
                && c.trusted.contains(d)
                && this.contains(t)
            {
                let mut xs = vec![*t, *f];
                let a: String = args.iter().map(|&x| {
                    xs.push(x);
                    format!(", ${}", xs.len() - 1)
                }).collect();
                let none = if *ret == LTy::V { "TSN2_UNDEF" } else { "0" };
                let text = format!("(__builtin_expect(tsn2_isobj($1), 1) ? f_{:016x}(((TsnFn2 *)tsn2_o($1))->env, $0, TSN2_TRUE{a}) : (tsn2_call($1, $0, 0, NULL), {none}))", d.0);
                i.op = LOp::Opt(OOp::Raw(text, xs, false));
                continue;
            }
            let LOp::Opt(OOp::Call { d, env, this: Some(t), args }) = &i.op else { continue };
            if !c.trusted.contains(d) || !this.contains(t) {
                continue;
            }
            let mut xs = vec![*t];
            let env = match env {
                Some(f) => {
                    xs.push(*f);
                    "((TsnFn2 *)tsn2_o($1))->env".to_string()
                }
                None => "NULL".to_string(),
            };
            let a: String = args.iter().map(|&x| {
                xs.push(x);
                format!(", ${}", xs.len() - 1)
            }).collect();
            let text = format!("f_{:016x}({env}, $0, TSN2_TRUE{a})", d.0);
            i.op = LOp::Opt(OOp::Raw(text, xs, false));
        }
    }
}
