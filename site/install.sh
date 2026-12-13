#!/usr/bin/env sh
# One-line installer for tsn (https://tsn.build · https://github.com/typenoon/tsn)
# Usage:
#   curl -fsSL https://tsn.build/install.sh | sh
#   curl -fsSL https://tsn.build/install.sh | sh -s -- --from-source
#
# Environment overrides:
#   TSN_INSTALL_DIR   Installation root (default: $HOME/.tsn)
#   TSN_BIN_DIR       Directory for the `tsn` launcher (default: $HOME/.local/bin)
#   TSN_VERSION       Release tag to install, e.g. v0.1.0 (default: latest)
#   TSN_REPO          GitHub repo (default: typenoon/tsn)
set -eu

REPO="${TSN_REPO:-typenoon/tsn}"
INSTALL_DIR="${TSN_INSTALL_DIR:-$HOME/.tsn}"
BIN_DIR="${TSN_BIN_DIR:-$HOME/.local/bin}"
VERSION="${TSN_VERSION:-latest}"
FROM_SOURCE=0

for arg in "$@"; do
  case "$arg" in
    --from-source) FROM_SOURCE=1 ;;
    -h|--help)
      sed -n '2,12s/^# \{0,1\}//p' "$0"
      exit 0
      ;;
    *)
      printf 'tsn installer: unknown option: %s\n' "$arg" >&2
      exit 2
      ;;
  esac
done

say() { printf '[tsn] %s\n' "$*"; }
die() { printf '[tsn] error: %s\n' "$*" >&2; exit 1; }
need() { command -v "$1" >/dev/null 2>&1 || die "required tool not found: $1"; }

detect_target() {
  os="$(uname -s)"
  arch="$(uname -m)"
  case "$os" in
    Linux)  os_id="linux" ;;
    Darwin) die "macOS (kqueue) support is on the roadmap; tsn currently targets Linux x86_64 (try Docker or a Linux VM)." ;;
    *)      die "unsupported OS: $os (tsn currently targets Linux x86_64)" ;;
  esac
  case "$arch" in
    x86_64|amd64)   arch_id="x86_64" ;;
    arm64|aarch64)  arch_id="aarch64" ;;
    *)              die "unsupported architecture: $arch" ;;
  esac
  printf '%s-%s' "$os_id" "$arch_id"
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

try_prebuilt() {
  target="$1"
  if [ "$VERSION" = "latest" ]; then
    url="https://github.com/${REPO}/releases/latest/download/tsn-${target}.tar.gz"
  else
    url="https://github.com/${REPO}/releases/download/${VERSION}/tsn-${target}.tar.gz"
  fi

  tmp="$(mktemp -d)"
  trap 'rm -rf "$tmp"' EXIT INT TERM

  say "Checking prebuilt release for ${target} ..."
  if ! curl -fsSL "$url" -o "$tmp/tsn.tar.gz" 2>/dev/null; then
    rm -rf "$tmp"
    trap - EXIT INT TERM
    return 1
  fi

  say "Installing prebuilt tsn to ${INSTALL_DIR} ..."
  rm -rf "$INSTALL_DIR"
  mkdir -p "$INSTALL_DIR"
  tar -xzf "$tmp/tsn.tar.gz" -C "$INSTALL_DIR" --strip-components=1
  rm -rf "$tmp"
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
  need gcc

  say "Building tsn from source in ${INSTALL_DIR} ..."
  if [ -d "$INSTALL_DIR/.git" ]; then
    git -C "$INSTALL_DIR" fetch --depth 1 origin main
    git -C "$INSTALL_DIR" reset --hard FETCH_HEAD
  else
    rm -rf "$INSTALL_DIR"
    git clone --depth 1 "https://github.com/${REPO}.git" "$INSTALL_DIR"
  fi

  say "Compiling compiler (cargo build --release) ..."
  (cd "$INSTALL_DIR" && cargo build --release)

  say "Building optional static runtime libraries (icu/ and net/) ..."
  (cd "$INSTALL_DIR/icu" && cargo build --release)
  (cd "$INSTALL_DIR/net" && cargo build --release)

  write_launcher "$INSTALL_DIR/target/release/tsn"
}

main() {
  need curl
  need tar
  target="$(detect_target)"

  if [ "$FROM_SOURCE" -eq 0 ] && try_prebuilt "$target"; then
    say "Installed prebuilt tsn (${target})."
  else
    if [ "$FROM_SOURCE" -eq 0 ]; then
      say "No prebuilt release found for ${target}; falling back to source build."
    fi
    install_from_source
  fi

  say "Installed launcher at ${BIN_DIR}/tsn"
  case ":${PATH:-}:" in
    *":${BIN_DIR}:"*) ;;
    *)
      say "Add ${BIN_DIR} to your PATH:"
      printf '  export PATH="%s:$PATH"\n' "$BIN_DIR"
      ;;
  esac
  say "Verify with: tsn explain --list"
}

main "$@"
