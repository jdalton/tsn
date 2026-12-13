//! The word-segmentation dictionaries, stored deflate-compressed by build.rs (format described there) and inflated the first
//! time a text needs one (each dictionary separately: a program that only meets Chinese never inflates the Thai one).
//! The data is exactly icu4x's compiled data, so segmentation is unchanged; the binary carries about 2.1 MB instead of 3.0 MB.
//! An inflated dictionary is kept for the life of the process (leaked, like 'static compiled data).
use alloc::boxed::Box;
use alloc::vec::Vec;
use core::sync::atomic::{AtomicPtr, Ordering};
use icu_collections::char16trie::Char16Trie;
use icu_collections::codepointinvlist::CodePointInversionList;
use icu_segmenter::provider::DictionaryBreakData;
use zerotrie::ZeroTrieSimpleAscii;
use zerovec::ZeroVec;

pub const CJ: usize = 0;
pub const THAI: usize = 1;
pub const LAO: usize = 2;
pub const BURMESE: usize = 3;
pub const KHMER: usize = 4;

// Each compressed dictionary is its own exported symbol, and the code below reaches it only through the C function
// tsn_icu_dict_blob (rt/tsn_icu.h). The generated C references just the dictionaries the program is built with
// (TSN_ICU_DICTS, from `TSN_ICU_LOCALES=... tsn build`; default all), so --gc-sections drops the others from the executable.
macro_rules! blob {
    ($z:ident, $len:ident, $file:literal) => {
        #[no_mangle]
        #[allow(non_upper_case_globals)]
        pub static $z: [u8; include_bytes!(concat!(env!("OUT_DIR"), "/", $file)).len()] = *include_bytes!(concat!(env!("OUT_DIR"), "/", $file));
        #[no_mangle]
        #[allow(non_upper_case_globals)]
        pub static $len: usize = $z.len();
    };
}
blob!(tsn_icu_dict_cj_z, tsn_icu_dict_cj_len, "cjdict.z");
blob!(tsn_icu_dict_thai_z, tsn_icu_dict_thai_len, "thaidict.z");
blob!(tsn_icu_dict_lao_z, tsn_icu_dict_lao_len, "laodict.z");
blob!(tsn_icu_dict_burmese_z, tsn_icu_dict_burmese_len, "burmesedict.z");
blob!(tsn_icu_dict_khmer_z, tsn_icu_dict_khmer_len, "khmerdict.z");

extern "C" {
    /// Dictionary i's compressed bytes, or NULL when the program was built without it (rt/tsn_icu.h).
    fn tsn_icu_dict_blob(i: usize, len: *mut usize) -> *const u8;
}

static P: [AtomicPtr<DictionaryBreakData<'static>>; 5] = [const { AtomicPtr::new(core::ptr::null_mut()) }; 5];

fn inflate(z: &[u8]) -> Option<DictionaryBreakData<'static>> {
    let raw = miniz_oxide::inflate::decompress_to_vec(z).ok()?;
    match *raw.first()? {
        0 => {
            // two byte planes back to little-endian u16s
            let (lo, hi) = raw[1..].split_at((raw.len() - 1) / 2);
            let mut b = Vec::with_capacity(lo.len() * 2);
            for (l, h) in lo.iter().zip(hi) {
                b.push(*l);
                b.push(*h);
            }
            let b: &'static [u8] = Box::leak(b.into_boxed_slice());
            Some(DictionaryBreakData::Char16Trie(Char16Trie::new(ZeroVec::<u16>::parse_bytes(b).ok()?)))
        }
        1 => {
            let raw: &'static [u8] = Box::leak(raw.into_boxed_slice());
            let n = u32::from_le_bytes(raw.get(1..5)?.try_into().ok()?) as usize;
            let alphabet = CodePointInversionList::try_from_inversion_list(ZeroVec::parse_bytes(raw.get(5..5 + 3 * n)?).ok()?).ok()?;
            let trie = ZeroTrieSimpleAscii::from_store(ZeroVec::new_borrowed(&raw[5 + 3 * n..]));
            Some(DictionaryBreakData::ZeroTrie { alphabet, trie })
        }
        _ => None,
    }
}

/// Dictionary number i (CJ, THAI, ...), inflated on first use; None when the program was built without it. Threads may race on the first use: the loser's copy is dropped.
pub fn get(i: usize) -> Option<&'static DictionaryBreakData<'static>> {
    let p = P[i].load(Ordering::Acquire);
    if !p.is_null() {
        return Some(unsafe { &*p });
    }
    let mut n = 0usize;
    let z = unsafe { tsn_icu_dict_blob(i, &mut n) };
    if z.is_null() {
        // Built without this dictionary (a TSN_ICU_LOCALES subset): the caller leaves the run unbroken, as ICU4C does when a
        // script's dictionary is not in its data (UnhandledEngine).
        return None;
    }
    let b = Box::into_raw(Box::new(inflate(unsafe { core::slice::from_raw_parts(z, n) })?));
    match P[i].compare_exchange(core::ptr::null_mut(), b, Ordering::AcqRel, Ordering::Acquire) {
        Ok(_) => Some(unsafe { &*b }),
        Err(q) => {
            drop(unsafe { Box::from_raw(b) });
            Some(unsafe { &*q })
        }
    }
}
