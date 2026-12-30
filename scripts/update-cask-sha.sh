#!/usr/bin/env bash
set -euo pipefail

# Updates the version and the sha256 checksums in the Homebrew cask from a GitHub release.
# Usage: ./scripts/update-cask-sha.sh v0.2.0 path/to/homebrew-tap/Casks/open-mdhaus.rb

TAG="${1:-}"
REPO="30Blackbirds/mdhaus"
CASK_FILE="${2:-}"

if [[ -z "$TAG" || -z "$CASK_FILE" ]]; then
  echo "Usage: $0 vX.Y.Z path/to/open-mdhaus.rb" >&2
  exit 1
fi

VERSION="${TAG#v}"

if [[ ! -f "$CASK_FILE" ]]; then
  echo "Missing $CASK_FILE" >&2
  exit 1
fi

fetch_sha() {
  local arch="$1"
  local url="https://github.com/${REPO}/releases/download/${TAG}/open.mdHaus_${VERSION}_${arch}.dmg"
  curl -fsSL "$url" | shasum -a 256 | awk '{print $1}'
}

echo "Fetching aarch64 checksum..."
AARCH64_SHA="$(fetch_sha aarch64)"
echo "Fetching x64 checksum..."
X64_SHA="$(fetch_sha x64)"

perl -i -pe "
  s/version \"[^\"]+\"/version \"${VERSION}\"/;
" "$CASK_FILE"

perl -i -0pe "
  s/on_arm do\\n    sha256 \"[^\"]+\"/on_arm do\\n    sha256 \"${AARCH64_SHA}\"/;
  s/on_intel do\\n    sha256 \"[^\"]+\"/on_intel do\\n    sha256 \"${X64_SHA}\"/;
" "$CASK_FILE"

echo "Updated $CASK_FILE for ${VERSION}"
grep -E 'version|sha256' "$CASK_FILE"
