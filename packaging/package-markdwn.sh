#!/bin/sh
set -eu

binary=$1
case "$2" in x64|arm64) arch=$2 ;; *) exit 1 ;; esac
root=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
out=$root/dist/markdwn-release
asset=markdwn-linux-$arch.tar.gz
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
trap 'exit 1' HUP INT TERM

install -m755 "$binary" "$work/markdwn"
install -m644 "$root/desktop/src-tauri/icons/icon.png" "$work/markdwn.png"
install -m644 "$root/packaging/markdwn.desktop" "$work/markdwn.desktop"
cp "$root/LICENSE" "$root/THIRD-PARTY-LICENSES.txt" "$work/"
mkdir -p "$out"
tar -czf "$out/$asset" -C "$work" markdwn markdwn.png markdwn.desktop LICENSE THIRD-PARTY-LICENSES.txt
(cd "$out" && sha256sum "$asset" > "$asset.sha256")
