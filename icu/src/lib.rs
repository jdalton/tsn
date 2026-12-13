//! tsn's native half of Intl: segmentation, number formatting, and language tags via icu4x (compile-time data). A static library libtsn_icu.a linked on demand.
//! It is only linked when a program uses Intl.Segmenter / Intl.NumberFormat / Intl.Locale / Intl.getCanonicalLocales (the generated C includes tsn_icu.h)
//! (tools/cc-gc.sh, tests/*.sh follow the net/ approach). The C interface is in rt/tsn_icu.h, and is all here:
//!
//!   ptrdiff_t tsn_icu_dict(const uint32_t *cps, size_t n, uint32_t *out);
//!     The dictionary half of Intl.Segmenter word segmentation (the rule half is in rt/tsn_segment.h): see tsn_icu_dict below.
//!   size_t tsn_icu_number(double x, const int32_t *opt, uint8_t *out, size_t cap);
//!     Formats x into an en number text (UTF-8) according to opt (see NumOpt), returning the length (only cap bytes are written when it exceeds cap).
//!   ptrdiff_t tsn_icu_locale(int op, const uint8_t *s, size_t n, uint8_t *out, size_t cap);
//!     op 0 = canonicalize (Intl.getCanonicalLocales), 1 = maximize, 2 = minimize. Returns -1 when the input is not a valid language tag.
//!
//! Does not use std (no_std + alloc, memory goes through C's malloc): so the built .a only depends on malloc / free / abort,
//! and can be built on a machine with newer glibc and linked on a machine with older glibc. Panics always abort.
#![no_std]
extern crate alloc;

#[cfg(feature = "cjdict")]
mod cj;
mod dictdata;
mod sea;

use alloc::vec::Vec;
use core::alloc::{GlobalAlloc, Layout};
use core::fmt::Write as _;
use fixed_decimal::{Decimal, FloatPrecision, Sign, SignDisplay, SignedRoundingMode, UnsignedRoundingMode};
use icu_decimal::options::{DecimalFormatterOptions, GroupingStrategy};
use icu_decimal::DecimalFormatter;
use icu_locale::{Locale, LocaleCanonicalizer, LocaleExpander};
use writeable::Writeable;

extern "C" {
    fn malloc(n: usize) -> *mut u8;
    fn free(p: *mut u8);
    fn realloc(p: *mut u8, n: usize) -> *mut u8;
    fn aligned_alloc(align: usize, n: usize) -> *mut u8;
    fn abort() -> !;
}

struct CAlloc;
unsafe impl GlobalAlloc for CAlloc {
    unsafe fn alloc(&self, l: Layout) -> *mut u8 {
        if l.align() <= 16 {
            malloc(l.size().max(1))
        } else {
            aligned_alloc(l.align(), (l.size() + l.align() - 1) / l.align() * l.align())
        }
    }
    unsafe fn dealloc(&self, p: *mut u8, _l: Layout) {
        free(p)
    }
    unsafe fn realloc(&self, p: *mut u8, l: Layout, n: usize) -> *mut u8 {
        if l.align() <= 16 {
            realloc(p, n.max(1))
        } else {
            let q = self.alloc(Layout::from_size_align_unchecked(n, l.align()));
            if !q.is_null() {
                core::ptr::copy_nonoverlapping(p, q, l.size().min(n));
                free(p);
            }
            q
        }
    }
}
#[global_allocator]
static A: CAlloc = CAlloc;

#[panic_handler]
fn on_panic(_: &core::panic::PanicInfo) -> ! {
    unsafe { abort() }
}

// The precompiled core / compiler_builtins are built with unwinding enabled, leaving references to rust_eh_personality;
// here panics always abort, so it is never actually used — provide an empty symbol to let linking succeed.
#[no_mangle]
pub extern "C" fn rust_eh_personality() {}

// ---------- Segmentation: the dictionary half ----------

/// Follows ICU4C's RuleBasedBreakIterator::DictionaryCache::populateDictionary: given a run cps[0..n) produced by the rules (code points;
/// those with bit 31 set are characters the rule table marks as "needs dictionary"), find the dictionary-requiring characters inside and hand them to the corresponding engine.
/// Writes the break points inside the run (indices into cps, excluding 0 and n) into out (at least n of them) in ascending order, returning the count;
/// (returns -1 to mean an engine that isn't implemented yet was hit; currently CJK, Thai, Lao, Burmese, and Khmer are all implemented, so it never returns -1.)
#[no_mangle]
pub unsafe extern "C" fn tsn_icu_dict(cps: *const u32, n: usize, out: *mut u32) -> isize {
    let raw = core::slice::from_raw_parts(cps, n);
    let cp: Vec<u32> = raw.iter().map(|c| c & 0x1F_FFFF).collect();
    let mut found: Vec<usize> = Vec::new();
    let mut i = 0;
    while i < n {
        if raw[i] & 0x8000_0000 == 0 {
            i += 1;
            continue;
        }
        let c = cp[i];
        #[cfg(feature = "cjdict")]
        if cj::in_cj_set(c) {
            let st = i;
            while i < n && cj::in_cj_set(cp[i]) {
                i += 1;
            }
            cj::breaks(&cp, st, i, &mut found);
            continue;
        }
        if let Some(e) = sea::Engine::of(c).filter(|e| e.handles(c)) {
            let st = i;
            while i < n && e.handles(cp[i]) {
                i += 1;
            }
            sea::breaks(e, &cp, st, i, &mut found);
            continue;
        }
        i += 1; // no engine (ICU's UnhandledEngine): don't break
    }
    let out = core::slice::from_raw_parts_mut(out, n);
    for (k, &b) in found.iter().enumerate() {
        out[k] = b as u32;
    }
    found.len() as isize
}

// ---------- Numbers ----------

/// Options for tsn_icu_number (indices into the int32 array). Option checking and defaults are on the TS side (lib/classes/intl.ts); here we just follow them.
/// 0 minInt; 1 minFrac; 2 maxFrac; 3 minSig; 4 maxSig (0 = by fraction digits); 5 roundingMode (ECMA-402's nine modes, see rounding_mode);
/// 6 grouping (0 always, 1 min2, 2 never group, 3 auto); 7 signDisplay (0 auto, 1 always, 2 exceptZero, 3 negative, 4 never);
/// 8 power of ten to multiply by (2 for percent); 9 trailing zeros (0 auto, 1 stripIfInteger).
const NOPT: usize = 10;

fn rounding_mode(m: i32) -> SignedRoundingMode {
    use SignedRoundingMode as S;
    use UnsignedRoundingMode as U;
    match m {
        0 => S::Ceil,
        1 => S::Floor,
        2 => S::Unsigned(U::Expand),
        3 => S::Unsigned(U::Trunc),
        4 => S::HalfCeil,
        5 => S::HalfFloor,
        7 => S::Unsigned(U::HalfTrunc),
        8 => S::Unsigned(U::HalfEven),
        _ => S::Unsigned(U::HalfExpand),
    }
}

struct Buf<'a> {
    out: &'a mut [u8],
    len: usize,
}
impl core::fmt::Write for Buf<'_> {
    fn write_str(&mut self, s: &str) -> core::fmt::Result {
        for &b in s.as_bytes() {
            if self.len < self.out.len() {
                self.out[self.len] = b;
            }
            self.len += 1;
        }
        Ok(())
    }
}

#[no_mangle]
pub unsafe extern "C" fn tsn_icu_number(x: f64, opt: *const i32, out: *mut u8, cap: usize) -> usize {
    let o = core::slice::from_raw_parts(opt, NOPT);
    let mut buf = Buf { out: core::slice::from_raw_parts_mut(out, cap), len: 0 };
    let neg = x.is_sign_negative();
    let sd = match o[7] {
        1 => SignDisplay::Always,
        2 => SignDisplay::ExceptZero,
        3 => SignDisplay::Negative,
        4 => SignDisplay::Never,
        _ => SignDisplay::Auto,
    };
    if x.is_nan() || x.is_infinite() {
        // NaN only carries "+" when signDisplay is always (exceptZero does not, same as ICU); infinities follow signDisplay
        let sign = if x.is_nan() {
            if sd == SignDisplay::Always { "+" } else { "" }
        } else {
            match (sd, neg) {
                (SignDisplay::Never, _) => "",
                (_, true) => "-",
                (SignDisplay::Always | SignDisplay::ExceptZero, false) => "+",
                _ => "",
            }
        };
        let _ = buf.write_str(sign);
        let _ = buf.write_str(if x.is_nan() { "NaN" } else { "∞" });
        return buf.len;
    }
    let mut d = match Decimal::try_from_f64(x, FloatPrecision::RoundTrip) {
        Ok(d) => d,
        Err(_) => abort(),
    };
    d.absolute.multiply_pow10(o[8] as i16);
    let mode = rounding_mode(o[5]);
    if o[4] > 0 {
        // Significant digits: the highest position is m; keep maxSig digits, pad up to minSig digits
        if !d.absolute.is_zero() {
            let m = d.absolute.nonzero_magnitude_start();
            d.round_with_mode(m - o[4] as i16 + 1, mode);
        }
        d.absolute.trim_end();
        let m = if d.absolute.is_zero() { 0 } else { d.absolute.nonzero_magnitude_start() };
        let lo = m - o[3] as i16 + 1;
        if lo < 0 {
            d.absolute.pad_end(lo);
        }
    } else {
        d.round_with_mode(-(o[2] as i16), mode);
        d.absolute.trim_end();
        d.absolute.pad_end(-(o[1] as i16));
    }
    if o[9] == 1 && (d.absolute.is_zero() || d.absolute.nonzero_magnitude_end() >= 0) {
        d.absolute.trim_end();
    }
    d.absolute.pad_start(o[0] as i16);
    // Sign: ICU looks at whether the value is zero after rounding (-0.0001 rounds to 0, and auto still gives "-0")
    let zero = d.absolute.is_zero();
    d.sign = match sd {
        SignDisplay::Never => Sign::None,
        SignDisplay::Auto => if neg { Sign::Negative } else { Sign::None },
        SignDisplay::Always => if neg { Sign::Negative } else { Sign::Positive },
        SignDisplay::ExceptZero => if zero { Sign::None } else if neg { Sign::Negative } else { Sign::Positive },
        _ => if neg && !zero { Sign::Negative } else { Sign::None },
    };
    let mut fo = DecimalFormatterOptions::default();
    fo.grouping_strategy = Some(match o[6] {
        1 => GroupingStrategy::Min2,
        2 => GroupingStrategy::Never,
        3 => GroupingStrategy::Auto,
        _ => GroupingStrategy::Always,
    });
    let f = match DecimalFormatter::try_new(icu_locale::locale!("en").into(), fo) {
        Ok(f) => f,
        Err(_) => abort(),
    };
    let _ = f.format(&d).write_to(&mut buf);
    buf.len
}

// ---------- Language tags ----------

/// Values inside the -u- extension that ICU replaces but icu4x's canonicalization does not (CLDR bcp47 aliases).
const U_ALIASES: [(&str, &str, &str); 6] = [
    ("ca", "islamicc", "islamic-civil"),
    ("ca", "ethiopic-amete-alem", "ethioaa"),
    ("ks", "primary", "level1"),
    ("ks", "tertiary", "level3"),
    ("ms", "imperial", "uksystem"),
    ("kb", "yes", ""),
];

#[no_mangle]
pub unsafe extern "C" fn tsn_icu_locale(op: i32, s: *const u8, n: usize, out: *mut u8, cap: usize) -> isize {
    use icu_locale::extensions::unicode::{Key, Value};
    use icu_locale::subtags::{Language, Variant};
    let bytes = if n == 0 { &[][..] } else { core::slice::from_raw_parts(s, n) };
    let Ok(mut loc) = Locale::try_from_utf8(bytes) else { return -1 };
    LocaleCanonicalizer::new_extended().canonicalize(&mut loc);
    // The following differ between icu4x and ICU4C (Node); patch them up per ICU4C. Where that can't be done, report explicitly as unsupported (return -2)
    // Aliases of values in the -t- extension (m0-names → m0-prprname…) that icu4x does not replace
    if !loc.extensions.transform.is_empty() {
        return -2;
    }
    // POSIX variant: ICU converts it to -u-va-posix
    if let Ok(posix) = Variant::try_from_str("posix") {
        if loc.id.variants.remove(&posix) {
            if let Ok(k) = Key::try_from_str("va") {
                if !loc.extensions.unicode.keywords.contains_key(&k) {
                    if let Ok(v) = Value::try_from_str("posix") {
                        loc.extensions.unicode.keywords.set(k, v);
                    }
                }
            }
        }
    }
    // Aliases of -u- values; the timezone (tz) aliases are numerous and are not included
    if let Ok(tz) = Key::try_from_str("tz") {
        if loc.extensions.unicode.keywords.contains_key(&tz) {
            return -2;
        }
    }
    for (k, from, to) in U_ALIASES {
        let (Ok(k), Ok(from)) = (Key::try_from_str(k), Value::try_from_str(from)) else { continue };
        if loc.extensions.unicode.keywords.get(&k) == Some(&from) {
            let to = if to.is_empty() { Value::new_empty() } else { match Value::try_from_str(to) { Ok(v) => v, Err(_) => continue } };
            loc.extensions.unicode.keywords.set(k, to);
        }
    }
    for k in ["kc", "kh", "kk", "kn", "kr", "kv"] {
        let (Ok(k), Ok(yes)) = (Key::try_from_str(k), Value::try_from_str("yes")) else { continue };
        if loc.extensions.unicode.keywords.get(&k) == Some(&yes) {
            loc.extensions.unicode.keywords.set(k, Value::new_empty());
        }
    }
    if op == 1 || op == 2 {
        if loc.id.language == Language::UNKNOWN {
            // Only a bare und: CLDR's und → en-Latn-US; for und-script/region, icu4x and ICU4C give different maximize / minimize results
            if loc.id.script.is_some() || loc.id.region.is_some() || !loc.id.variants.is_empty() {
                return -2;
            }
            loc.id.language = icu_locale::subtags::language!("en");
            if op == 1 {
                loc.id.script = Some(icu_locale::subtags::script!("Latn"));
                loc.id.region = Some(icu_locale::subtags::region!("US"));
            }
        } else if op == 1 {
            LocaleExpander::new_extended().maximize(&mut loc.id);
        } else {
            LocaleExpander::new_extended().minimize(&mut loc.id);
        }
    }
    let mut buf = Buf { out: core::slice::from_raw_parts_mut(out, cap), len: 0 };
    let _ = loc.write_to(&mut buf);
    buf.len as isize
}

// ---- collation (String.prototype.localeCompare, see rt/tsn_icu.h __tsn_icu_lcmp) ----
// Root collation (CLDR; "en" has no tailoring), one collator per strength made on first use and kept (the runtime is single-threaded).
static mut COLLATORS: [Option<icu_collator::CollatorBorrowed<'static>>; 6] = [None, None, None, None, None, None];

/// Compares two UTF-8 strings: strength 1 = primary ("base"), 2 = secondary ("accent"), otherwise tertiary ("variant"); + 16:
/// numeric ordering (`numeric: true`, -u-kn: digit runs compare by their value). Returns -1, 0 or 1.
#[no_mangle]
pub unsafe extern "C" fn tsn_icu_collate(a: *const u8, na: usize, b: *const u8, nb: usize, strength: i32) -> i32 {
    use icu_collator::options::{CollatorOptions, Strength};
    let numeric = strength & 16 != 0;
    let idx = match strength & 15 {
        1 => 0,
        2 => 1,
        _ => 2,
    } + if numeric { 3 } else { 0 };
    let slot = &mut (*core::ptr::addr_of_mut!(COLLATORS))[idx];
    if slot.is_none() {
        let mut o = CollatorOptions::default();
        o.strength = Some(match idx % 3 {
            0 => Strength::Primary,
            1 => Strength::Secondary,
            _ => Strength::Tertiary,
        });
        let mut prefs = icu_collator::CollatorPreferences::default();
        if numeric {
            prefs.numeric_ordering = Some(icu_collator::preferences::CollationNumericOrdering::True);
        }
        match icu_collator::CollatorBorrowed::try_new(prefs, o) {
            Ok(c) => *slot = Some(c),
            Err(_) => abort(),
        }
    }
    let x = if na == 0 { &[][..] } else { core::slice::from_raw_parts(a, na) };
    let y = if nb == 0 { &[][..] } else { core::slice::from_raw_parts(b, nb) };
    match slot.as_ref().map(|c| c.compare_utf8(x, y)) {
        Some(core::cmp::Ordering::Less) => -1,
        Some(core::cmp::Ordering::Greater) => 1,
        _ => 0,
    }
}
