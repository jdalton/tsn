#!/usr/bin/env sh
# tsn installer — https://tsn.build
# Usage:
#   curl -fsSL https://tsn.build/install.sh | sh
# Options (via env vars):
#   TSN_INSTALL_DIR   Where tsn lives (default: $HOME/.tsn)
#   TSN_BIN_DIR       Where the tsn launcher goes (default: $HOME/.local/bin)
#   TSN_VERSION       Release tag to install (default: latest)
#   TSN_FROM_SOURCE=1 Force building from source (requires git, rust/cargo, cc)
set -eu

REPO="${TSN_REPO:-typenoon/tsn}"
INSTALL_DIR="${TSN_INSTALL_DIR:-$HOME/.tsn}"
BIN_DIR="${TSN_BIN_DIR:-$HOME/.local/bin}"
VERSION="${TSN_VERSION:-latest}"
FROM_SOURCE="${TSN_FROM_SOURCE:-0}"

say() { printf '\033[1;33m[tsn]\033[0m %s\n' "$*"; }
warn() { printf '\033[1;33m[tsn] warning:\033[0m %s\n' "$*" >&2; }
die() { printf '\033[1;31m[tsn] error:\033[0m %s\n' "$*" >&2; exit 1; }
need() { command -v "$1" >/dev/null 2>&1 || die "missing required command: $1"; }

usage() {
  cat <<'EOF'
tsn installer — https://tsn.build
Usage:
  curl -fsSL https://tsn.build/install.sh | sh
Options (via env vars):
  TSN_INSTALL_DIR   Where tsn lives (default: $HOME/.tsn)
  TSN_BIN_DIR       Where the tsn launcher goes (default: $HOME/.local/bin)
  TSN_VERSION       Release tag to install (default: latest)
  TSN_FROM_SOURCE=1 Force building from source (requires git, rust/cargo, cc)
EOF
}

if [ "${1:-}" = "--help" ] || [ "${1:-}" = "-h" ]; then
  usage
  exit 0
fi

# Guard INSTALL_DIR against dangerous or relative paths before touching disk
case "$INSTALL_DIR" in
  ""|"/"|"."|".."|"$HOME"|"$HOME/"|"/usr"|"/usr/local"|"/bin"|"/etc"|"/tmp")
    die "refusing unsafe TSN_INSTALL_DIR: '$INSTALL_DIR' (choose a dedicated directory like \$HOME/.tsn)"
    ;;
  /*) ;;
  *)
    die "TSN_INSTALL_DIR must be an absolute path (got '$INSTALL_DIR')"
    ;;
esac

detect_target() {
  os="$(uname -s)"
  arch="$(uname -m)"
  case "$os" in
    Linux)  os_norm="linux" ;;
    Darwin) os_norm="darwin" ;;
    *)      die "unsupported OS: $os (supported: Linux x86_64, macOS Apple Silicon)" ;;
  esac
  case "$arch" in
    x86_64|amd64)  arch_norm="x86_64" ;;
    arm64|aarch64) arch_norm="aarch64" ;;
    *)             die "unsupported architecture: $arch" ;;
  esac
  if [ "$os_norm" = "linux" ] && [ "$arch_norm" != "x86_64" ]; then
    die "prebuilt Linux archives are currently x86_64 only (got $arch_norm); set TSN_FROM_SOURCE=1 to build from source"
  fi
  if [ "$os_norm" = "darwin" ] && [ "$arch_norm" != "aarch64" ]; then
    die "prebuilt macOS archives are currently Apple Silicon (arm64) only (got $arch_norm); set TSN_FROM_SOURCE=1 to build from source"
  fi
  printf '%s-%s' "$os_norm" "$arch_norm"
}

write_launcher() {
  bin_path="$1"
  mkdir -p "$BIN_DIR"
  cat > "$BIN_DIR/tsn" <<EOF
#!/usr/bin/env sh
export TSN_HOME="\${TSN_HOME:-$INSTALL_DIR}"
export TSN_LIB="\${TSN_LIB:-$INSTALL_DIR/lib}"
exec "$bin_path" "\$@"
EOF
  chmod +x "$BIN_DIR/tsn"
}

verify_sha256() {
  archive="$1"
  sums_file="$2"
  asset_name="$3"
  [ -s "$sums_file" ] || return 0
  expected="$(awk -v name="$asset_name" '$2 == name || $2 == ("*" name) { print $1; exit }' "$sums_file")"
  [ -n "$expected" ] || return 0
  if command -v sha256sum >/dev/null 2>&1; then
    actual="$(sha256sum "$archive" | awk '{ print $1 }')"
  elif command -v shasum >/dev/null 2>&1; then
    actual="$(shasum -a 256 "$archive" | awk '{ print $1 }')"
  else
    return 0
  fi
  [ "$actual" = "$expected" ] || die "SHA-256 mismatch for ${asset_name} (expected ${expected}, got ${actual})"
  say "Verified SHA-256 checksum for ${asset_name}."
}

try_prebuilt() {
  target="$1"
  asset="tsn-${target}.tar.gz"
  if [ "$VERSION" = "latest" ]; then
    base_url="https://github.com/${REPO}/releases/latest/download"
  else
    base_url="https://github.com/${REPO}/releases/download/${VERSION}"
  fi
  url="${base_url}/${asset}"
  sums_url="${base_url}/SHA256SUMS.txt"

  tmp="$(mktemp -d)"
  trap 'rm -rf "$tmp"' EXIT INT TERM

  say "Downloading prebuilt release (${asset}) ..."
  if ! curl -fsSL "$url" -o "$tmp/$asset" 2>/dev/null; then
    rm -rf "$tmp"
    trap - EXIT INT TERM
    return 1
  fi
  curl -fsSL "$sums_url" -o "$tmp/SHA256SUMS.txt" 2>/dev/null || true
  verify_sha256 "$tmp/$asset" "$tmp/SHA256SUMS.txt" "$asset"

  say "Installing prebuilt tsn to ${INSTALL_DIR} ..."
  mkdir -p "$tmp/extract"
  tar -xzf "$tmp/$asset" -C "$tmp/extract" --strip-components=1
  mkdir -p "$(dirname "$INSTALL_DIR")"
  rm -rf "${INSTALL_DIR}.old"
  if [ -d "$INSTALL_DIR" ]; then
    mv "$INSTALL_DIR" "${INSTALL_DIR}.old"
  fi
  mv "$tmp/extract" "$INSTALL_DIR"
  rm -rf "${INSTALL_DIR}.old" "$tmp"
  trap - EXIT INT TERM

  if [ -x "$INSTALL_DIR/bin/tsn" ]; then
    write_launcher "$INSTALL_DIR/bin/tsn"
  elif [ -x "$INSTALL_DIR/target/release/tsn" ]; then
    write_launcher "$INSTALL_DIR/target/release/tsn"
  else
    die "prebuilt archive did not contain a tsn executable"
  fi
  return 0
}

install_from_source() {
  need git
  need cargo
  if [ "$(uname -s)" = "Darwin" ]; then
    need clang
  else
    need gcc
  fi

  say "Building tsn from source in ${INSTALL_DIR} ..."
  if [ -d "$INSTALL_DIR/.git" ]; then
    git -C "$INSTALL_DIR" fetch --depth 1 origin main
    git -C "$INSTALL_DIR" reset --hard FETCH_HEAD
  else
    mkdir -p "$(dirname "$INSTALL_DIR")"
    rm -rf "${INSTALL_DIR}.old"
    if [ -d "$INSTALL_DIR" ]; then
      mv "$INSTALL_DIR" "${INSTALL_DIR}.old"
    fi
    git clone --depth 1 "https://github.com/${REPO}.git" "$INSTALL_DIR"
    rm -rf "${INSTALL_DIR}.old"
  fi

  say "Compiling compiler (cargo build --release) ..."
  (cd "$INSTALL_DIR" && cargo build --release)

  say "Building optional static runtime libraries (icu/ and net/) ..."
  (cd "$INSTALL_DIR/icu" && cargo build --release) || warn "icu build failed (Intl will be unavailable)"
  (cd "$INSTALL_DIR/net" && cargo build --release) || warn "net build failed (fetch/tls/sqlite will be unavailable)"

  write_launcher "$INSTALL_DIR/target/release/tsn"
}

main() {
  need curl
  need tar
  target="$(detect_target)"

  if [ "$FROM_SOURCE" = "1" ]; then
    install_from_source
  else
    if ! try_prebuilt "$target"; then
      say "No prebuilt archive found for ${target} (${VERSION}); falling back to source build."
      install_from_source
    fi
  fi

  if [ "$(uname -s)" = "Darwin" ]; then
    command -v clang >/dev/null 2>&1 || warn "clang not found — install Xcode Command Line Tools (xcode-select --install) to compile native binaries"
  else
    command -v gcc >/dev/null 2>&1 || warn "gcc not found — install gcc (e.g. apt install gcc) to compile native binaries"
  fi

  say "Installed tsn launcher at ${BIN_DIR}/tsn"
  case ":${PATH:-}:" in
    *":${BIN_DIR}:"*) ;;
    *)
      printf '\nAdd %s to your PATH:\n  export PATH="%s:$PATH"\n' "$BIN_DIR" "$BIN_DIR"
      ;;
  esac
  printf '\nGet started:\n  tsn --version\n  tsn run hello.ts\n  tsn build hello.ts -o hello\n'
}

main "$@"
