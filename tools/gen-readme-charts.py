#!/usr/bin/env python3
"""Generate sleek, theme-adaptive SVG hero banner and benchmark dashboard charts for README.md
directly from committed bench/results/*.txt files."""

from __future__ import annotations

import json
import math
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RESULTS = ROOT / "bench" / "results"
ASSETS = ROOT / "docs" / "assets"

FONT_SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, Helvetica, Arial, sans-serif"
FONT_MONO = "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace"

# Type Noon Design System — derived directly from docs/assets/logo.svg:
#   Obsidian #141517 · Warm Ivory #FDF9F1 · Noon Solar Gold #FEC945
# One luminous hero accent (tsn = Noon Gold) paired with restrained warm-neutral surfaces
# and calm mineral/slate comparison series (no clashing neon rainbow).
THEMES = {
    "light": {
        "bg": "#FAF8F4",
        "surface": "#FFFFFF",
        "surface2": "#F3EFE7",
        "border": "#E5DFD3",
        "border_hi": "#CFC7B6",
        "grid_dot": "#D4CCB9",
        "grid_line": "#E9E3D7",
        "parity": "#6F6B63",
        "text": "#141517",
        "muted": "#52525B",
        "subtle": "#78756E",
        "accent": "#D97706",
        "accent2": "#F5B82E",
        "accent_glow": "#FEC945",
        "accent_soft": "#FEF8E6",
        "accent_border": "#F2CB6B",
        "accent_text": "#A15C07",
        "warn": "#C94A3E",
        "warn_soft": "#FDF2F1",
        "bun": "#64748B",
        "bun2": "#8192A8",
        "bunc": "#475569",
        "bunc2": "#64748B",
        "node": "#B5B1A8",
        "node2": "#C9C5BC",
        "go": "#2A8C7D",
        "go2": "#48A999",
        "track": "#EEEAE1",
        "trace": "#D4CCB9",
    },
    "dark": {
        "bg": "#0C0D10",
        "surface": "#141519",
        "surface2": "#1B1D24",
        "border": "#242730",
        "border_hi": "#363A47",
        "grid_dot": "#262934",
        "grid_line": "#1D2028",
        "parity": "#9B9A94",
        "text": "#FDF9F1",
        "muted": "#A1A09A",
        "subtle": "#71717A",
        "accent": "#F5A623",
        "accent2": "#FEC945",
        "accent_glow": "#FEC945",
        "accent_soft": "#241D0C",
        "accent_border": "#6B4F12",
        "accent_text": "#FFD76A",
        "warn": "#E06C60",
        "warn_soft": "#291615",
        "bun": "#7D8FA8",
        "bun2": "#9BAAC0",
        "bunc": "#5E6E85",
        "bunc2": "#7889A1",
        "node": "#464954",
        "node2": "#5A5E6B",
        "go": "#4BA696",
        "go2": "#6BC4B4",
        "track": "#1E2028",
        "trace": "#2B2F3A",
    },
}


def esc(s: str) -> str:
    return (
        s.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )


LIBTABLE = RESULTS / "libtable-2026-12-14-v041.txt"


def parse_libtable(path=LIBTABLE):
    rows = {}
    profiles = set()
    for line in path.read_text().splitlines():
        fields = line.split()
        if len(fields) == 4 and fields[0] == "profile:" and fields[2] == "none":
            profiles.add(fields[1])
        if len(fields) != 7 or not fields[1].isdigit():
            continue
        name = fields[0]
        if name in rows:
            raise ValueError(f"duplicate workload {name}")
        # The printed ratios can hide a one-millisecond loss or a tie.
        row = dict(zip(("tsn", "node", "bun"), map(int, fields[1:4])))
        if min(row.values()) <= 0:
            raise ValueError(f"invalid elapsed time for {name}")
        rows[name] = dict(name=name, **row)
    if len(rows) != 41 or profiles != set(rows) or len(upstream(rows.values())) != 28:
        raise ValueError(f"incomplete workload or runtime profile data in {path}")
    return list(rows.values())


def upstream(rows):
    return [r for r in rows if r["name"] != "strbench" and not r["name"].endswith(("-ago", "-perf", "-hinted"))]


def comparison(rows, runtime):
    wins = sum(r["tsn"] < r[runtime] for r in rows)
    return wins, math.exp(sum(math.log(r["tsn"] / r[runtime]) for r in rows) / len(rows))


def parse_pitable() -> dict[str, dict[str, float]]:
    data: dict[str, dict[str, float]] = {}
    txt = (RESULTS / "pitable-2026-12-13.txt").read_text()
    for line in txt.splitlines():
        for key in (
            "version: wall ms",
            "version: peak RSS KB",
            "print: wall ms",
            "print: peak RSS KB",
            "tui: CPU ms",
            "tui: peak RSS KB",
            "e2e 40: CPU ms (sum)",
            "e2e 40: peak RSS KB (max)",
        ):
            if line.startswith(key):
                rest = line[len(key) :].split()
                data[key] = {
                    "tsn": float(rest[0]),
                    "node": float(rest[1]),
                    "nodeb": float(rest[2]),
                    "bun": float(rest[3]),
                    "bunc": float(rest[4]),
                }
    return data


def parse_sizetable() -> dict[str, dict[str, float]]:
    data: dict[str, dict[str, float]] = {}
    txt = (RESULTS / "sizetable-2026-12-09.txt").read_text()
    for line in txt.splitlines():
        s = line.strip()
        if s.startswith("start-up ms, median"):
            p = s[len("start-up ms, median") :].split()
            data["startup"] = {"tsn": float(p[0]), "node": float(p[1]), "bun": float(p[2]), "bunc": float(p[3]), "go": float(p[4])}
        elif s.startswith("peak RSS KB (ru_maxrss)"):
            p = s[len("peak RSS KB (ru_maxrss)") :].split()
            data["rss"] = {"tsn": float(p[0]), "node": float(p[1]), "bun": float(p[2]), "bunc": float(p[3]), "go": float(p[4])}
        elif s.startswith("executable bytes"):
            p = s[len("executable bytes") :].split()
            data["size"] = {"tsn": float(p[0]), "bunc": float(p[3]), "go": float(p[4])}
    return data


def svg_shell(w: int, h: int, th: dict[str, str], pid: str) -> list[str]:
    return [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img">',
        "  <defs>",
        f'    <pattern id="grid-{pid}" width="32" height="32" patternUnits="userSpaceOnUse">',
        f'      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="{th["grid_line"]}" stroke-width="0.5" opacity="0.20" />',
        f'      <circle cx="0" cy="0" r="0.8" fill="{th["grid_dot"]}" opacity="0.35" />',
        "    </pattern>",
        f'    <linearGradient id="grad-tsn-{pid}" x1="0" y1="0" x2="1" y2="0">',
        f'      <stop offset="0%" stop-color="{th["accent"]}" />',
        f'      <stop offset="100%" stop-color="{th["accent2"]}" />',
        "    </linearGradient>",
        f'    <linearGradient id="grad-tsn-v-{pid}" x1="0" y1="0" x2="0" y2="1">',
        f'      <stop offset="0%" stop-color="{th["accent2"]}" />',
        f'      <stop offset="100%" stop-color="{th["accent"]}" />',
        "    </linearGradient>",
        f'    <linearGradient id="grad-bun-{pid}" x1="0" y1="0" x2="1" y2="0">',
        f'      <stop offset="0%" stop-color="{th["bun"]}" />',
        f'      <stop offset="100%" stop-color="{th["bun2"]}" />',
        "    </linearGradient>",
        f'    <linearGradient id="grad-bunc-{pid}" x1="0" y1="0" x2="1" y2="0">',
        f'      <stop offset="0%" stop-color="{th["bunc"]}" />',
        f'      <stop offset="100%" stop-color="{th["bunc2"]}" />',
        "    </linearGradient>",
        f'    <linearGradient id="grad-go-{pid}" x1="0" y1="0" x2="1" y2="0">',
        f'      <stop offset="0%" stop-color="{th["go"]}" />',
        f'      <stop offset="100%" stop-color="{th["go2"]}" />',
        "    </linearGradient>",
        f'    <radialGradient id="glow-{pid}" cx="50%" cy="0%" r="70%">',
        f'      <stop offset="0%" stop-color="{th["accent_glow"]}" stop-opacity="0.09" />',
        f'      <stop offset="100%" stop-color="{th["accent_glow"]}" stop-opacity="0" />',
        "    </radialGradient>",
        "  </defs>",
        "  <style>",
        f"    .sans {{ font-family: {FONT_SANS}; }}",
        f"    .mono {{ font-family: {FONT_MONO}; }}",
        "  </style>",
        f'  <rect x="0.5" y="0.5" width="{w - 1}" height="{h - 1}" rx="0" fill="{th["bg"]}" stroke="{th["border"]}" />',
        f'  <rect x="1" y="1" width="{w - 2}" height="{h - 2}" rx="0" fill="url(#grid-{pid})" />',
        f'  <rect x="1" y="1" width="{w - 2}" height="{min(220, h - 2)}" rx="0" fill="url(#glow-{pid})" />',
    ]


def gen_hero_banner(theme_name: str, th: dict[str, str]) -> str:
    w, h = 920, 224
    out = svg_shell(w, h, th, f"hero-{theme_name}")

    # Subtle circuit/blueprint decorative traces in corners (GooseDB-inspired precision feel)
    out.append(f'  <path d="M 1 48 L 76 48 L 96 68 L 154 68" fill="none" stroke="{th["border_hi"]}" stroke-width="1" stroke-dasharray="3 3" opacity="0.7" />')
    out.append(f'  <circle cx="154" cy="68" r="2.5" fill="{th["accent"]}" opacity="0.85" />')
    out.append(f'  <path d="M 919 166 L 832 166 L 810 144 L 748 144" fill="none" stroke="{th["border_hi"]}" stroke-width="1" stroke-dasharray="3 3" opacity="0.7" />')
    out.append(f'  <circle cx="748" cy="144" r="2.5" fill="{th["accent"]}" opacity="0.85" />')
    # Crosshair accents
    for cx, cy in ((220, 44), (700, 44), (220, 180), (700, 180)):
        out.append(f'  <path d="M {cx-4} {cy} L {cx+4} {cy} M {cx} {cy-4} L {cx} {cy+4}" stroke="{th["border_hi"]}" stroke-width="1" opacity="0.6" />')

    # Centered T▶ squircle mark + tsn wordmark (centered cleanly around x=460)
    # Squircle badge at x=352..426, y=56..130 (74x74); wordmark at x=446..560
    out.append(f'  <rect x="352" y="56" width="74" height="74" rx="6" fill="#141517" stroke="{th["border_hi"]}" stroke-width="1.2" />')
    out.append('  <g transform="translate(352 56) scale(0.310924)">')
    out.append('    <g transform="translate(119 119) skewX(-10) translate(-119 -119)">')
    out.append('      <path d="M 48 71 H 146 Q 150 71 150 75 V 89 Q 150 93 146 93 H 109 V 164 Q 109 168 105 168 H 91 Q 87 168 87 164 V 93 H 48 Q 44 93 44 89 V 75 Q 44 71 48 71 Z" fill="#FDF9F1" />')
    out.append('      <path d="M 150 100.5 C 150 96.2 154.6 93.6 158.3 95.8 L 194.2 117.3 C 197.8 119.5 197.8 124.7 194.2 126.9 L 158.3 148.4 C 154.6 150.6 150 148.0 150 143.7 Z" fill="#FEC945" />')
    out.append('    </g>')
    out.append('  </g>')

    # Wordmark: ts (text) + n (accent)
    out.append(f'  <text x="446" y="114" class="sans" font-size="64" font-weight="800" letter-spacing="-2.5" fill="{th["text"]}">ts<tspan fill="{th["accent"]}">n</tspan></text>')

    # Tagline
    out.append(f'  <text x="460" y="158" text-anchor="middle" class="sans" font-size="15.5" font-weight="500" fill="{th["muted"]}">Compile TypeScript to native executables for CLIs, agents and servers</text>')

    # Compact status strip pills
    libs = upstream(parse_libtable())
    wins, geo = comparison(libs, "node")
    pills = [
        (f"{wins}/28 faster than Node", True),
        (f"{geo:.2f}× Node time (geomean)", False),
        ("28 unchanged npm libraries", False),
        ("40/40 pi coding agent e2e", False),
    ]
    total_w = sum(len(t) * 6.5 + 24 for t, _ in pills) + 10 * (len(pills) - 1)
    px = (w - total_w) / 2
    py = 178
    for txt, hi in pills:
        pw = len(txt) * 6.5 + 24
        bf = th["accent_soft"] if hi else th["surface"]
        bs = th["accent_border"] if hi else th["border"]
        tc = th["accent_text"] if hi else th["muted"]
        out.append(f'  <rect x="{px:.1f}" y="{py}" width="{pw:.1f}" height="24" rx="2" fill="{bf}" stroke="{bs}" />')
        out.append(f'  <text x="{px + pw/2:.1f}" y="{py + 15.5}" text-anchor="middle" class="mono" font-size="10.8" font-weight="{"700" if hi else "500"}" fill="{tc}">{esc(txt)}</text>')
        px += pw + 10

    out.append("</svg>")
    return "\n".join(out) + "\n"


def gen_libs_dashboard(theme_name: str, th: dict[str, str]) -> str:
    rows = parse_libtable()
    libs = sorted(upstream(rows), key=lambda r: r["tsn"] / r["node"])
    out = svg_shell(960, 600, th, f"libs-{theme_name}")
    out.append("  <title>Elapsed time on 28 unchanged npm libraries, in milliseconds</title>")

    def label(x, y, value, color="text", size=12, weight=500, end=False, mono=False):
        anchor = "end" if end else "start"
        font = "mono" if mono else "sans"
        out.append(f'  <text x="{x}" y="{y}" text-anchor="{anchor}" class="{font}" font-size="{size}" font-weight="{weight}" fill="{th[color]}">{esc(str(value))}</text>')

    label(26, 37, "Runtime on 28 unchanged npm libraries", size=23, weight=750)
    label(933, 35, LIBTABLE.read_text().splitlines()[0].removeprefix("# "), "accent_text", 13, 600, True, True)
    label(26, 61, "Best of five fresh processes, including startup  ·  Linux x86-64  ·  C -O2  ·  No runtime PGO  ·  Node 24.22.2  ·  Bun 1.4.4", "muted", 13)
    for i, (runtime, title) in enumerate([("node", "Node"), ("bun", "Bun")]):
        x = 26 + 466 * i
        wins, geo = comparison(libs, runtime)
        ties = sum(r["tsn"] == r[runtime] for r in libs)
        out.append(f'  <rect x="{x}" y="82" width="442" height="73" fill="{th["surface"]}" stroke="{th["border"]}" />')
        label(x + 16, 113, f"{geo:.2f}×", "accent_text", 24, 750)
        label(x + 16, 138, f"{title} time, geometric mean", "muted", 12)
        label(x + 244, 113, f"{wins} / 28", size=23, weight=750)
        label(x + 244, 138, f"Faster than {title}" + (f"  ·  {ties} tied" if ties else ""), "muted", 12)

    label(26, 185, "tsn time as a share of Node time", weight=700, size=15)
    label(934, 185, "Shorter bars are faster. The vertical line marks parity with Node.", "muted", 12, end=True)
    scale = 136 / max(1, max(r["tsn"] / r["node"] for r in libs))
    for group in range(2):
        x = 26 + 466 * group
        for offset, title in [(0, "Library"), (256, "tsn / Node"), (317, "tsn"), (378, "Node"), (440, "Bun")]:
            label(x + offset, 215, title, "muted", 11.5, 600, offset > 0)
        for i, r in enumerate(libs[group*14:group*14+14]):
            y = 239 + 22 * i
            ratio = r["tsn"] / r["node"]
            color = "accent" if ratio < 1 else "warn" if ratio > 1 else "muted"
            label(x, y, r["name"], size=12.5)
            out.append(f'  <rect x="{x+118}" y="{y-9}" width="{scale*ratio:.2f}" height="8" fill="{th[color]}" />')
            for offset, key in [(317, "tsn"), (378, "node"), (440, "bun")]:
                label(x + offset, y, f'{r[key]:,}', "accent_text" if key == "tsn" else "text", 12, 600 if key == "tsn" else 400, True, True)
        parity = x + 118 + scale
        out.append(f'  <path d="M {parity:.2f} 224 v 309" stroke="{th["parity"]}" stroke-dasharray="2 2"/>')
    out.append(f'  <path d="M 26 547 H 934" stroke="{th["border_hi"]}"/>')
    label(26, 577, "Full suite of 41 programs", weight=650, size=13)
    for x, runtime, title in [(305, "node", "Node"), (635, "bun", "Bun")]:
        wins, geo = comparison(rows, runtime)
        label(x, 577, f"{geo:.2f}× {title} time  ·  faster on {wins} of 41", "muted", 13)
    out.append("</svg>")
    return "\n".join(out) + "\n"


def gen_pi_dashboard(theme_name: str, th: dict[str, str]) -> str:
    d = parse_pitable()
    w, h = 920, 462
    out = svg_shell(w, h, th, f"pi-{theme_name}")

    # Header
    out.append(f'  <rect x="26" y="20" width="94" height="20" rx="2" fill="{th["accent_soft"]}" stroke="{th["accent_border"]}" />')
    out.append(f'  <text x="73" y="33.5" text-anchor="middle" class="mono" font-size="10" font-weight="700" fill="{th["accent_text"]}">REAL-WORLD</text>')
    out.append(f'  <text x="130" y="35" class="sans" font-size="18.5" font-weight="700" fill="{th["text"]}">The pi Coding Agent — Compiled Unmodified to Native Binary</text>')
    out.append(f'  <text x="26" y="57" class="sans" font-size="12" fill="{th["muted"]}">pi-mono e9134c2f9 · -O2 split native build (67.8 MB stripped) · Geomean 0.10× time &amp; 0.31× peak RSS vs Node (0.22× time vs Bun)</text>')

    # 4 KPI Cards
    kpis = [
        ("STARTUP (--version)", "20.4 ms", "38×", "vs 784 ms Node · 220 ms Bun", True),
        ("40-CASE E2E CPU", "3.88 s", "15.2×", "vs 58.9 s Node · 30.9 s Bun", True),
        ("PEAK MEMORY (GEOMEAN)", "0.31×", "-69%", "37.4 MiB vs 166 MiB Node", False),
        ("E2E OUTPUT PARITY", "40 / 40", "100%", "Bun 29/40 · bun --compile 27/40", False),
    ]
    kw, kgap, ky, kh = 206, 14, 72, 76
    for i, (eyebrow, big, pill, foot, hi) in enumerate(kpis):
        kx = 26 + i * (kw + kgap)
        out.append(f'  <rect x="{kx}" y="{ky}" width="{kw}" height="{kh}" rx="2" fill="{th["surface"]}" stroke="{th["accent_border"] if hi else th["border"]}" />')
        out.append(f'  <text x="{kx + 14}" y="{ky + 19}" class="mono" font-size="9.5" font-weight="600" letter-spacing="0.7" fill="{th["subtle"]}">{eyebrow}</text>')
        out.append(f'  <text x="{kx + 14}" y="{ky + 48}" class="sans" font-size="23" font-weight="800" fill="{th["accent"] if hi else th["text"]}">{big}</text>')
        px = kx + kw - 54
        out.append(f'  <rect x="{px}" y="{ky + 28}" width="42" height="19" rx="2" fill="{th["accent_soft"]}" stroke="{th["accent_border"]}" />')
        out.append(f'  <text x="{px + 21}" y="{ky + 41}" text-anchor="middle" class="mono" font-size="10" font-weight="700" fill="{th["accent_text"]}">{pill}</text>')
        out.append(f'  <text x="{kx + 14}" y="{ky + 67}" class="sans" font-size="10.2" fill="{th["muted"]}">{esc(foot)}</text>')

    # Legend bar
    ly = 169
    items = [
        ("tsn (native)", f"url(#grad-tsn-pi-{theme_name})", True),
        ("bun --compile", f"url(#grad-bunc-pi-{theme_name})", False),
        ("Bun 1.4.4", f"url(#grad-bun-pi-{theme_name})", False),
        ("Node 24.22.2", th["node"], False),
    ]
    lx = 26
    for lbl, col, bold in items:
        out.append(f'  <rect x="{lx}" y="{ly - 9}" width="12" height="10" rx="1" fill="{col}" />')
        out.append(f'  <text x="{lx + 18}" y="{ly}" class="sans" font-size="11.5" font-weight="{"700" if bold else "400"}" fill="{th["text"] if bold else th["muted"]}">{esc(lbl)}</text>')
        lx += 18 + len(lbl) * 7.2 + 24

    # Left panel: Speed (4 workloads)
    out.append(f'  <rect x="26" y="182" width="456" height="260" rx="2" fill="{th["surface"]}" stroke="{th["border"]}" />')
    out.append(f'  <text x="44" y="206" class="sans" font-size="13.5" font-weight="700" fill="{th["text"]}">Execution Time (lower is better)</text>')

    speed_rows = [
        ("--version (wall)", d["version: wall ms"], "ms", "38× faster"),
        ("print mode (wall)", d["print: wall ms"], "ms", "11.6× faster"),
        ("TUI session (CPU)", d["tui: CPU ms"], "ms", "12.6× faster"),
        ("40-case e2e (CPU)", d["e2e 40: CPU ms (sum)"], "ms", "15.2× faster"),
    ]
    bar_x, bar_max = 162, 224
    fills = {
        "tsn": f"url(#grad-tsn-pi-{theme_name})",
        "bunc": f"url(#grad-bunc-pi-{theme_name})",
        "bun": f"url(#grad-bun-pi-{theme_name})",
        "node": th["node"],
    }
    for i, (label, vals, unit, callout) in enumerate(speed_rows):
        y = 224 + i * 54
        vmax = max(vals["tsn"], vals["bun"], vals["bunc"], vals["node"])
        out.append(f'  <text x="44" y="{y + 13}" class="sans" font-size="12" font-weight="600" fill="{th["text"]}">{esc(label)}</text>')
        out.append(f'  <text x="44" y="{y + 28}" class="mono" font-size="10.5" font-weight="700" fill="{th["accent_text"]}">{esc(callout)}</text>')
        for j, k in enumerate(("tsn", "bunc", "bun", "node")):
            by = y + j * 10.5
            bw = max(4.0, vals[k] / vmax * bar_max)
            out.append(f'  <rect x="{bar_x}" y="{by:.1f}" width="{bar_max}" height="8" rx="1" fill="{th["track"]}" opacity="0.55" />')
            out.append(f'  <rect x="{bar_x}" y="{by:.1f}" width="{bw:.1f}" height="8" rx="1" fill="{fills[k]}" />')
            vstr = f"{vals[k]:,.0f} {unit}" if vals[k] >= 100 else f"{vals[k]:.1f} {unit}"
            fw = "700" if k == "tsn" else "400"
            fc = th["accent_text"] if k == "tsn" else th["subtle"]
            out.append(f'  <text x="{bar_x + bar_max + 8}" y="{by + 7:.1f}" class="mono" font-size="10" font-weight="{fw}" fill="{fc}">{vstr}</text>')

    # Right panel: Memory & Binary Size
    out.append(f'  <rect x="498" y="182" width="396" height="260" rx="2" fill="{th["surface"]}" stroke="{th["border"]}" />')
    out.append(f'  <text x="516" y="206" class="sans" font-size="13.5" font-weight="700" fill="{th["text"]}">Peak Memory &amp; Standalone Size</text>')

    right_rows = [
        ("--version RSS", {"tsn": d["version: peak RSS KB"]["tsn"] / 1024, "bunc": d["version: peak RSS KB"]["bunc"] / 1024, "node": d["version: peak RSS KB"]["node"] / 1024}, "MiB", "4.4× less"),
        ("TUI Peak RSS", {"tsn": d["tui: peak RSS KB"]["tsn"] / 1024, "bunc": d["tui: peak RSS KB"]["bunc"] / 1024, "node": d["tui: peak RSS KB"]["node"] / 1024}, "MiB", "3.0× less"),
        ("e2e 40 Max RSS", {"tsn": d["e2e 40: peak RSS KB (max)"]["tsn"] / 1024, "bunc": d["e2e 40: peak RSS KB (max)"]["bunc"] / 1024, "node": d["e2e 40: peak RSS KB (max)"]["node"] / 1024}, "MiB", "2.7× less"),
        ("Executable Size", {"tsn": 67.8, "bunc": 121.5}, "MB", "1.8× smaller"),
    ]
    rx, rmax = 626, 176
    for i, (label, vals, unit, callout) in enumerate(right_rows):
        y = 224 + i * 54
        vmax = max(vals.values())
        out.append(f'  <text x="516" y="{y + 13}" class="sans" font-size="12" font-weight="600" fill="{th["text"]}">{esc(label)}</text>')
        out.append(f'  <text x="516" y="{y + 28}" class="mono" font-size="10.5" font-weight="700" fill="{th["accent_text"]}">{esc(callout)}</text>')
        order = [k for k in ("tsn", "bunc", "node") if k in vals]
        for j, k in enumerate(order):
            by = y + j * 12
            bw = max(5.0, vals[k] / vmax * rmax)
            out.append(f'  <rect x="{rx}" y="{by}" width="{rmax}" height="9" rx="1" fill="{th["track"]}" opacity="0.55" />')
            out.append(f'  <rect x="{rx}" y="{by}" width="{bw:.1f}" height="9" rx="1" fill="{fills[k]}" />')
            vstr = f"{vals[k]:.1f} {unit}" if vals[k] < 100 else f"{vals[k]:.0f} {unit}"
            fw = "700" if k == "tsn" else "400"
            fc = th["accent_text"] if k == "tsn" else th["subtle"]
            out.append(f'  <text x="{rx + rmax + 8}" y="{by + 8}" class="mono" font-size="10" font-weight="{fw}" fill="{fc}">{vstr}</text>')

    out.append("</svg>")
    return "\n".join(out) + "\n"


def gen_hello_dashboard(theme_name: str, th: dict[str, str]) -> str:
    d = parse_sizetable()
    w, h = 920, 296
    out = svg_shell(w, h, th, f"hello-{theme_name}")

    out.append(f'  <rect x="26" y="20" width="84" height="20" rx="2" fill="{th["accent_soft"]}" stroke="{th["accent_border"]}" />')
    out.append(f'  <text x="68" y="33.5" text-anchor="middle" class="mono" font-size="10" font-weight="700" fill="{th["accent_text"]}">FOOTPRINT</text>')
    out.append(f'  <text x="120" y="35" class="sans" font-size="18" font-weight="700" fill="{th["text"]}">Hello World: Start-up, Peak Memory &amp; Standalone Binary</text>')
    out.append(f'  <text x="26" y="56" class="sans" font-size="12" fill="{th["muted"]}">Median of 30 runs on Linux x86_64 · Stripped native executables · Lower is better</text>')

    cards = [
        (
            "Start-up Latency",
            "1.05 ms · 42× faster than Node",
            [
                ("Go 1.27", d["startup"]["go"], "ms", f"url(#grad-go-hello-{theme_name})"),
                ("tsn", d["startup"]["tsn"], "ms", f"url(#grad-tsn-hello-{theme_name})"),
                ("bun --compile", d["startup"]["bunc"], "ms", f"url(#grad-bunc-hello-{theme_name})"),
                ("Bun 1.4", d["startup"]["bun"], "ms", f"url(#grad-bun-hello-{theme_name})"),
                ("Node 24", d["startup"]["node"], "ms", th["node"]),
            ],
            "log",
        ),
        (
            "Peak Memory (RSS)",
            "5.2 MiB · 11.7× less than Node",
            [
                ("Go 1.27", d["rss"]["go"] / 1024, "MiB", f"url(#grad-go-hello-{theme_name})"),
                ("tsn", d["rss"]["tsn"] / 1024, "MiB", f"url(#grad-tsn-hello-{theme_name})"),
                ("bun --compile", d["rss"]["bunc"] / 1024, "MiB", f"url(#grad-bunc-hello-{theme_name})"),
                ("Bun 1.4", d["rss"]["bun"] / 1024, "MiB", f"url(#grad-bun-hello-{theme_name})"),
                ("Node 24", d["rss"]["node"] / 1024, "MiB", th["node"]),
            ],
            "linear",
        ),
        (
            "Standalone Binary",
            "0.94 MB · 116× smaller than Bun",
            [
                ("tsn (stripped)", d["size"]["tsn"] / 1e6, "MB", f"url(#grad-tsn-hello-{theme_name})"),
                ("Go 1.27", d["size"]["go"] / 1e6, "MB", f"url(#grad-go-hello-{theme_name})"),
                ("bun --compile", d["size"]["bunc"] / 1e6, "MB", f"url(#grad-bunc-hello-{theme_name})"),
            ],
            "log",
        ),
    ]

    card_w, gap = 280, 14
    for idx, (title, sub, rows, scale) in enumerate(cards):
        cx = 26 + idx * (card_w + gap)
        cy, ch = 74, 200
        out.append(f'  <rect x="{cx}" y="{cy}" width="{card_w}" height="{ch}" rx="2" fill="{th["surface"]}" stroke="{th["border"]}" />')
        out.append(f'  <text x="{cx + 16}" y="{cy + 25}" class="sans" font-size="13.5" font-weight="700" fill="{th["text"]}">{esc(title)}</text>')
        out.append(f'  <text x="{cx + 16}" y="{cy + 42}" class="mono" font-size="10.5" font-weight="700" fill="{th["accent_text"]}">{esc(sub)}</text>')

        vmax = max(v for _, v, _, _ in rows)
        bx, bmax = cx + 104, 102
        step = 26 if len(rows) == 5 else 38
        start_y = cy + 60 if len(rows) == 5 else cy + 68
        for j, (lbl, val, unit, col) in enumerate(rows):
            y = start_y + j * step
            is_tsn = lbl.startswith("tsn")
            out.append(f'  <text x="{bx - 8}" y="{y + 11}" text-anchor="end" class="sans" font-size="11" font-weight="{"700" if is_tsn else "400"}" fill="{th["text"] if is_tsn else th["muted"]}">{esc(lbl)}</text>')
            frac = (math.log1p(val * 3.0) / math.log1p(vmax * 3.0)) if scale == "log" else (val / vmax)
            bw = max(6.0, frac * bmax)
            out.append(f'  <rect x="{bx}" y="{y + 2}" width="{bmax}" height="12" rx="1" fill="{th["track"]}" opacity="0.6" />')
            out.append(f'  <rect x="{bx}" y="{y + 2}" width="{bw:.1f}" height="12" rx="1" fill="{col}" />')
            vtxt = f"{val:.2f} {unit}" if val < 10 else f"{val:.1f} {unit}"
            out.append(f'  <text x="{bx + bmax + 6}" y="{y + 11.5}" class="mono" font-size="10.2" font-weight="{"700" if is_tsn else "400"}" fill="{th["accent_text"] if is_tsn else th["subtle"]}">{vtxt}</text>')
        if scale == "log":
            out.append(f'  <text x="{cx + card_w - 14}" y="{cy + ch - 8}" text-anchor="end" class="mono" font-size="9" fill="{th["subtle"]}">log scale</text>')

    out.append("</svg>")
    return "\n".join(out) + "\n"


def gen_arch_diagram(theme_name: str, th: dict[str, str]) -> str:
    w, h = 920, 224
    out = svg_shell(w, h, th, f"arch-{theme_name}")

    out.append(f'  <rect x="26" y="18" width="102" height="20" rx="2" fill="{th["accent_soft"]}" stroke="{th["accent_border"]}" />')
    out.append(f'  <text x="77" y="31.5" text-anchor="middle" class="mono" font-size="10" font-weight="700" fill="{th["accent_text"]}">ARCHITECTURE</text>')
    out.append(f'  <text x="138" y="33" class="sans" font-size="17" font-weight="700" fill="{th["text"]}">TypeScript-First Native Compilation Pipeline</text>')
    out.append(f'  <text x="26" y="53" class="sans" font-size="12" fill="{th["muted"]}">Whole-program static types &amp; closed-world facts erase dynamic checks and boxing before emitting portable C</text>')

    boxes = [
        ("01", "TypeScript + npm", "Source & deps", "Closed-world graph", False),
        ("02", "tsrs Front End", "Rust TS7 checker", "Full static types", False),
        ("03", "HIR → MIR → LIR", "Static eval & opts", "Monomorph · Unbox", True),
        ("04", "C + Small Runtime", "One object model", "Mark-region GC", False),
        ("05", "Native Binary", "gcc -O2", "~1 MB · ~1 ms boot", True),
    ]
    bw, bh, gap, sx, sy = 156, 92, 22, 26, 74
    for i, (num, t1, t2, t3, accent) in enumerate(boxes):
        x = sx + i * (bw + gap)
        fill = th["accent_soft"] if accent else th["surface"]
        stroke = th["accent"] if accent else th["border_hi"]
        sw = "1.6" if accent else "1.1"
        out.append(f'  <rect x="{x}" y="{sy}" width="{bw}" height="{bh}" rx="2" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" />')
        out.append(f'  <text x="{x + 12}" y="{sy + 18}" class="mono" font-size="9.5" font-weight="700" fill="{th["accent_text"] if accent else th["subtle"]}">{num}</text>')
        out.append(f'  <text x="{x + bw/2:.1f}" y="{sy + 39}" text-anchor="middle" class="sans" font-size="12.5" font-weight="700" fill="{th["accent_text"] if accent else th["text"]}">{esc(t1)}</text>')
        out.append(f'  <text x="{x + bw/2:.1f}" y="{sy + 58}" text-anchor="middle" class="sans" font-size="11" fill="{th["muted"]}">{esc(t2)}</text>')
        out.append(f'  <text x="{x + bw/2:.1f}" y="{sy + 77}" text-anchor="middle" class="mono" font-size="10" fill="{th["subtle"]}">{esc(t3)}</text>')
        if i < len(boxes) - 1:
            ax1, ax2, ay = x + bw + 3, x + bw + gap - 5, sy + bh / 2
            out.append(f'  <line x1="{ax1}" y1="{ay:.1f}" x2="{ax2}" y2="{ay:.1f}" stroke="{th["accent"] if accent else th["parity"]}" stroke-width="1.8" />')
            out.append(f'  <polygon points="{ax2},{ay-4:.1f} {ax2+5},{ay:.1f} {ax2},{ay+4:.1f}" fill="{th["accent"] if accent else th["parity"]}" />')

    pills = [
        "Compile-time module eval",
        "Sealed built-in prototypes",
        "Pay-as-you-go icu/ & net/",
        "Node-style TS stack traces",
    ]
    pw, pgap, py = 208.0, 12.0, 184
    for i, p in enumerate(pills):
        px = 26.0 + i * (pw + pgap)
        out.append(f'  <rect x="{px:.1f}" y="{py}" width="{pw:.1f}" height="24" rx="2" fill="{th["surface"]}" stroke="{th["border"]}" />')
        out.append(f'  <text x="{px + pw/2:.1f}" y="{py + 15.5}" text-anchor="middle" class="mono" font-size="10" fill="{th["muted"]}">{esc(p)}</text>')

    out.append("</svg>")
    return "\n".join(out) + "\n"


def parse_http() -> dict[str, dict[str, float]]:
    rows: dict[str, dict[str, float]] = {}
    txt = (RESULTS / "realworld-http-2026-12-13.txt").read_text()
    for line in txt.splitlines():
        s = line.strip()
        if not s or s.startswith("#") or s.startswith("endpoint"):
            continue
        if s.startswith("cold_start_ms:"):
            vals = {}
            for part in s.split(":", 1)[1].split(","):
                k, v = part.strip().split()
                vals[k] = float(v)
            rows["cold_start_ms"] = vals
            continue
        if s.startswith("binary_bytes:"):
            vals = {}
            for part in s.split(":", 1)[1].split(","):
                k, v = part.strip().split()
                vals[k] = float(v)
            rows["binary_bytes"] = vals
            continue
        parts = s.split()
        if len(parts) == 12:
            ep, conc = parts[0], parts[1]
            rows[f"{ep}_c{conc}"] = {
                "tsn_rps": float(parts[2]),
                "node_rps": float(parts[3]),
                "bun_rps": float(parts[4]),
                "bunc_rps": float(parts[5]),
                "tsn_p99": float(parts[6]),
                "node_p99": float(parts[7]),
                "bun_p99": float(parts[8]),
                "tsn_rss": float(parts[9]),
                "node_rss": float(parts[10]),
                "bun_rss": float(parts[11]),
            }
    return rows


def parse_clis() -> dict[str, dict[str, float]]:
    rows: dict[str, dict[str, float]] = {}
    txt = (RESULTS / "realworld-clis-2026-12-13.txt").read_text()
    for line in txt.splitlines():
        s = line.strip()
        if not s or s.startswith("#") or s.startswith("workload") or s.startswith("geomean_"):
            continue
        parts = s.split()
        if len(parts) == 11:
            rows[parts[0]] = {
                "tsn_ms": float(parts[1]),
                "node_ms": float(parts[2]),
                "bun_ms": float(parts[3]),
                "bunc_ms": float(parts[4]),
                "tsn_cpu": float(parts[5]),
                "node_cpu": float(parts[6]),
                "tsn_rss": float(parts[7]) / 1024.0,
                "node_rss": float(parts[8]) / 1024.0,
                "tsn_mb": float(parts[9]) / 1e6,
                "bunc_mb": float(parts[10]) / 1e6,
            }
    return rows


def parse_daemon() -> dict[str, dict[str, float]]:
    rows: dict[str, dict[str, float]] = {}
    txt = (RESULTS / "realworld-daemon-2026-12-13.txt").read_text()
    for line in txt.splitlines():
        s = line.strip()
        if not s or s.startswith("#") or s.startswith("metric"):
            continue
        parts = s.split()
        if len(parts) == 4:
            rows[parts[0]] = {"tsn": float(parts[1]), "node": float(parts[2]), "ratio": float(parts[3])}
    return rows


def gen_http_dashboard(theme_name: str, th: dict[str, str]) -> str:
    d = parse_http()
    w, h = 920, 466
    out = svg_shell(w, h, th, f"http-{theme_name}")

    # Header
    out.append(f'  <rect x="26" y="20" width="96" height="20" rx="2" fill="{th["accent_soft"]}" stroke="{th["accent_border"]}" />')
    out.append(f'  <text x="74" y="33.5" text-anchor="middle" class="mono" font-size="10" font-weight="700" fill="{th["accent_text"]}">HTTP + SQLITE</text>')
    out.append(f'  <text x="132" y="35" class="sans" font-size="18.5" font-weight="700" fill="{th["text"]}">Real-World HTTP JSON + SQLite + Valibot API Service</text>')
    out.append(f'  <text x="26" y="57" class="sans" font-size="12" fill="{th["muted"]}">Unmodified TypeScript (node:http + node:sqlite 5,000 rows + valibot) · Byte-identical JSON · hey 10 s sustained, 0 non-200</text>')

    # 4 KPI Cards
    kpis = [
        ("SQLITE LIST (20 ROWS)", "40.7k", "2.08×", "req/s vs 19.6k Node · +38% Bun", True),
        ("POST VALIDATE (VALIBOT)", "79.8k", "+32%", "req/s vs 60.4k Node · +18% Bun", True),
        ("COLD START → HTTP 200", "3.98 ms", "48×", "vs 189 ms Node · ≈ Go 3.95 ms", False),
        ("STEADY RSS UNDER LOAD", "11.5 MiB", "17×", "vs 195 MiB Node · 62 MiB Bun", False),
    ]
    kw, kgap, ky, kh = 206, 14, 72, 76
    for i, (eyebrow, big, pill, foot, hi) in enumerate(kpis):
        kx = 26 + i * (kw + kgap)
        out.append(f'  <rect x="{kx}" y="{ky}" width="{kw}" height="{kh}" rx="2" fill="{th["surface"]}" stroke="{th["accent_border"] if hi else th["border"]}" />')
        out.append(f'  <text x="{kx + 14}" y="{ky + 19}" class="mono" font-size="9.5" font-weight="600" letter-spacing="0.6" fill="{th["subtle"]}">{eyebrow}</text>')
        out.append(f'  <text x="{kx + 14}" y="{ky + 48}" class="sans" font-size="22.5" font-weight="800" fill="{th["accent"] if hi else th["text"]}">{big}</text>')
        px = kx + kw - 54
        out.append(f'  <rect x="{px}" y="{ky + 28}" width="42" height="19" rx="2" fill="{th["accent_soft"]}" stroke="{th["accent_border"]}" />')
        out.append(f'  <text x="{px + 21}" y="{ky + 41}" text-anchor="middle" class="mono" font-size="10" font-weight="700" fill="{th["accent_text"]}">{pill}</text>')
        out.append(f'  <text x="{kx + 14}" y="{ky + 67}" class="sans" font-size="10.2" fill="{th["muted"]}">{esc(foot)}</text>')

    # Legend bar
    ly = 169
    items = [
        ("tsn (native)", f"url(#grad-tsn-http-{theme_name})", True),
        ("bun --compile", f"url(#grad-bunc-http-{theme_name})", False),
        ("Bun 1.4.4", f"url(#grad-bun-http-{theme_name})", False),
        ("Node 24.22.2", th["node"], False),
        ("Go (cold-start ref)", f"url(#grad-go-http-{theme_name})", False),
    ]
    lx = 26
    for lbl, col, bold in items:
        out.append(f'  <rect x="{lx}" y="{ly - 9}" width="12" height="10" rx="1" fill="{col}" />')
        out.append(f'  <text x="{lx + 18}" y="{ly}" class="sans" font-size="11.5" font-weight="{"700" if bold else "400"}" fill="{th["text"] if bold else th["muted"]}">{esc(lbl)}</text>')
        lx += 18 + len(lbl) * 7.2 + 22

    fills = {
        "tsn": f"url(#grad-tsn-http-{theme_name})",
        "bunc": f"url(#grad-bunc-http-{theme_name})",
        "bun": f"url(#grad-bun-http-{theme_name})",
        "node": th["node"],
        "go": f"url(#grad-go-http-{theme_name})",
    }

    # Left panel: Sustained Throughput (higher is better)
    out.append(f'  <rect x="26" y="182" width="460" height="264" rx="2" fill="{th["surface"]}" stroke="{th["border"]}" />')
    out.append(f'  <text x="44" y="206" class="sans" font-size="13.5" font-weight="700" fill="{th["text"]}">Sustained Throughput (req/s · higher is better)</text>')

    tput_rows = [
        ("GET /items (c=64)", d["items_c64"], "2.08× Node · +38% Bun"),
        ("GET /items/42 (c=16)", d["item42_c16"], "+23% Node"),
        ("POST /validate (c=16)", d["validate_c16"], "+32% Node · +18% Bun"),
        ("POST /validate (c=64)", d["validate_c64"], "+24% Node · +14% Bun"),
    ]
    bar_x, bar_max = 180, 224
    for i, (label, row, callout) in enumerate(tput_rows):
        y = 224 + i * 55
        vals = {"tsn": row["tsn_rps"] / 1000.0, "bunc": row["bunc_rps"] / 1000.0, "bun": row["bun_rps"] / 1000.0, "node": row["node_rps"] / 1000.0}
        vmax = max(vals.values())
        out.append(f'  <text x="44" y="{y + 13}" class="sans" font-size="11.8" font-weight="600" fill="{th["text"]}">{esc(label)}</text>')
        out.append(f'  <text x="44" y="{y + 28}" class="mono" font-size="9.8" font-weight="700" fill="{th["accent_text"]}">{esc(callout)}</text>')
        for j, k in enumerate(("tsn", "bunc", "bun", "node")):
            by = y + j * 10.5
            bw = max(4.0, vals[k] / vmax * bar_max)
            out.append(f'  <rect x="{bar_x}" y="{by:.1f}" width="{bar_max}" height="8" rx="1" fill="{th["track"]}" opacity="0.55" />')
            out.append(f'  <rect x="{bar_x}" y="{by:.1f}" width="{bw:.1f}" height="8" rx="1" fill="{fills[k]}" />')
            vstr = f"{vals[k]:.1f}k"
            fw = "700" if k == "tsn" else "400"
            fc = th["accent_text"] if k == "tsn" else th["subtle"]
            out.append(f'  <text x="{bar_x + bar_max + 8}" y="{by + 7:.1f}" class="mono" font-size="10" font-weight="{fw}" fill="{fc}">{vstr}</text>')

    # Right panel: Cold Start, Latency, Memory & Binary Size (lower is better)
    out.append(f'  <rect x="502" y="182" width="392" height="264" rx="2" fill="{th["surface"]}" stroke="{th["border"]}" />')
    out.append(f'  <text x="520" y="206" class="sans" font-size="13.5" font-weight="700" fill="{th["text"]}">Footprint &amp; Tail Latency (lower is better)</text>')

    right_rows = [
        ("Cold Start → 200", [("go", d["cold_start_ms"]["go"]), ("tsn", d["cold_start_ms"]["tsn"]), ("bunc", d["cold_start_ms"]["bunc"]), ("node", d["cold_start_ms"]["node"])], "ms", "48× faster (log)", "log"),
        ("Steady RSS (c=64)", [("tsn", d["items_c64"]["tsn_rss"]), ("bun", d["items_c64"]["bun_rss"]), ("node", d["items_c64"]["node_rss"])], "MiB", "17× less", "linear"),
        ("p99 Latency (c=64)", [("tsn", d["items_c64"]["tsn_p99"]), ("bun", d["items_c64"]["bun_p99"]), ("node", d["items_c64"]["node_p99"])], "ms", "2.1× lower", "linear"),
        ("Standalone Size", [("tsn", d["binary_bytes"]["tsn_stripped"] / 1e6), ("bunc", d["binary_bytes"]["bunc"] / 1e6)], "MB", "10.3× smaller", "linear"),
    ]
    rx, rmax = 636, 172
    for i, (label, pairs, unit, callout, scale) in enumerate(right_rows):
        y = 224 + i * 55
        vmax = max(v for _, v in pairs)
        out.append(f'  <text x="520" y="{y + 13}" class="sans" font-size="11.8" font-weight="600" fill="{th["text"]}">{esc(label)}</text>')
        out.append(f'  <text x="520" y="{y + 28}" class="mono" font-size="10" font-weight="700" fill="{th["accent_text"]}">{esc(callout)}</text>')
        step = 10.5 if len(pairs) == 4 else (13.0 if len(pairs) == 3 else 16.0)
        bh = 8.0 if len(pairs) == 4 else (9.5 if len(pairs) == 3 else 11.0)
        for j, (k, val) in enumerate(pairs):
            by = y + j * step
            frac = (math.log1p(val * 2.0) / math.log1p(vmax * 2.0)) if scale == "log" else (val / vmax)
            bw = max(5.0, frac * rmax)
            out.append(f'  <rect x="{rx}" y="{by:.1f}" width="{rmax}" height="{bh:.1f}" rx="1" fill="{th["track"]}" opacity="0.55" />')
            out.append(f'  <rect x="{rx}" y="{by:.1f}" width="{bw:.1f}" height="{bh:.1f}" rx="1" fill="{fills[k]}" />')
            vstr = f"{val:.2f} {unit}" if val < 10 else f"{val:.1f} {unit}"
            fw = "700" if k == "tsn" else "400"
            fc = th["accent_text"] if k == "tsn" else th["subtle"]
            out.append(f'  <text x="{rx + rmax + 8}" y="{by + bh - 1:.1f}" class="mono" font-size="9.8" font-weight="{fw}" fill="{fc}">{vstr}</text>')

    out.append("</svg>")
    return "\n".join(out) + "\n"


def gen_realworld_dashboard(theme_name: str, th: dict[str, str]) -> str:
    clis = parse_clis()
    dm = parse_daemon()
    w, h = 920, 444
    out = svg_shell(w, h, th, f"rw-{theme_name}")

    # Header
    out.append(f'  <rect x="26" y="20" width="124" height="20" rx="2" fill="{th["accent_soft"]}" stroke="{th["accent_border"]}" />')
    out.append(f'  <text x="88" y="33.5" text-anchor="middle" class="mono" font-size="10" font-weight="700" fill="{th["accent_text"]}">CLIS &amp; PROD DAEMON</text>')
    out.append(f'  <text x="160" y="35" class="sans" font-size="18.5" font-weight="700" fill="{th["text"]}">Unmodified npm CLIs &amp; Production Agent Daemon</text>')
    out.append(f'  <text x="26" y="57" class="sans" font-size="12" fill="{th["muted"]}">Byte-identical output on Prettier, Terser &amp; Markdown docs site (plain -O2, no PGO) · Production ~4,700-file TS daemon</text>')

    # Legend bar
    ly = 82
    items = [
        ("tsn (native)", f"url(#grad-tsn-rw-{theme_name})", True),
        ("tsn slower (1-thread)", th["warn"], False),
        ("Bun 1.4.4", f"url(#grad-bun-rw-{theme_name})", False),
        ("Node 24.22.2", th["node"], False),
    ]
    lx = 26
    for lbl, col, bold in items:
        out.append(f'  <rect x="{lx}" y="{ly - 9}" width="12" height="10" rx="1" fill="{col}" />')
        out.append(f'  <text x="{lx + 18}" y="{ly}" class="sans" font-size="11.5" font-weight="{"700" if bold else "400"}" fill="{th["text"] if bold else th["muted"]}">{esc(lbl)}</text>')
        lx += 18 + len(lbl) * 7.1 + 20

    fills = {
        "tsn": f"url(#grad-tsn-rw-{theme_name})",
        "warn": th["warn"],
        "bun": f"url(#grad-bun-rw-{theme_name})",
        "node": th["node"],
    }

    # Left panel: Real-world npm CLIs (wall time, lower is better)
    out.append(f'  <rect x="26" y="96" width="448" height="326" rx="2" fill="{th["surface"]}" stroke="{th["border"]}" />')
    out.append(f'  <text x="44" y="120" class="sans" font-size="13.5" font-weight="700" fill="{th["text"]}">Real-World npm CLIs (wall ms · lower is better)</text>')
    out.append(f'  <text x="44" y="137" class="mono" font-size="10.2" fill="{th["accent_text"]}">Geomean: 0.68× wall · 0.37× CPU · 0.44× RSS vs Node</text>')

    cli_rows = [
        ("Prettier single file", clis["prettier_single"], "4.2× faster · 0.13× CPU", False),
        ("Docs site (150 md)", clis["docs_site"], "2.0× · 14.5 MB bin", False),
        ("Prettier batch (50)", clis["prettier_batch"], "1.03× wall · 0.47× CPU", False),
        ("Terser (3 bundles)", clis["terser_3bundles"], "1.80× (1T) · 0.96× CPU", True),
    ]
    bx, bmax = 204, 184
    for i, (label, row, callout, is_loss) in enumerate(cli_rows):
        y = 154 + i * 62
        vals = {"tsn": row["tsn_ms"], "bun": row["bun_ms"], "node": row["node_ms"]}
        vmax = max(vals.values())
        out.append(f'  <text x="44" y="{y + 13}" class="sans" font-size="12" font-weight="600" fill="{th["text"]}">{esc(label)}</text>')
        out.append(f'  <text x="44" y="{y + 28}" class="mono" font-size="9.6" font-weight="700" fill="{th["warn"] if is_loss else th["accent_text"]}">{esc(callout)}</text>')
        for j, k in enumerate(("tsn", "bun", "node")):
            by = y + j * 13
            bw = max(5.0, vals[k] / vmax * bmax)
            fcol = fills["warn"] if (k == "tsn" and is_loss) else fills[k]
            out.append(f'  <rect x="{bx}" y="{by}" width="{bmax}" height="9.5" rx="1" fill="{th["track"]}" opacity="0.55" />')
            out.append(f'  <rect x="{bx}" y="{by}" width="{bw:.1f}" height="9.5" rx="1" fill="{fcol}" />')
            vstr = f"{vals[k]:,.0f} ms"
            fw = "700" if k == "tsn" else "400"
            fc = (th["warn"] if is_loss else th["accent_text"]) if k == "tsn" else th["subtle"]
            out.append(f'  <text x="{bx + bmax + 8}" y="{by + 8}" class="mono" font-size="10" font-weight="{fw}" fill="{fc}">{vstr}</text>')

    out.append(f'  <text x="44" y="408" class="sans" font-size="9.8" fill="{th["subtle"]}">Terser: Node/Bun use ~2 cores (GC+JIT); tsn is 1-thread (less total CPU &amp; RSS).</text>')

    # Right panel: Production TypeScript Agent Daemon (~4,700 files, 188 npm pkgs)
    out.append(f'  <rect x="490" y="96" width="404" height="326" rx="2" fill="{th["surface"]}" stroke="{th["border"]}" />')
    out.append(f'  <text x="508" y="120" class="sans" font-size="13.5" font-weight="700" fill="{th["text"]}">Production TS Daemon (~4,700 files, 188 pkgs)</text>')
    out.append(f'  <text x="508" y="137" class="mono" font-size="10.2" fill="{th["accent_text"]}">Unmodified source · 0 errors · 170 MB ≈ Node SEA</text>')

    dm_rows = [
        ("Cold --version", dm["cold_version_wall_ms"]["tsn"], dm["cold_version_wall_ms"]["node"], "ms", "55× faster", "log"),
        ("Stream connect", dm["stream_400lps_connect_ms"]["tsn"], dm["stream_400lps_connect_ms"]["node"], "ms", "6.7× faster", "linear"),
        ("400/s Load RSS", dm["stream_400lps_load_rss_mb"]["tsn"], dm["stream_400lps_load_rss_mb"]["node"], "MB", "3.9× less (8.7× anon)", "linear"),
        ("120r TLS Soak RSS", dm["soak_120r_tls_rss_r120_mb"]["tsn"], dm["soak_120r_tls_rss_r120_mb"]["node"], "MB", "2.8× less (flat r100+)", "linear"),
        ("120r Soak CPU", dm["soak_120r_tls_total_cpu_s"]["tsn"], dm["soak_120r_tls_total_cpu_s"]["node"], "s", "42% less CPU", "linear"),
    ]
    rx, rmax = 640, 168
    for i, (label, v_tsn, v_node, unit, callout, scale) in enumerate(dm_rows):
        y = 154 + i * 50
        vmax = max(v_tsn, v_node)
        out.append(f'  <text x="508" y="{y + 12}" class="sans" font-size="11.6" font-weight="600" fill="{th["text"]}">{esc(label)}</text>')
        out.append(f'  <text x="508" y="{y + 26}" class="mono" font-size="9.5" font-weight="700" fill="{th["accent_text"]}">{esc(callout)}</text>')
        for j, (k, val) in enumerate((("tsn", v_tsn), ("node", v_node))):
            by = y + j * 14
            frac = (math.log1p(val * 0.5) / math.log1p(vmax * 0.5)) if scale == "log" else (val / vmax)
            bw = max(5.0, frac * rmax)
            out.append(f'  <rect x="{rx}" y="{by}" width="{rmax}" height="10" rx="1" fill="{th["track"]}" opacity="0.55" />')
            out.append(f'  <rect x="{rx}" y="{by}" width="{bw:.1f}" height="10" rx="1" fill="{fills[k]}" />')
            vstr = f"{val:.1f} {unit}" if val < 100 else f"{val:,.0f} {unit}"
            fw = "700" if k == "tsn" else "400"
            fc = th["accent_text"] if k == "tsn" else th["subtle"]
            out.append(f'  <text x="{rx + rmax + 8}" y="{by + 8.5}" class="mono" font-size="9.8" font-weight="{fw}" fill="{fc}">{vstr}</text>')

    out.append("</svg>")
    return "\n".join(out) + "\n"


def sync_site_timings():
    """Embed the same measurements for the accessible HTML table."""
    rows = parse_libtable()
    old = {r["name"]: r for r in parse_libtable(RESULTS / "libtable-2026-12-14-cb3b11e7-repeat.txt")}
    names = {r["name"] for r in upstream(rows)}
    for row in rows:
        row["upstream"] = row["name"] in names
        row["before"] = old[row["name"]]["tsn"]
    site = ROOT / "site" / "index.html"
    start = '<script type="application/json" id="library-data">'
    prefix, data = site.read_text().split(start)
    _, suffix = data.split("</script>", 1)
    payload = json.dumps(rows, separators=(",", ":")).replace("<", r"\u003c")
    site.write_text(prefix + start + payload + "</script>" + suffix)


def main() -> None:
    sync_site_timings()
    ASSETS.mkdir(parents=True, exist_ok=True)
    for name, th in THEMES.items():
        (ASSETS / f"hero-banner-{name}.svg").write_text(gen_hero_banner(name, th))
        (ASSETS / f"bench-libs-{name}.svg").write_text(gen_libs_dashboard(name, th))
        (ASSETS / f"bench-pi-{name}.svg").write_text(gen_pi_dashboard(name, th))
        (ASSETS / f"bench-http-{name}.svg").write_text(gen_http_dashboard(name, th))
        (ASSETS / f"bench-realworld-{name}.svg").write_text(gen_realworld_dashboard(name, th))
        (ASSETS / f"bench-hello-{name}.svg").write_text(gen_hello_dashboard(name, th))
        (ASSETS / f"architecture-{name}.svg").write_text(gen_arch_diagram(name, th))
    print(f"Generated 14 SVGs in {ASSETS}")


if __name__ == "__main__":
    main()
