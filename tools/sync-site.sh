#!/usr/bin/env bash
# Sync static site assets in site/ from the repository's canonical files.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
mkdir -p "$ROOT/site/assets"
cp "$ROOT/install.sh" "$ROOT/site/install.sh"
cp "$ROOT/docs/llms.txt" "$ROOT/site/llms.txt"
cp "$ROOT/skills/tsn/SKILL.md" "$ROOT/site/SKILL.md"
cp "$ROOT/docs/assets/logo.svg" "$ROOT/site/favicon.svg"
cp "$ROOT/docs/assets/"*.svg "$ROOT/site/assets/"
echo "[sync-site] Synced install.sh, llms.txt, SKILL.md, favicon.svg, and SVG charts into site/"
