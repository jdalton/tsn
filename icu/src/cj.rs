//! Word segmentation for Chinese and Japanese (Han, hiragana, katakana): rewritten from ICU4C 78's CjkBreakEngine::divideUpDictionaryRange (common/dictbe.cpp).
//! icu4x's own dictionary segmentation is "longest match", and segments differently from ICU4C (which does dynamic programming over each word's cost in the dictionary, with a separate cost scheme for katakana),
//! whereas Node uses ICU4C. The dictionary is the same one (ICU's cjdict, carried in icu4x's compile-time data, where the value is the cost).
//!
//! Usage: icu4x first segments by rules (the rule part is the same as ICU4C); then for each run of consecutive "CJK characters"
//! (this engine's character set [[:Han:][:Hiragana:][:Katakana:]ーｰﾞﾟ]), replace the break points icu4x produced inside the run
//! with the ones computed here. The break points at the two ends of the run come from the rules and are left untouched.
use alloc::vec::Vec;
use icu_collections::char16trie::Char16Trie;
use icu_segmenter::provider::DictionaryBreakData;

const MAX_WORD: usize = 20; // maxWordSize (code units)
const MAX_SNLP: u32 = 255;
const MAX_KATAKANA_LEN: usize = 8;
const MAX_KATAKANA_GROUP: usize = 20;

fn katakana_cost(n: usize) -> u32 {
    const COST: [u32; MAX_KATAKANA_LEN + 1] = [8192, 984, 408, 240, 204, 252, 300, 372, 480];
    if n > MAX_KATAKANA_LEN { 8192 } else { COST[n] }
}

fn is_katakana(c: u32) -> bool {
    (0x30A1..=0x30FE).contains(&c) && c != 0x30FB || (0xFF66..=0xFF9F).contains(&c)
}

fn is_hangul_syllable(c: u32) -> bool {
    (0xAC00..=0xD7A3).contains(&c)
}

/// The characters this engine handles: [[:Han:][:Hiragana:][:Katakana:]ーｰﾞﾟ].
pub fn in_cj_set(c: u32) -> bool {
    use icu_properties::props::Script;
    if c == 0x30FC || c == 0xFF70 || c == 0xFF9E || c == 0xFF9F {
        return true;
    }
    let Some(ch) = char::from_u32(c) else { return false };
    let s = icu_properties::CodePointMapData::<Script>::new().get(ch);
    s == Script::Han || s == Script::Hiragana || s == Script::Katakana
}

fn dict() -> Option<&'static Char16Trie<'static>> {
    match crate::dictdata::get(crate::dictdata::CJ)? {
        DictionaryBreakData::Char16Trie(t) => Some(t),
        _ => None,
    }
}

fn push_utf16(v: &mut Vec<u16>, c: u32) {
    if c >= 0x10000 {
        let c2 = c - 0x10000;
        v.push(0xD800 | (c2 >> 10) as u16);
        v.push(0xDC00 | (c2 & 0x3FF) as u16);
    } else {
        v.push(c as u16);
    }
}

fn decode(u: &[u16]) -> Vec<u32> {
    let mut out = Vec::with_capacity(u.len());
    let mut i = 0;
    while i < u.len() {
        let a = u[i] as u32;
        if (0xD800..0xDC00).contains(&a) && i + 1 < u.len() && (0xDC00..0xE000).contains(&(u[i + 1] as u32)) {
            out.push(0x10000 + ((a - 0xD800) << 10) + (u[i + 1] as u32 - 0xDC00));
            i += 2;
        } else {
            out.push(a);
            i += 1;
        }
    }
    out
}

/// cps[a..b] is a run of consecutive CJK characters (code points): return, in ascending order, the break points inside the run (excluding a and b), as indices into cps.
/// Same as ICU4C: when the run is not NFKC, normalize it piece by piece first, then map the break points back to the original text (only one is kept for break points that land on the same position).
pub fn breaks(cps_in: &[u32], a: usize, b: usize, out: &mut Vec<usize>) {
    let Some(trie) = dict() else { return };
    let seg = &cps_in[a..b];
    let mut cps: Vec<u32> = Vec::with_capacity(seg.len());
    let mut map: Vec<usize> = Vec::with_capacity(seg.len() + 1); // normalized code point → index in the original text
    let nfkc = icu_normalizer::ComposingNormalizerBorrowed::new_nfkc();
    let mut u16s: Vec<u16> = Vec::with_capacity(seg.len());
    for &c in seg {
        push_utf16(&mut u16s, c);
    }
    if nfkc.is_normalized_utf16(&u16s) {
        cps.extend_from_slice(seg);
        map.extend(a..b);
    } else {
        let mut k = 0;
        while k < seg.len() {
            let st = k;
            k += 1;
            while k < seg.len() && !nfkc_boundary_before(seg[k]) {
                k += 1;
            }
            let mut frag = Vec::new();
            for &c in &seg[st..k] {
                push_utf16(&mut frag, c);
            }
            let norm = nfkc.normalize_utf16(&frag);
            for c in decode(&norm) {
                cps.push(c);
                map.push(a + st);
            }
        }
    }
    map.push(b);
    let n = cps.len();
    let mut best = alloc::vec![u32::MAX; n + 1];
    let mut prev = alloc::vec![-1i64; n + 1];
    best[0] = 0;
    let mut cand: Vec<(usize, u32)> = Vec::new(); // (code point count, cost)
    let mut prev_kata = false;
    for i in 0..n {
        if best[i] == u32::MAX {
            continue; // ICU skips here; is_prev_katakana is not updated either
        }
        cand.clear();
        let mut cur = trie.cursor();
        let mut units = 0usize;
        for j in i..n {
            cur.step32(cps[j]);
            units += if cps[j] >= 0x10000 { 2 } else { 1 };
            let v = cur.value();
            let dead = cur.is_empty();
            if let Some(v) = v {
                cand.push((j - i + 1, v as u32));
                if dead {
                    break;
                }
            } else if dead {
                break;
            }
            if units >= MAX_WORD {
                break;
            }
        }
        if (cand.is_empty() || cand[0].0 != 1) && !is_hangul_syllable(cps[i]) {
            cand.push((1, MAX_SNLP));
        }
        for &(len, v) in &cand {
            let ns = best[i].wrapping_add(v);
            if ns < best[i + len] {
                best[i + len] = ns;
                prev[i + len] = i as i64;
            }
        }
        let kata = is_katakana(cps[i]);
        if !prev_kata && kata {
            let mut run = 1;
            while i + run < n && run < MAX_KATAKANA_GROUP && is_katakana(cps[i + run]) {
                run += 1;
            }
            if run < MAX_KATAKANA_GROUP {
                let ns = best[i].wrapping_add(katakana_cost(run));
                if ns < best[i + run] {
                    best[i + run] = ns;
                    prev[i + run] = i as i64;
                }
            }
        }
        prev_kata = kata;
    }
    let mut t: Vec<usize> = Vec::new();
    if best[n] == u32::MAX {
        t.push(n);
    } else {
        let mut i = n as i64;
        while i > 0 {
            t.push(i as usize);
            i = prev[i as usize];
        }
    }
    t.push(0);
    let mut last: Option<usize> = None;
    for &cp in t.iter().rev() {
        let pos = map[cp];
        if last.is_some_and(|l| pos <= l) {
            continue;
        }
        last = Some(pos);
        if pos != a && pos != b {
            out.push(pos);
        }
    }
}

/// NFKC's hasBoundaryBefore, restricted to this engine's character set: everything except the halfwidth voiced mark and semi-voiced mark (which normalize into a combining voiced mark that must join the preceding character).
fn nfkc_boundary_before(c: u32) -> bool {
    c != 0xFF9E && c != 0xFF9F
}
