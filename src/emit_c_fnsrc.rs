//! Function source text as static data (docs/design-v2-ir.md §1.6; REPORT-v2size §14): module source blobs are sorted by
//! module URL so package files cluster together, packed into 1 MiB chunks (`sc_<k>`, section `tsn2_srcz`), and compressed in
//! parallel with raw LZMA1 (falling back to raw DEFLATE if `xz` is unavailable). Each chunk is lazily decompressed on first
//! `Function.prototype.toString()` or uncaught-error line lookup (zero startup cost). Each unit emits only its referenced
//! `TSN2_FNSRC(id, &sc_<k>, start, end, kind)` entries (section `tsn2_src`, packed in `tsn2_pack`).
use super::super::hir::src::{off, Blob, FnSrc, SRC_NATIVE};
use super::super::hir::{DeclId, Module};
use super::Unit;
use rayon::prelude::*;
use rustc_hash::{FxHashMap, FxHashSet};
use std::fmt::Write;

const CHUNK_BYTES: usize = 1024 * 1024;

pub struct Table<'a> {
    by_id: FxHashMap<DeclId, (usize, FnSrc)>,
    blobs: Vec<Option<&'a Blob>>,
    urls: Vec<&'a str>,
    /// module url → its blob (line texts of locations, emit_c_srcpos.rs)
    by_url: FxHashMap<&'a str, &'a Blob>,
    off: bool,
}

/// Planned URL-sorted source chunks (`sc_0`, `sc_1`, ...) and each blob's `(chunk_idx, byte_offset)`.
pub struct ChunkPlan {
    loc: FxHashMap<u64, (usize, u32)>,
    chunks: Vec<(usize, Vec<u8>, bool)>,
}

impl ChunkPlan {
    pub fn emit_chunks(&self, o: &mut String, storage: &str) {
        for (k, (raw_len, z, lzma)) in self.chunks.iter().enumerate() {
            super::srcpos::zblob_pre(o, storage, &format!("sc_{k}"), *raw_len, z, *lzma);
        }
    }
}

impl<'a> Table<'a> {
    pub fn new(mods: &'a [Module]) -> Table<'a> {
        let mut by_id = FxHashMap::default();
        for (i, m) in mods.iter().enumerate() {
            for f in &m.fsrc {
                by_id.insert(f.id, (i, *f));
            }
        }
        let by_url = mods.iter().filter_map(|m| Some((m.url.as_str(), m.src.as_ref()?))).collect();
        Table {
            by_id,
            blobs: mods.iter().map(|m| m.src.as_ref()).collect(),
            urls: mods.iter().map(|m| m.url.as_str()).collect(),
            by_url,
            off: off(),
        }
    }

    /// Collect all distinct blobs referenced by `units`, sort by lexicographically smallest module URL so files from the same
    /// package sit in the same chunk, pack into `CHUNK_BYTES` chunks, and compress chunks in parallel.
    pub fn plan(&self, units: &[&Unit]) -> ChunkPlan {
        if self.off {
            return ChunkPlan { loc: FxHashMap::default(), chunks: Vec::new() };
        }
        let mut by_hash: FxHashMap<u64, (&'a str, &'a Blob)> = FxHashMap::default();
        let mut record = |url: &'a str, b: &'a Blob| {
            by_hash
                .entry(b.hash)
                .and_modify(|(u, _)| {
                    if url < *u {
                        *u = url;
                    }
                })
                .or_insert((url, b));
        };
        for u in units {
            if let Some((m, f)) = self.by_id.get(&u.id) {
                if f.kind != SRC_NATIVE {
                    if let Some(b) = self.blobs[*m] {
                        record(self.urls[*m], b);
                    }
                }
            }
            for l in &u.lines {
                if let Some((&url, &b)) = self.by_url.get_key_value(l.url.as_str()) {
                    record(url, b);
                }
            }
        }
        let mut ordered: Vec<(&'a str, &'a Blob)> = by_hash.into_values().collect();
        ordered.sort_by(|a, b| (a.0, a.1.hash).cmp(&(b.0, b.1.hash)));

        let mut raw_chunks: Vec<Vec<u8>> = Vec::new();
        let mut loc: FxHashMap<u64, (usize, u32)> = FxHashMap::default();
        let mut cur: Vec<u8> = Vec::new();
        for (_, b) in ordered {
            let bytes = b.text.as_bytes();
            if !cur.is_empty() && cur.len() + bytes.len() > CHUNK_BYTES {
                raw_chunks.push(std::mem::take(&mut cur));
            }
            let k = raw_chunks.len();
            let off = cur.len() as u32;
            cur.extend_from_slice(bytes);
            loc.insert(b.hash, (k, off));
        }
        if !cur.is_empty() {
            raw_chunks.push(cur);
        }

        let chunks: Vec<(usize, Vec<u8>, bool)> = raw_chunks
            .par_iter()
            .map(|c| {
                let (z, lzma) = super::srcpos::compress_blob(c);
                (c.len(), z, lzma)
            })
            .collect();

        ChunkPlan { loc, chunks }
    }

    /// The `TSN2_FNSRC` entries of `units` (only those whose `[[Call]]` entry is referenced in `used_e`, so
    /// `Function.prototype.toString` can ever see a function object for them), pointing into `plan`'s chunks.
    pub fn emit_entries(&self, o: &mut String, units: &[&Unit], plan: &ChunkPlan, split: bool, used_e: &FxHashSet<u64>) {
        if self.off {
            o.push_str("__attribute__((weak)) const char tsn2_fnsrc_none = 1;\n");
            return;
        }
        if split {
            let mut cs: Vec<usize> = units
                .iter()
                .filter(|u| used_e.contains(&u.id.0))
                .filter_map(|u| self.by_id.get(&u.id))
                .filter(|(_, f)| f.kind != SRC_NATIVE)
                .filter_map(|(m, _)| self.blobs[*m])
                .filter_map(|b| plan.loc.get(&b.hash).map(|&(k, _)| k))
                .collect();
            cs.sort_unstable();
            cs.dedup();
            for k in cs {
                let _ = writeln!(o, "extern const TsnLz2 sc_{k};");
            }
        }
        for u in units {
            if !used_e.contains(&u.id.0) {
                continue;
            }
            if let Some((m, f)) = self.by_id.get(&u.id) {
                if f.kind == SRC_NATIVE {
                    let _ = writeln!(o, "TSN2_FNSRC({:016x}, NULL, 0, 0, {})", u.id.0, f.kind);
                } else if let Some((k, off)) = self.blobs[*m].and_then(|b| plan.loc.get(&b.hash).copied()) {
                    let _ = writeln!(o, "TSN2_FNSRC({:016x}, &sc_{k}, {}, {}, {})", u.id.0, off + f.start, off + f.end, f.kind);
                } else {
                    let _ = writeln!(o, "TSN2_FNSRC({:016x}, NULL, {}, {}, {})", u.id.0, f.start, f.end, f.kind);
                }
            }
        }
    }

    /// The line-text index of the whole program (once: the single file, or split emission's main.c): url → chunk slice
    /// (`tsn2_srcmap_tab`), and the lines of locations that are not their blob's line (`tsn2_lineov_tab`, texts in
    /// `tsn2_lineovz`). All URL strings are interned into `pool` (packed section `tsn2_fnstr`).
    pub fn index(&self, o: &mut String, units: &[&Unit], plan: &ChunkPlan, pool: &mut super::srcpos::StrPool, split: bool) {
        let mut lines: Vec<&super::srcpos::SrcLine> = units.iter().flat_map(|u| u.lines.iter()).collect();
        lines.sort_by(|a, b| (&a.url, a.line).cmp(&(&b.url, b.line)));
        lines.dedup_by(|a, b| a.url == b.url && a.line == b.line);
        let mut starts: FxHashMap<u64, Vec<usize>> = FxHashMap::default();
        let mut map: Vec<(&str, usize, u32, u32)> = Vec::new();
        let mut ov: Vec<(&str, u32, usize, usize)> = Vec::new();
        let mut ovtext: Vec<u8> = Vec::new();
        for l in lines {
            let b = if self.off { None } else { self.by_url.get(l.url.as_str()).copied().filter(|b| plan.loc.contains_key(&b.hash)) };
            let same = b.is_some_and(|b| {
                let st = starts.entry(b.hash).or_insert_with(|| std::iter::once(0).chain(b.text.match_indices('\n').map(|(i, _)| i + 1)).collect());
                let i = l.line as usize;
                if i == 0 || i > st.len() {
                    return false;
                }
                let s = st[i - 1];
                let e = if i < st.len() { st[i] - 1 } else { b.text.len() };
                b.text[s..e].trim_end_matches('\r') == &*l.text.text
            });
            if same {
                let b = b.unwrap();
                if map.last().is_none_or(|(u, _, _, _)| *u != l.url.as_str()) {
                    let (k, off) = plan.loc[&b.hash];
                    map.push((l.url.as_str(), k, off, b.text.len() as u32));
                }
            } else {
                ov.push((l.url.as_str(), l.line, ovtext.len(), l.text.text.len()));
                ovtext.extend_from_slice(l.text.text.as_bytes());
            }
        }
        if split {
            let mut cs: Vec<usize> = map.iter().map(|(_, k, _, _)| *k).collect();
            cs.sort_unstable();
            cs.dedup();
            for k in cs {
                let _ = writeln!(o, "extern const TsnLz2 sc_{k};");
            }
        }
        let _ = writeln!(o, "const TsnSrcMap2 tsn2_srcmap_tab[] = {{");
        for &(u, k, off, len) in &map {
            let uo = pool.intern(u);
            let _ = writeln!(o, "  {{ {uo}, {off}, {len}, &sc_{k} }},");
        }
        let _ = writeln!(o, "  {{ 0, 0, 0, NULL }}\n}};\nconst uint32_t tsn2_srcmap_n = {};", map.len());
        let _ = writeln!(o, "const TsnLineOv2 tsn2_lineov_tab[] = {{");
        for &(u, line, off, len) in &ov {
            let uo = pool.intern(u);
            let _ = writeln!(o, "  {{ {uo}, {line}, {off}, {len} }},");
        }
        let _ = writeln!(o, "  {{ 0, 0, 0, 0 }}\n}};\nconst uint32_t tsn2_lineov_n = {};", ov.len());
        super::srcpos::zblob(o, "", "tsn2_lineovz", &ovtext);
    }
}
