//! TSN_PROF=1: phase marks on stderr — wall time since start, time since the previous mark, RSS and peak RSS (VmHWM) —
//! to break a compile down by phase (docs/REPORT-cfast.md). Costs nothing when off.
use std::sync::Mutex;
use std::sync::OnceLock;
use std::time::Instant;

static ON: OnceLock<bool> = OnceLock::new();
static LAST: Mutex<Option<(Instant, Instant)>> = Mutex::new(None);

pub fn on() -> bool {
    *ON.get_or_init(|| std::env::var("TSN_PROF").is_ok())
}

fn status_mb(key: &str) -> u64 {
    std::fs::read_to_string("/proc/self/status")
        .ok()
        .and_then(|s| s.lines().find(|l| l.starts_with(key)).and_then(|l| l.split_whitespace().nth(1)).and_then(|v| v.parse::<u64>().ok()))
        .unwrap_or(0)
        >> 10
}

/// Print a mark: `[prof] <since start>s +<since last>s rss=<MB> hwm=<MB> <label>`.
pub fn mark(label: &str) {
    if !on() {
        return;
    }
    let now = Instant::now();
    let mut g = LAST.lock().unwrap();
    let (start, last) = g.unwrap_or((now, now));
    *g = Some((start, now));
    eprintln!("[prof] {:8.2}s {:+8.2}s rss={:>6}MB hwm={:>6}MB {label}", (now - start).as_secs_f64(), (now - last).as_secs_f64(), status_mb("VmRSS:"), status_mb("VmHWM:"));
}
