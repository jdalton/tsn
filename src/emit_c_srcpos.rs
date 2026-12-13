//! Source text and source positions as compact static data (docs/REPORT-v2pi.md §22; read by rt/tsn2_srcpos.h).
//!
//! - **Positions.** Each function with source locations gets one table `P_<id>` (section `tsn2_ptab`, no pointers): its
//!   locations (line, column, callee text — where in the line it is, when it is there — url when not the function's, the
//!   JS frames of inlined code) varint-encoded in
//!   `f.locs` order, then its C-line map (which location each TSN2_POS line of the body stands for, relative to the table's
//!   own `__LINE__`), then the location of each inline cache that stands for one (emit_c_site.rs). Generated code names location `k` as `TSN2_LOC(<id>, k)`: the address of byte `k` of the table's
//!   data (an opaque `const TsnLoc2 *`; the runtime finds the table by address and decodes the entry on demand). This
//!   replaces the per-location `TsnLoc2` structs (tsn2_loc) and the per-line `TsnPos2` entries (tsn2_pos).
//! - **Source.** A location's line text is not stored: it is the line of its module's source blob (the blob
//!   Function.prototype.toString slices), found by (url, line). The link stage checks every location's line against its
//!   module's blob; a line that differs (or has no blob) goes into one override chunk. Blobs and the override chunk are
//!   compressed (raw DEFLATE, decoded on first use by the runtime: rt/tsn2_pack.h tsn2_inflate).
use super::super::lir::LFunc;
use std::fmt::Write;

/// One location's line, as the link stage needs it to build the line-text overrides.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct SrcLine {
    pub url: String,
    pub line: u32,
    pub text: super::super::hir::LineText,
}

pub const PT_MAGIC: u32 = 0x3254_5054; // "TPT2"

fn uv(o: &mut Vec<u8>, mut v: u64) {
    loop {
        let b = (v & 0x7f) as u8;
        v >>= 7;
        if v == 0 {
            o.push(b);
            return;
        }
        o.push(b | 0x80);
    }
}
fn sv(o: &mut Vec<u8>, v: i64) {
    uv(o, ((v << 1) ^ (v >> 63)) as u64);
}

/// bytes as a C string literal; every escape has three octal digits (so a following digit never extends it)
pub fn c_bin(b: &[u8]) -> String {
    let mut o = String::with_capacity(b.len() * 2 + 2);
    o.push('"');
    let mut col = 0usize;
    for &c in b {
        match c {
            b'"' => o.push_str("\\\""),
            b'\\' => o.push_str("\\\\"),
            0x20..=0x7e => o.push(c as char),
            _ => {
                let _ = write!(o, "\\{:03o}", c);
            }
        }
        col += 1;
        if col >= 160 {
            o.push_str("\"\n\"");
            col = 0;
        }
    }
    o.push('"');
    o
}

/// The C-line marker of location `k` (emit_c.rs puts it on the instruction's line; `table` turns the markers into the
/// table's line map and removes them).
pub fn marker(k: usize) -> String {
    format!("\u{1}{k}\u{2}")
}

/// Where in its source line a location's callee text is: the byte offset less the column (a near one).
fn in_line(line: &[u8], callee: &[u8], col: usize) -> Option<i64> {
    const NEAR: usize = 60;
    if callee.is_empty() {
        return None;
    }
    let mut at: Vec<usize> = (col.saturating_sub(NEAR + callee.len())..col + NEAR).filter(|&i| line.get(i..i + callee.len()) == Some(callee)).collect();
    at.sort_by_key(|&i| i.abs_diff(col));
    at.first().map(|&i| i as i64 - col as i64)
}

/// The function's location table, in front of its C text `body` (from which the markers are removed). `o`: where the
/// table line and then the body go.
pub fn table(o: &mut String, f: &LFunc, body: &str) {
    // the markers: (line of the body, location index), in line order
    let mut map: Vec<(u32, u32)> = Vec::new();
    let mut text = String::with_capacity(body.len());
    let mut line = 0u32;
    let mut rest = body;
    while let Some(i) = rest.find(|c| c == '\u{1}' || c == '\n') {
        let (a, b) = rest.split_at(i);
        text.push_str(a);
        if b.starts_with('\n') {
            text.push('\n');
            line += 1;
            rest = &b[1..];
        } else {
            let e = b.find('\u{2}').expect("location marker");
            let k: u32 = b[1..e].parse().expect("location marker index");
            map.push((line, k));
            rest = &b[e + 1..];
        }
    }
    text.push_str(rest);
    if f.locs.is_empty() {
        o.push_str(&text);
        return;
    }
    let furl = f.locs.first().map(|l| l.url.as_str()).unwrap_or("");
    let mut d: Vec<u8> = Vec::new();
    // extra urls (locations of code inlined from other modules)
    let mut urls: Vec<&str> = f.locs.iter().map(|l| l.url.as_str()).filter(|u| *u != furl).collect();
    urls.sort();
    urls.dedup();
    uv(&mut d, urls.len() as u64);
    for u in &urls {
        d.extend_from_slice(u.as_bytes());
        d.push(0);
    }
    let mut pl = 0i64;
    for l in &f.locs {
        let ui = if l.url == furl { 0 } else { urls.iter().position(|u| *u == l.url).unwrap() + 1 };
        let cb = l.callee.as_bytes();
        let at = in_line(l.text.text.as_bytes(), cb, l.col as usize);
        let flags = (ui != 0) as u64 | ((!l.inl.is_empty()) as u64) << 1 | (at.is_some() as u64) << 2 | (cb.len() as u64) << 3;
        uv(&mut d, flags);
        if let Some(a) = at {
            sv(&mut d, a);
        } else if !cb.is_empty() {
            d.extend_from_slice(cb);
        }
        if ui != 0 {
            uv(&mut d, ui as u64);
        }
        sv(&mut d, l.line as i64 - pl);
        pl = l.line as i64;
        uv(&mut d, l.col as u64);
        if !l.inl.is_empty() {
            let n = l.inl.len();
            uv(&mut d, n as u64);
            for (k, fr) in l.inl.iter().enumerate() {
                if k + 1 < n {
                    d.extend_from_slice(&fr.id.to_le_bytes());
                }
                uv(&mut d, fr.line as u64);
                uv(&mut d, fr.col as u64);
            }
        }
    }
    // every handle (data + k, k < nloc) must stay inside the data
    while d.len() < f.locs.len() {
        d.push(0);
    }
    let pmoff = d.len();
    // the C-line map: lines relative to the table's own line (the body starts on the next line)
    map.sort();
    let (mut pc, mut pk) = (0u32, 0i64);
    for &(ln, k) in &map {
        uv(&mut d, (ln + 1 - pc) as u64);
        pc = ln + 1;
        sv(&mut d, k as i64 - pk);
        pk = k as i64;
    }
    // the inline caches that name a location (emit_c_site.rs)
    let sites = super::sited::Sites::new(f).list;
    uv(&mut d, sites.len() as u64);
    let mut pk = 0i64;
    for &(_, k) in &sites {
        sv(&mut d, k as i64 - pk);
        pk = k as i64;
    }
    let pics = format!("pics_{:016x}", f.id.0);
    if !sites.is_empty() {
        let _ = write!(o, "static TsnPIC2 *{pics}[{}] TSN2_PICSEC; ", sites.len());
    }
    d.push(0); // the string literal's terminator is counted (nb is the whole data)
    const PTAB_SEC: &str = if cfg!(target_os = "macos") { "__DATA,tsn2_ptab" } else { "tsn2_ptab" };
    let _ = writeln!(
        o,
        "static const TsnPT2 P_{:016x} __attribute__((section(\"{PTAB_SEC}\"), used, aligned(8))) = {{ 0x{PT_MAGIC:08x}u, {}, 0x{:016x}ULL, __LINE__, {}, {}, {}, TSN2_PTSITES({}) {} }};",
        f.id.0,
        d.len(),
        f.id.0,
        f.locs.len(),
        pmoff,
        map.len(),
        if sites.is_empty() { "NULL" } else { &pics },
        c_bin(&d[..d.len() - 1]).replace('\n', " ")
    );
    o.push_str(&text);
}

/// The lines the function's locations name (for the link stage's override check).
pub fn lines(f: &LFunc) -> Vec<SrcLine> {
    let mut v: Vec<SrcLine> = f.locs.iter().map(|l| SrcLine { url: l.url.clone(), line: l.line, text: l.text.clone() }).collect();
    v.sort_by(|a, b| (&a.url, a.line, a.text.hash).cmp(&(&b.url, b.line, b.text.hash)));
    v.dedup();
    v
}

// ---- compressed blobs (the runtime's decoder is rt/tsn2_srcpos.h tsn2_lz_dec) ----

/// Compress `b` as raw LZMA1 (lc=3, lp=0, pb=2) using `xz`, or `None` if `xz` is unavailable or `b` is tiny.
pub fn compress_lzma(b: &[u8]) -> Option<Vec<u8>> {
    use std::io::Write as _;
    use std::process::{Command, Stdio};
    if b.len() < 256 {
        return None;
    }
    let mut dict = 4096usize;
    while dict < b.len() && dict < 4 * 1024 * 1024 {
        dict <<= 1;
    }
    let mut child = Command::new("xz")
        .args(["--format=raw", &format!("--lzma1=preset=6,lc=3,lp=0,pb=2,dict={dict}"), "-c"])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
        .ok()?;
    let mut stdin = child.stdin.take()?;
    let out = std::thread::scope(|s| {
        let w = s.spawn(move || {
            let _ = stdin.write_all(b);
            drop(stdin);
        });
        let out = child.wait_with_output().ok();
        let _ = w.join();
        out
    })?;
    if !out.status.success() || out.stdout.len() >= b.len() + 64 {
        return None;
    }
    Some(out.stdout)
}

/// Compress `b` with raw LZMA1 if available and smaller than DEFLATE, else raw DEFLATE. Returns `(bytes, is_lzma)`.
pub fn compress_blob(b: &[u8]) -> (Vec<u8>, bool) {
    if let Some(z) = compress_lzma(b) {
        return (z, true);
    }
    (deflate(b), false)
}

/// Emit a pre-compressed blob as static data: `const TsnLz2 <name> = { raw length, compressed length | codec bit, bytes }`.
pub fn zblob_pre(o: &mut String, storage: &str, name: &str, raw_len: usize, z: &[u8], lzma: bool) {
    let nz = (z.len() as u32) | if lzma { 1u32 << 31 } else { 0 };
    const SRCZ_SEC: &str = if cfg!(target_os = "macos") { "__DATA,tsn2_srcz" } else { "tsn2_srcz" };
    let _ = writeln!(o, "{storage}const TsnLz2 {name} __attribute__((section(\"{SRCZ_SEC}\"), aligned(8))) = {{ {raw_len}, 0x{nz:08x}u, {} }};", c_bin(z));
}

/// A compressed blob as static data: `const TsnLz2 <name> = { raw length, compressed length | codec bit, bytes }`.
pub fn zblob(o: &mut String, storage: &str, name: &str, raw: &[u8]) {
    let (z, lzma) = compress_blob(raw);
    zblob_pre(o, storage, name, raw.len(), &z, lzma);
}

/// Globally deduplicated NUL-terminated string pool for packed section `tsn2_fnstr` (offset 0 is always `""`).
pub struct StrPool {
    bytes: Vec<u8>,
    off: rustc_hash::FxHashMap<String, u32>,
}

impl StrPool {
    pub fn new() -> StrPool {
        let mut off = rustc_hash::FxHashMap::default();
        off.insert(String::new(), 0);
        StrPool { bytes: vec![0], off }
    }

    pub fn intern(&mut self, s: &str) -> u32 {
        if let Some(&o) = self.off.get(s) {
            return o;
        }
        let clean;
        let s = if s.as_bytes().contains(&0) {
            clean = s.replace('\0', "");
            if let Some(&o) = self.off.get(&clean) {
                return o;
            }
            clean.as_str()
        } else {
            s
        };
        let o = self.bytes.len() as u32;
        self.bytes.extend_from_slice(s.as_bytes());
        self.bytes.push(0);
        self.off.insert(s.to_string(), o);
        o
    }

    pub fn emit(&self, o: &mut String) {
        const FNSTR_SEC: &str = if cfg!(target_os = "macos") { "__DATA,tsn2_fnstr" } else { "tsn2_fnstr" };
        let body = &self.bytes[..self.bytes.len() - 1];
        let _ = writeln!(o, "const char tsn2_fnstr_pool[] __attribute__((section(\"{FNSTR_SEC}\"), used, aligned(8))) = {};", c_bin(body));
    }
}

/// `b` as raw DEFLATE, the best compression
pub fn deflate(b: &[u8]) -> Vec<u8> {
    miniz_oxide::deflate::compress_to_vec(b, 9)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn deflate_roundtrip() {
        let cases: Vec<Vec<u8>> = vec![
            b"".to_vec(),
            b"a".to_vec(),
            b"abcabcabcabcabcabcabcabcabcabc".to_vec(),
            (0..100000u32).map(|i| (i * 7 % 13) as u8 + b'a').collect(),
            b"function f(x) { return x + 1; }\nfunction g(x) { return x + 2; }\n".repeat(500),
            (0..70000u32).map(|i| ((i.wrapping_mul(2654435761)) >> 24) as u8).collect(),
        ];
        for c in cases {
            let z = deflate(&c);
            assert_eq!(miniz_oxide::inflate::decompress_to_vec(&z).unwrap(), c);
        }
    }
}
