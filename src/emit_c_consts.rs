//! The program's constants with no startup code (REPORT-v2pi §21 item 3):
//! - a string constant is a static, already interned string object in read-only data (header with its hash, then its
//!   code units): `ks_<h>`; `k_<h>` is its address and `s_<h>` its value, both macros. The program's static intern
//!   table `tsn2_stab` (open addressing by the same hash as rt/tsn2_str.h tsn2_str_hash, built here) lets the runtime
//!   find a constant by content (computed keys, runtime names): the runtime probes it before its own table.
//! - a BigInt constant and a literal shape's hidden class are made on first use (one cached pointer each).
//! - module variables and function-object caches are registered as GC roots by data (sections tsn2_roots / tsn2_oroots,
//!   walked by the collector), not by calls.
//!   In split emission (emit_c_split.rs) the definitions are weak in every unit that names them; the table is in main.c.
use super::{c_str, kname, utf16_units, BIGINT_MARK};
use super::super::predict::Shape;
use std::fmt::Write;

/// tsn2_str_hash of the constant's code units (FNV-1a over units, 0 → 1)
pub fn hash(units: &[u16]) -> u32 {
    let mut h: u32 = 2166136261;
    for &u in units {
        h ^= u as u32;
        h = h.wrapping_mul(16777619);
    }
    if h == 0 { 1 } else { h }
}

/// the string object of a constant (`n`: its sname)
pub fn ks(n: &str) -> String {
    format!("ks{}", &n[1..])
}

/// The definitions of string / BigInt constants `consts` ((sname, text) pairs). `split`: every unit naming a
/// constant defines it, weak; a string's is also in a section of its own (TSN2_KS, emit_c_split.rs HEAD), which the
/// linker keeps once — and, with emit_c_layout.rs's order.ld, with the others': a lookup by content reads one, and a page
/// fault brings in the 64 KB around it.
pub fn defs(o: &mut String, consts: &[(String, &str)], split: bool) {
    let link = if split { "TSN2_WEAK " } else { "static " };
    for (n, s) in consts {
        let k = &n[1..];
        if s.starts_with(super::super::regex_c::MARK) {
            continue; // (regex_c.rs table)
        }
        if let Some(d) = s.strip_prefix(BIGINT_MARK) {
            // (made on first use; the variable is shared through the weak definition)
            let _ = writeln!(o, "{link}TsnV bv{k}; static __attribute__((noinline, cold)) TsnV bm{k}(void) {{ return bv{k} = tsn2_big_lit({}, {}); }}", c_str(d), d.len());
            let _ = writeln!(o, "#define {n} (__builtin_expect(bv{k} != 0, 1) ? bv{k} : bm{k}())");
            continue;
        }
        let u = utf16_units(s);
        let wide = u.iter().any(|&c| c > 0xFF);
        let mut b = String::from("\"");
        if wide {
            for &c in &u {
                let _ = write!(b, "\\x{:02x}\\x{:02x}", c & 0xFF, c >> 8);
            }
        } else {
            for &c in &u {
                match c {
                    0x22 => b.push_str("\\\""),
                    0x5c => b.push_str("\\\\"),
                    0x3f => b.push_str("\\?"),
                    0x20..=0x7e => b.push(c as u8 as char),
                    _ => {
                        let _ = write!(b, "\\{:03o}", c);
                    }
                }
            }
        }
        b.push('"');
        // (S2: the literal's own NUL plus the one written here end the units with a 0 unit, as tsn2_str16 does)
        let tail = if wide { "\"\\0\"" } else { "" };
        let _ = writeln!(
            o,
            "{}const TsnStr2 {} __attribute__((aligned(8))) = {{ .len = {}, .kind = {}, .interned = 1, .wide = {}, .hash = {}u, .b = {b}{tail} }};",
            if split { format!("TSN2_KS({}) ", ks(n)) } else { link.to_string() },
            ks(n),
            u.len(),
            if wide { "TSN2_S2" } else { "TSN2_S1" },
            wide as u8,
            hash(&u)
        );
        let _ = writeln!(o, "#define {} ((TsnStr2 *)&{})\n#define {n} tsn2_sv({})", kname(s), ks(n), kname(s));
    }
}

/// The hidden classes of literal shapes, made on first use via a static descriptor (`TsnShapeDesc2`, rt/tsn2_opt.h):
/// in split programs (`link` weak) both the key list `k<c>` and descriptor `sd<c>` are one linkonce constant for the
/// program (`TSN2_KP`), eliminating per-unit `m<c>` maker functions and moving the null-check + cap arg out of line for
/// outside-loop literals (`tsn2p_lit_alloc_sd`; docs/REPORT-v2size.md §11 Option 3).
pub fn shapes(o: &mut String, shapes: &[&Shape], link: &str) {
    let split = !(link.is_empty() || link.starts_with("static"));
    for s in shapes {
        let c = s.cname();
        let keys: Vec<String> = s.keys.iter().map(|k| kname(k)).collect();
        let list = if keys.is_empty() {
            "NULL".to_string()
        } else if split {
            let _ = write!(o, "TSN2_KP(k{c}) TsnStr2 *const k{c}[] = {{{}}}; ", keys.join(", "));
            format!("k{c}")
        } else {
            let _ = write!(o, "static TsnStr2 *const k{c}[] = {{{}}}; ", keys.join(", "));
            format!("k{c}")
        };
        let sd_attr = if split { format!("TSN2_KP(sd{c}) ") } else { "static ".to_string() };
        let _ = writeln!(
            o,
            "{link}TsnHC2 *v{c}; {sd_attr}const TsnShapeDesc2 sd{c} = {{ &v{c}, {list}, {}, {} }};\n#define {c} (__builtin_expect(v{c} != NULL, 1) ? v{c} : tsn2p_shape_hcd(&sd{c}))",
            s.cap,
            s.keys.len(),
        );
    }
}

/// The static intern table over every string constant of the program (`consts`: (sname, text), BigInts skipped).
/// `ext`: declare the constants `extern` first (split: they are defined in the units).
pub fn intern_table(o: &mut String, consts: &[(String, &str)], ext: bool) {
    let strs: Vec<(&String, u32)> = consts.iter().filter(|(_, s)| !s.starts_with(BIGINT_MARK) && !s.starts_with(super::super::regex_c::MARK)).map(|(n, s)| (n, hash(&utf16_units(s)))).collect();
    let cap = (strs.len() * 2).next_power_of_two().max(16);
    let mut tab: Vec<Option<(&String, u32)>> = vec![None; cap];
    for (n, h) in &strs {
        let mut j = *h as usize & (cap - 1);
        while tab[j].is_some() {
            j = (j + 1) & (cap - 1);
        }
        tab[j] = Some((*n, *h));
        if ext {
            let _ = writeln!(o, "extern const TsnStr2 {};", ks(n));
        }
    }
    let _ = writeln!(o, "const uint32_t tsn2_stab_mask = {};", cap - 1);
    // a tag byte a slot (rt/tsn2_str.h tsn2_stab_find): bits 21..28 of the hash, 0 for an empty slot
    let _ = writeln!(o, "const uint8_t tsn2_stab_tag[{cap}] =");
    for row in tab.chunks(64) {
        o.push_str("\"");
        for e in row {
            let _ = write!(o, "\\x{:02x}", e.map_or(0, |(_, h)| (h >> 21) as u8));
        }
        o.push_str("\"\n");
    }
    o.push_str(";\n");
    if ext {
        // (a program at fixed addresses: 4 bytes a slot, rt/tsn2_str.h)
        o.push_str("#ifdef TSN2_STAB32\n__asm__(\".pushsection .rodata.tsn2_stab,\\\"a\\\"\\n.balign 4\\n.globl tsn2_stab32\\n.type tsn2_stab32,@object\\ntsn2_stab32:\\n.popsection\");\n");
        for row in tab.chunks(16) {
            let row: Vec<String> = row.iter().map(|e| e.map_or("0".to_string(), |(n, h)| format!("{}+{}", ks(n), h >> 29))).collect();
            let _ = writeln!(o, "__asm__(\".pushsection .rodata.tsn2_stab\\n.long {}\\n.popsection\");", row.join(","));
        }
        o.push_str("#else\n");
    }
    let _ = writeln!(o, "const TsnStr2 *const tsn2_stab[{cap}] = {{");
    for row in tab.chunks(16) {
        for e in row {
            match e {
                Some((n, _)) => {
                    let _ = write!(o, "&{},", ks(n));
                }
                None => o.push_str("0,"),
            }
        }
        o.push('\n');
    }
    o.push_str("};\n");
    if ext {
        o.push_str("#endif\n");
    }
}

/// a module variable's GC root, by data (`g`: its C name)
pub fn root(o: &mut String, g: &str) {
    const SEC: &str = if cfg!(target_os = "macos") { "__DATA,tsn2_roots" } else { "tsn2_roots" };
    let _ = writeln!(o, "static TsnV *const gr{g} __attribute__((section(\"{SEC}\"), used)) = &{g};");
}
/// a function-object cache's GC root, by data
pub fn oroot(o: &mut String, fo: &str) {
    const SEC: &str = if cfg!(target_os = "macos") { "__DATA,tsn2_oroots" } else { "tsn2_oroots" };
    let _ = writeln!(o, "static TsnObj2 **const gr{fo} __attribute__((section(\"{SEC}\"), used)) = (TsnObj2 **)&{fo};");
}
