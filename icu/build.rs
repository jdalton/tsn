//! Stores the five word-segmentation dictionaries (cjdict, thaidict, laodict, burmesedict, khmerdict) deflate-compressed.
//! icu4x's compiled data would put them into the binary as they are (about 3.2 MB of .rodata in every program that uses Intl.Segmenter);
//! here they are taken from the same compiled data at build time, serialized (src/dictdata.rs reads this format) and compressed
//! with miniz_oxide at its best level. src/dictdata.rs inflates one dictionary the first time a text needs it.
//! Format before compression: tag byte 0 = Char16Trie, then its u16 data as two byte planes (n low bytes, then n high bytes);
//!                            tag byte 1 = ZeroTrie, then u32 n, the alphabet's inversion list
//!                            as n 3-byte little-endian code points (PotentialCodePoint's ULE), then the trie's bytes.
use icu_provider::prelude::*;
use icu_segmenter::provider::{Baked, DictionaryBreakData, SegmenterDictionaryAutoV2, SegmenterDictionaryExtendedV2};

fn load<M: DataMarker<DataStruct = DictionaryBreakData<'static>>>(name: &str) -> &'static DictionaryBreakData<'static>
where
    Baked: DataProvider<M>,
{
    let mut md = DataRequestMetadata::default();
    md.silent = true;
    md.attributes_prefix_match = true;
    let attr = DataMarkerAttributes::from_str_or_panic(name);
    let r = DataProvider::<M>::load(&Baked, DataRequest { id: DataIdentifierBorrowed::for_marker_attributes(attr), metadata: md })
        .unwrap_or_else(|e| panic!("dictionary {name}: {e}"));
    r.payload.get_static().unwrap_or_else(|| panic!("dictionary {name} is not static data"))
}

fn main() {
    println!("cargo:rerun-if-changed=build.rs");
    let out = std::env::var("OUT_DIR").unwrap();
    for (name, auto) in [("cjdict", true), ("thaidict", false), ("laodict", false), ("burmesedict", false), ("khmerdict", false)] {
        let d = if auto { load::<SegmenterDictionaryAutoV2>(name) } else { load::<SegmenterDictionaryExtendedV2>(name) };
        let mut raw = Vec::new();
        match d {
            DictionaryBreakData::Char16Trie(t) => {
                // byte planes (all low bytes, then all high bytes): deflate does about 7% better on them than on the interleaved u16s
                raw.push(0u8);
                let b = t.data.as_bytes();
                raw.extend(b.iter().step_by(2));
                raw.extend(b.iter().skip(1).step_by(2));
            }
            DictionaryBreakData::ZeroTrie { alphabet, trie } => {
                raw.push(1u8);
                let inv: Vec<u32> = alphabet.iter_ranges().flat_map(|r| [*r.start(), *r.end() + 1]).collect();
                raw.extend_from_slice(&(inv.len() as u32).to_le_bytes());
                for x in inv {
                    raw.extend_from_slice(&x.to_le_bytes()[..3]); // PotentialCodePoint's 3-byte little-endian ULE
                }
                raw.extend_from_slice(trie.as_bytes());
            }
            #[allow(unreachable_patterns)]
            _ => panic!("dictionary {name}: unknown representation"),
        }
        let z = miniz_oxide::deflate::compress_to_vec(&raw, 10);
        std::fs::write(format!("{out}/{name}.z"), &z).unwrap();
        println!("cargo:warning=dictionary {name}: {} bytes, deflated {} bytes", raw.len(), z.len());
    }
}
