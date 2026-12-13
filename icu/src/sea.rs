//! Word segmentation for Thai, Lao, Burmese, and Khmer: rewritten sentence by sentence from ICU4C 78's ThaiBreakEngine / LaoBreakEngine / BurmeseBreakEngine / KhmerBreakEngine
//! (divideUpDictionaryRange and PossibleWord in common/dictbe.cpp). icu4x's own dictionary segmentation is longest match, and segments differently from ICU4C
//! (which looks ahead three words, searches for a possible word head for unrecognized characters, does not break before combining marks, and handles Thai's ฯ / ๆ suffixes). The dictionary is the same one
//! (ICU's thaidict / laodict / burmesedict / khmerdict, carried in icu4x's compile-time data).
//! The four engines share the same algorithm; the only differences are the character set, an extra suffix-handling step for Thai, and whether the minimum span counts code points or code units (these scripts are all in the BMP, so there is no difference).
use alloc::vec::Vec;
use icu_collections::codepointinvlist::CodePointInversionList;
use icu_properties::props::{GeneralCategory, LineBreak, Script};
use icu_segmenter::provider::DictionaryBreakData;

const LOOKAHEAD: usize = 3;
const ROOT_COMBINE_THRESHOLD: usize = 3;
const PREFIX_COMBINE_THRESHOLD: usize = 3;
const MIN_WORD_SPAN: usize = 4;
const LIST_MAX: usize = 20;
const PAIYANNOI: u32 = 0x0E2F;
const MAIYAMOK: u32 = 0x0E46;

#[derive(Clone, Copy, PartialEq)]
pub enum Engine {
    Thai,
    Lao,
    Burmese,
    Khmer,
}

fn script_of(c: u32) -> Option<Script> {
    char::from_u32(c).map(|ch| icu_properties::CodePointMapData::<Script>::new().get(ch))
}

fn is_sa(c: u32) -> bool {
    char::from_u32(c).is_some_and(|ch| icu_properties::CodePointMapData::<LineBreak>::new().get(ch) == LineBreak::ComplexContext)
}

fn is_mark_cat(c: u32) -> bool {
    char::from_u32(c).is_some_and(|ch| {
        let g = icu_properties::CodePointMapData::<GeneralCategory>::new().get(ch);
        g == GeneralCategory::NonspacingMark || g == GeneralCategory::SpacingMark || g == GeneralCategory::EnclosingMark
    })
}

impl Engine {
    /// Which engine handles this character (ICU picks the engine by the character's script; each engine's character set is [[:script:]&[:LineBreak=SA:]]).
    pub fn of(c: u32) -> Option<Engine> {
        let e = match script_of(c)? {
            Script::Thai => Engine::Thai,
            Script::Lao => Engine::Lao,
            Script::Myanmar => Engine::Burmese,
            Script::Khmer => Engine::Khmer,
            _ => return None,
        };
        Some(e)
    }

    /// fSet: [[:script:]&[:LineBreak=SA:]]
    pub fn handles(self, c: u32) -> bool {
        Engine::of(c) == Some(self) && is_sa(c)
    }

    fn mark(self, c: u32) -> bool {
        c == 0x20 || (self.handles(c) && is_mark_cat(c))
    }

    fn end_word(self, c: u32) -> bool {
        match self {
            Engine::Thai => self.handles(c) && c != 0x0E31 && !(0x0E40..=0x0E44).contains(&c),
            Engine::Lao => self.handles(c) && !(0x0EC0..=0x0EC4).contains(&c),
            Engine::Burmese => self.handles(c),
            Engine::Khmer => self.handles(c) && c != 0x17D2,
        }
    }

    fn begin_word(self, c: u32) -> bool {
        match self {
            Engine::Thai => (0x0E01..=0x0E2E).contains(&c) || (0x0E40..=0x0E44).contains(&c),
            Engine::Lao => (0x0E81..=0x0EAE).contains(&c) || (0x0EDC..=0x0EDD).contains(&c) || (0x0EC0..=0x0EC4).contains(&c),
            Engine::Burmese => (0x1000..=0x102A).contains(&c),
            Engine::Khmer => (0x1780..=0x17B3).contains(&c),
        }
    }

    fn dict(self) -> Option<&'static DictionaryBreakData<'static>> {
        use crate::dictdata::*;
        get(match self {
            Engine::Thai => THAI,
            Engine::Lao => LAO,
            Engine::Burmese => BURMESE,
            Engine::Khmer => KHMER,
        })
    }
}

/// ICU4C's DictionaryMatcher::matches: walk the dictionary forward from start, recording the length of every prefix that is a word (up to 20),
/// until reaching max_len code units or until the dictionary can't continue. prefix is the number of code points walked (including the one that stopped the dictionary).
fn matches(d: &DictionaryBreakData, t: &[u32], start: usize, max_len: usize, cu: &mut [usize; LIST_MAX], cp: &mut [usize; LIST_MAX]) -> (usize, usize) {
    let mut count = 0;
    let mut matched = 0;
    match d {
        DictionaryBreakData::Char16Trie(trie) => {
            let mut cur = trie.cursor();
            for i in start..t.len() {
                cur.step32(t[i]);
                matched += 1;
                let len = i + 1 - start;
                let (v, dead) = (cur.value().is_some(), cur.is_empty());
                if v {
                    if count < LIST_MAX {
                        cu[count] = len;
                        cp[count] = matched;
                        count += 1;
                    }
                    if dead {
                        break;
                    }
                } else if dead {
                    break;
                }
                if len >= max_len {
                    break;
                }
            }
        }
        DictionaryBreakData::ZeroTrie { alphabet, trie } => {
            let alphabet: &CodePointInversionList = alphabet;
            let mut cur = trie.cursor();
            for i in start..t.len() {
                cur.step(alphabet.position32(t[i]).map(|p| p as u8).unwrap_or(0xFF));
                matched += 1;
                let len = i + 1 - start;
                let (v, dead) = (cur.take_value().is_some(), cur.is_empty());
                if v {
                    if count < LIST_MAX {
                        cu[count] = len;
                        cp[count] = matched;
                        count += 1;
                    }
                    if dead {
                        break;
                    }
                } else if dead {
                    break;
                }
                if len >= max_len {
                    break;
                }
            }
        }
    }
    (count, matched)
}

#[derive(Clone)]
struct PossibleWord {
    count: usize,
    prefix: usize,
    offset: isize,
    mark: isize,
    current: isize,
    cu: [usize; LIST_MAX],
    cp: [usize; LIST_MAX],
}

impl PossibleWord {
    fn new() -> Self {
        PossibleWord { count: 0, prefix: 0, offset: -1, mark: 0, current: 0, cu: [0; LIST_MAX], cp: [0; LIST_MAX] }
    }

    fn candidates(&mut self, pos: &mut usize, t: &[u32], d: &DictionaryBreakData, range_end: usize) -> usize {
        let start = *pos;
        if start as isize != self.offset {
            self.offset = start as isize;
            let (c, p) = matches(d, t, start, range_end - start, &mut self.cu, &mut self.cp);
            self.count = c;
            self.prefix = p;
            // ICU's matches leaves the position where it walked to; when no word is found, fall back to start
            *pos = start;
        }
        if self.count > 0 {
            *pos = start + self.cu[self.count - 1];
        }
        self.current = self.count as isize - 1;
        self.mark = self.current;
        self.count
    }

    fn accept_marked(&self, pos: &mut usize) -> usize {
        let l = self.cu[self.mark as usize];
        *pos = self.offset as usize + l;
        l
    }

    fn back_up(&mut self, pos: &mut usize) -> bool {
        if self.current > 0 {
            self.current -= 1;
            *pos = self.offset as usize + self.cu[self.current as usize];
            return true;
        }
        false
    }

    fn mark_current(&mut self) {
        self.mark = self.current;
    }

    fn marked_cp_len(&self) -> usize {
        self.cp[self.mark as usize]
    }
}

/// cps[a..b] is a run of characters handled by this engine: append the break points inside the run (excluding b; a is also never present) to out in ascending order.
pub fn breaks(e: Engine, cps: &[u32], a: usize, b: usize, out: &mut Vec<usize>) {
    let Some(d) = e.dict() else { return };
    let t = &cps[a..b];
    let range_end = t.len();
    // Not enough for two words (Thai counts code points: if it can't span 4 code points, don't break; the other three count code units: fewer than 4 means don't break)
    if range_end < MIN_WORD_SPAN || (e == Engine::Thai && range_end == MIN_WORD_SPAN) {
        return;
    }
    let mut found: Vec<usize> = Vec::new();
    let mut words = [PossibleWord::new(), PossibleWord::new(), PossibleWord::new()];
    let mut words_found: usize = 0;
    let mut pos = 0usize;
    while pos < range_end {
        let current = pos;
        let mut cp_len = 0usize;
        let mut cu_len = 0usize;
        let cands = words[words_found % LOOKAHEAD].candidates(&mut pos, t, d, range_end);
        if cands == 1 {
            cu_len = words[words_found % LOOKAHEAD].accept_marked(&mut pos);
            cp_len = words[words_found % LOOKAHEAD].marked_cp_len();
            words_found += 1;
        } else if cands > 1 {
            'best: {
                if pos >= range_end {
                    break 'best;
                }
                loop {
                    if words[(words_found + 1) % LOOKAHEAD].candidates(&mut pos, t, d, range_end) > 0 {
                        words[words_found % LOOKAHEAD].mark_current();
                        if pos >= range_end {
                            break 'best;
                        }
                        loop {
                            if words[(words_found + 2) % LOOKAHEAD].candidates(&mut pos, t, d, range_end) > 0 {
                                words[words_found % LOOKAHEAD].mark_current();
                                break 'best;
                            }
                            if !words[(words_found + 1) % LOOKAHEAD].back_up(&mut pos) {
                                break;
                            }
                        }
                    }
                    if !words[words_found % LOOKAHEAD].back_up(&mut pos) {
                        break;
                    }
                }
            }
            cu_len = words[words_found % LOOKAHEAD].accept_marked(&mut pos);
            cp_len = words[words_found % LOOKAHEAD].marked_cp_len();
            words_found += 1;
        }
        let mut uc: u32;
        if pos < range_end && cp_len < ROOT_COMBINE_THRESHOLD {
            if words[words_found % LOOKAHEAD].candidates(&mut pos, t, d, range_end) == 0
                && (cu_len == 0 || words[words_found % LOOKAHEAD].prefix < PREFIX_COMBINE_THRESHOLD)
            {
                // Find a possible word boundary
                let mut remaining = range_end as isize - (current + cu_len) as isize;
                let mut chars = 0usize;
                loop {
                    let pc = t[pos];
                    pos += 1;
                    chars += 1;
                    remaining -= 1;
                    if remaining <= 0 {
                        break;
                    }
                    uc = t[pos];
                    if e.end_word(pc) && e.begin_word(uc) {
                        let n = words[(words_found + 1) % LOOKAHEAD].candidates(&mut pos, t, d, range_end);
                        pos = current + cu_len + chars;
                        if n > 0 {
                            break;
                        }
                    }
                }
                if cu_len == 0 {
                    words_found += 1;
                }
                cu_len += chars;
            } else {
                pos = current + cu_len;
            }
        }
        // Don't break before a combining mark
        while pos < range_end && e.mark(t[pos]) {
            pos += 1;
            cu_len += 1;
        }
        // Thai: when what follows is not a dictionary word, ฯ (PAIYANNOI) and ๆ (MAIYAMOK) are counted into the previous word
        if e == Engine::Thai && pos < range_end && cu_len > 0 {
            if words[words_found % LOOKAHEAD].candidates(&mut pos, t, d, range_end) == 0 && {
                uc = t[pos];
                uc == PAIYANNOI || uc == MAIYAMOK
            } {
                if uc == PAIYANNOI {
                    let prev = t[pos - 1];
                    if !(prev == PAIYANNOI || prev == MAIYAMOK) {
                        pos += 1;
                        cu_len += 1;
                        uc = if pos < t.len() { t[pos] } else { 0 };
                    }
                }
                if uc == MAIYAMOK {
                    if t[pos - 1] != MAIYAMOK {
                        pos += 1;
                        cu_len += 1;
                    }
                }
            } else {
                pos = current + cu_len;
            }
        }
        if cu_len > 0 {
            found.push(current + cu_len);
        }
    }
    if found.last().is_some_and(|&x| x >= range_end) {
        found.pop();
    }
    for f in found {
        out.push(a + f);
    }
}
