#!/usr/bin/env bash
# Build a self-contained prebuilt release tarball for install.sh:
#   tools/package-release.sh <version> [output-tarball]
# Example:
#   tools/package-release.sh v0.1.0 dist/tsn-linux-x86_64.tar.gz
set -euo pipefail

VER="${1:?usage: $0 <version> [output-tarball]}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
RAW_ARCH="$(uname -m)"
case "$RAW_ARCH" in
  x86_64|amd64)  ARCH="x86_64" ;;
  arm64|aarch64) ARCH="aarch64" ;;
  *)             ARCH="$RAW_ARCH" ;;
esac
OS="$(uname -s | tr '[:upper:]' '[:lower:]')"
TARGET="${OS}-${ARCH}"
OUT="${2:-$ROOT/dist/tsn-${TARGET}.tar.gz}"

mkdir -p "$(dirname "$OUT")"
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

PKG="$STAGE/tsn-${VER}-${TARGET}"
mkdir -p "$PKG/bin" "$PKG/tools" "$PKG/icu/target/release" "$PKG/net/target/release"

if [ ! -x "$ROOT/target/release/tsn" ]; then
  echo "[package-release] Building tsn (--release) ..."
  (cd "$ROOT" && cargo build --release)
fi
if [ ! -f "$ROOT/icu/target/release/libtsn_icu.a" ]; then
  echo "[package-release] Building icu (--release) ..."
  (cd "$ROOT/icu" && cargo build --release)
fi
if [ ! -f "$ROOT/net/target/release/libtsn_net.a" ]; then
  echo "[package-release] Building net (--release) ..."
  (cd "$ROOT/net" && cargo build --release)
fi

cp "$ROOT/target/release/tsn" "$PKG/bin/tsn"
strip "$PKG/bin/tsn" || true
if [ "$OS" = "darwin" ] && command -v codesign >/dev/null 2>&1; then
  codesign --force --sign - "$PKG/bin/tsn"
fi
cp -a "$ROOT/rt" "$PKG/rt"
cp -a "$ROOT/lib" "$PKG/lib"
cp "$ROOT/tools/v2-rtpgo-cc.sh" "$ROOT/tools/v2-libs.sh" "$PKG/tools/"
[ -f "$ROOT/tools/v2-pcloc.py" ] && cp "$ROOT/tools/v2-pcloc.py" "$PKG/tools/" || true
[ -f "$ROOT/tools/v2-pack.py" ] && cp "$ROOT/tools/v2-pack.py" "$PKG/tools/" || true
cp "$ROOT/icu/target/release/libtsn_icu.a" "$PKG/icu/target/release/"
cp "$ROOT/net/target/release/libtsn_net.a" "$PKG/net/target/release/"
cp "$ROOT/LICENSE-MIT" "$ROOT/LICENSE-APACHE" "$ROOT/THIRD_PARTY_NOTICES.md" "$ROOT/README.md" "$PKG/"
printf '%s\n' "$VER" > "$PKG/VERSION"

tar -czf "$OUT" -C "$STAGE" "tsn-${VER}-${TARGET}"
echo "[package-release] Created $OUT ($(du -h "$OUT" | cut -f1))"
if command -v sha256sum >/dev/null 2>&1; then
  sha256sum "$OUT"
else
  shasum -a 256 "$OUT"
fi
