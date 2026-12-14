#!/bin/sh
# Rebuild the Latin woff2 files from the google/fonts sources.
# Usage: tools/subset-fonts.sh [dir-with-the-three-ttf-files]
set -eu
ROOT=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
SRC=${1:-/tmp/fonts-src}
UNICODES="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
if [ ! -f "$SRC/RussoOne-Regular.ttf" ]; then
  mkdir -p "$SRC"
  curl -fsSL -o "$SRC/RussoOne-Regular.ttf" "https://raw.githubusercontent.com/google/fonts/main/ofl/russoone/RussoOne-Regular.ttf"
  curl -fsSL -o "$SRC/OFL-russoone.txt" "https://raw.githubusercontent.com/google/fonts/main/ofl/russoone/OFL.txt"
  curl -fsSL -o "$SRC/SpaceGrotesk-wght.ttf" "https://raw.githubusercontent.com/google/fonts/main/ofl/spacegrotesk/SpaceGrotesk%5Bwght%5D.ttf"
  curl -fsSL -o "$SRC/OFL-spacegrotesk.txt" "https://raw.githubusercontent.com/google/fonts/main/ofl/spacegrotesk/OFL.txt"
  curl -fsSL -o "$SRC/PublicSans-wght.ttf" "https://raw.githubusercontent.com/google/fonts/main/ofl/publicsans/PublicSans%5Bwght%5D.ttf"
  curl -fsSL -o "$SRC/OFL-publicsans.txt" "https://raw.githubusercontent.com/google/fonts/main/ofl/publicsans/OFL.txt"
fi
pyftsubset "$SRC/RussoOne-Regular.ttf" --unicodes="$UNICODES" --layout-features="kern,liga" --flavor=woff2 --desubroutinize --output-file="$ROOT/assets/fonts/russo-one-latin.woff2"
pyftsubset "$SRC/SpaceGrotesk-wght.ttf" --unicodes="$UNICODES" --layout-features="kern,liga,calt" --flavor=woff2 --desubroutinize --output-file="$ROOT/assets/fonts/space-grotesk-latin.woff2"
pyftsubset "$SRC/PublicSans-wght.ttf" --unicodes="$UNICODES" --layout-features="kern,liga,calt" --flavor=woff2 --desubroutinize --output-file="$ROOT/assets/fonts/public-sans-latin.woff2"
cp "$SRC/OFL-russoone.txt" "$ROOT/assets/fonts/licenses/russo-one-latin.txt"
cp "$SRC/OFL-spacegrotesk.txt" "$ROOT/assets/fonts/licenses/space-grotesk-latin.txt"
cp "$SRC/OFL-publicsans.txt" "$ROOT/assets/fonts/licenses/public-sans-latin.txt"
