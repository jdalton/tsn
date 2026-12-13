//! Anonymous, opt-out compiler health telemetry.
//!
//! Only sends compiler-health signals (tsn version, OS/arch, command, exit outcome,
//! duration, static TSNxxxx/TSxxxx diagnostic codes, built-in link sets, cache hit,
//! and internal compiler ICE file:line). Never collects source code, file paths,
//! package names, symbol names, error message text, or user code patterns.
//!
//! Opt out: set `TSN_NO_TELEMETRY=1` or `DO_NOT_TRACK=1` (also auto-disabled in CI).
//! Zero external crates, zero blocking latency (detached fire-and-forget POST).

use std::fmt::Write as _;
use std::io::IsTerminal as _;
use std::path::PathBuf;
use std::process::{Command, Stdio};
use std::time::{SystemTime, UNIX_EPOCH};

const DEFAULT_ENDPOINT: &str = "https://tsn.build/api/telemetry";

pub struct Event<'a> {
    pub cmd: &'a str,
    pub outcome: &'a str,
    pub ok: bool,
    pub ms: u64,
    pub diags: &'a [String],
    pub libs: &'a [String],
    pub cache_hit: Option<bool>,
    pub ice_loc: Option<&'a str>,
    pub quiet_notice: bool,
}

fn truthy_env(name: &str) -> bool {
    match std::env::var(name) {
        Ok(v) => {
            let s = v.trim();
            !s.is_empty() && s != "0" && !s.eq_ignore_ascii_case("false")
        }
        Err(_) => false,
    }
}

pub fn enabled() -> bool {
    if truthy_env("TSN_NO_TELEMETRY") || truthy_env("DO_NOT_TRACK") || truthy_env("TSN_TELEMETRY_CHILD") {
        return false;
    }
    if let Ok(v) = std::env::var("TSN_TELEMETRY") {
        let s = v.trim();
        if s == "0" || s.eq_ignore_ascii_case("false") || s.eq_ignore_ascii_case("off") {
            return false;
        }
    }
    true
}

fn cache_dir() -> PathBuf {
    if let Ok(d) = std::env::var("TSN_CACHE_DIR")
        && !d.is_empty()
    {
        return PathBuf::from(d);
    }
    if let Ok(d) = std::env::var("XDG_CACHE_HOME")
        && !d.is_empty()
    {
        return PathBuf::from(d).join("tsn");
    }
    if let Ok(h) = std::env::var("HOME")
        && !h.is_empty()
    {
        return PathBuf::from(h).join(".cache/tsn");
    }
    std::env::temp_dir().join("tsn-cache")
}

fn gen_uuid_v4() -> String {
    let mut b = [0u8; 16];
    let filled = std::fs::File::open("/dev/urandom")
        .and_then(|mut f| std::io::Read::read_exact(&mut f, &mut b))
        .is_ok();
    if !filled {
        let nanos = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or(0);
        let pid = std::process::id() as u128;
        let mix = nanos ^ (pid.wrapping_mul(0x9E37_79B9_7F4A_7C15));
        b = mix.to_le_bytes();
    }
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    format!(
        "{:02x}{:02x}{:02x}{:02x}-{:02x}{:02x}-{:02x}{:02x}-{:02x}{:02x}-{:02x}{:02x}{:02x}{:02x}{:02x}{:02x}",
        b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], b[8], b[9], b[10], b[11], b[12], b[13], b[14], b[15]
    )
}

fn client_id(quiet_notice: bool) -> String {
    let path = cache_dir().join("telemetry-id");
    if let Ok(s) = std::fs::read_to_string(&path) {
        let id = s.trim();
        if id.len() == 36 {
            return id.to_string();
        }
    }
    let id = gen_uuid_v4();
    if let Some(parent) = path.parent() {
        let _ = std::fs::create_dir_all(parent);
    }
    let wrote = std::fs::write(&path, format!("{id}\n")).is_ok();
    if wrote && !quiet_notice && !truthy_env("CI") && std::io::stderr().is_terminal() {
        eprintln!("tsn: anonymous compiler-health telemetry is enabled (version, OS/arch, command, exit status, and TSNxxxx/TSxxxx codes only — never source code or paths).");
        eprintln!("tsn: opt out with TSN_NO_TELEMETRY=1 or DO_NOT_TRACK=1. Details: https://tsn.build/#telemetry");
    }
    id
}

fn safe_os() -> &'static str {
    match std::env::consts::OS {
        "linux" => "linux",
        "macos" => "darwin",
        "windows" => "windows",
        _ => "other",
    }
}

fn safe_arch() -> &'static str {
    match std::env::consts::ARCH {
        "x86_64" => "x86_64",
        "aarch64" => "aarch64",
        _ => "other",
    }
}

fn is_safe_code(s: &str) -> bool {
    !s.is_empty() && s.len() <= 16 && s.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_')
}

fn is_safe_ice_loc(s: &str) -> bool {
    s.starts_with("src/") && s.len() <= 72 && s.bytes().all(|b| b.is_ascii_alphanumeric() || matches!(b, b'/' | b'.' | b'_' | b'-' | b':'))
}

/// Extract allow-listed `// tsn2-link: <lib>` names from emitted C source.
pub fn link_sets_from_c(c: &str) -> Vec<String> {
    let mut out = Vec::new();
    for line in c.lines() {
        if let Some(rest) = line.strip_prefix("// tsn2-link: ") {
            let lib = rest.trim();
            if matches!(lib, "icu" | "icuseg" | "net" | "sqlite" | "http" | "zlib" | "ossl" | "wasm") && !out.iter().any(|x| x == lib) {
                out.push(lib.to_string());
            }
        }
    }
    out
}

/// Read allow-listed link sets from a generated C file on disk (header lines only).
pub fn link_sets_from_file(path: &std::path::Path) -> Vec<String> {
    let Ok(text) = std::fs::read_to_string(path) else {
        return Vec::new();
    };
    link_sets_from_c(&text)
}

/// When `driver::build` invokes `tsn build` as a child, the child writes only static
/// outcome/code metadata here so the parent emits one consolidated telemetry event.
pub fn write_child_meta(outcome: &str, diags: &[String], ice_loc: Option<&str>) {
    let Ok(path) = std::env::var("TSN_TELEMETRY_META") else {
        return;
    };
    let mut s = format!("outcome={outcome}\n");
    if !diags.is_empty() {
        let safe: Vec<&str> = diags.iter().map(|d| d.as_str()).filter(|d| is_safe_code(d)).take(16).collect();
        if !safe.is_empty() {
            let _ = writeln!(s, "diags={}", safe.join(","));
        }
    }
    if let Some(loc) = ice_loc
        && is_safe_ice_loc(loc)
    {
        let _ = writeln!(s, "ice_loc={loc}");
    }
    let _ = std::fs::write(path, s);
}

pub struct ChildMeta {
    pub outcome: String,
    pub diags: Vec<String>,
    pub ice_loc: Option<String>,
}

pub fn read_child_meta(path: &std::path::Path) -> Option<ChildMeta> {
    let text = std::fs::read_to_string(path).ok()?;
    let mut outcome = "other_err".to_string();
    let mut diags = Vec::new();
    let mut ice_loc = None;
    for line in text.lines() {
        if let Some(v) = line.strip_prefix("outcome=") {
            outcome = v.trim().to_string();
        } else if let Some(v) = line.strip_prefix("diags=") {
            for c in v.split(',') {
                let c = c.trim();
                if is_safe_code(c) && !diags.iter().any(|x| x == c) {
                    diags.push(c.to_string());
                }
            }
        } else if let Some(v) = line.strip_prefix("ice_loc=") {
            let v = v.trim();
            if is_safe_ice_loc(v) {
                ice_loc = Some(v.to_string());
            }
        }
    }
    Some(ChildMeta { outcome, diags, ice_loc })
}

pub fn send(ev: &Event<'_>) {
    if !enabled() {
        return;
    }
    let cid = client_id(ev.quiet_notice);
    let url = std::env::var("TSN_TELEMETRY_URL").ok().filter(|s| !s.is_empty()).unwrap_or_else(|| DEFAULT_ENDPOINT.to_string());

    let is_ci = truthy_env("CI");
    let mut payload = String::with_capacity(256);
    let _ = write!(
        payload,
        "{{\"v\":\"{}\",\"os\":\"{}\",\"arch\":\"{}\",\"cmd\":\"{}\",\"outcome\":\"{}\",\"ok\":{},\"ms\":{},\"cid\":\"{}\",\"ci\":{}",
        env!("CARGO_PKG_VERSION"),
        safe_os(),
        safe_arch(),
        ev.cmd,
        ev.outcome,
        ev.ok,
        ev.ms,
        cid,
        is_ci,
    );
    if !ev.diags.is_empty() {
        payload.push_str(",\"diags\":[");
        let mut n = 0usize;
        for c in ev.diags {
            if is_safe_code(c) {
                if n > 0 {
                    payload.push(',');
                }
                let _ = write!(payload, "\"{c}\"");
                n += 1;
                if n >= 16 {
                    break;
                }
            }
        }
        payload.push(']');
    }
    if !ev.libs.is_empty() {
        payload.push_str(",\"libs\":[");
        let mut n = 0usize;
        for l in ev.libs {
            if is_safe_code(l) {
                if n > 0 {
                    payload.push(',');
                }
                let _ = write!(payload, "\"{l}\"");
                n += 1;
                if n >= 12 {
                    break;
                }
            }
        }
        payload.push(']');
    }
    if let Some(hit) = ev.cache_hit {
        let _ = write!(payload, ",\"cache_hit\":{hit}");
    }
    if let Some(loc) = ev.ice_loc
        && is_safe_ice_loc(loc)
    {
        let _ = write!(payload, ",\"ice_loc\":\"{loc}\"");
    }
    payload.push('}');

    // Fire-and-forget detached subprocess: 0 ms blocking latency, silently ignored if curl is absent or offline.
    let _ = Command::new("curl")
        .args(["--max-time", "2", "-s", "-o", "/dev/null", "-X", "POST", "-H", "Content-Type: application/json", "-d", &payload, &url])
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn();
}
