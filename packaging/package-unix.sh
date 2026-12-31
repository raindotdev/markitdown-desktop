#!/usr/bin/env bash
set -euo pipefail

binary=$1
platform=$2
arch=$3
version=$4
name="markitdown-desktop-$platform-$arch"
app_id=io.github.raindotdev.MarkItDownDesktop
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
mkdir -p dist

case "$platform" in
  linux)
    install -Dm755 "$binary" "$stage/$name/markitdown-desktop"
    cp README.md LICENSE THIRD-PARTY-LICENSES.txt "$stage/$name/"
    tar -czf "dist/$name.tar.gz" -C "$stage" "$name"

    case "$arch" in
      x64) FLATPAK_ARCH=x86_64 ;;
      arm64) FLATPAK_ARCH=aarch64 ;;
      *) exit 2 ;;
    esac
    build="$stage/flatpak"
    install -Dm755 "$binary" "$build/files/bin/markitdown-desktop"
    install -Dm644 "packaging/$app_id.desktop" "$build/files/share/applications/$app_id.desktop"
    install -Dm644 "packaging/$app_id.svg" "$build/files/share/icons/hicolor/scalable/apps/$app_id.svg"
    install -Dm644 "packaging/$app_id.metainfo.xml" "$build/files/share/metainfo/$app_id.metainfo.xml"
    install -Dm644 LICENSE "$build/files/share/licenses/markitdown-desktop/LICENSE"
    install -Dm644 THIRD-PARTY-LICENSES.txt "$build/files/share/licenses/markitdown-desktop/THIRD-PARTY-LICENSES.txt"
    sed "s/\${FLATPAK_ARCH}/$FLATPAK_ARCH/g" packaging/flatpak.metadata > "$build/metadata"
    flatpak build-finish "$build"
    flatpak build-export "$stage/repo" "$build" stable
    flatpak build-bundle --arch="$FLATPAK_ARCH" \
      --runtime-repo=https://dl.flathub.org/repo/flathub.flatpakrepo \
      "$stage/repo" "dist/$name.flatpak" "$app_id" stable
    ;;
  macos)
    app="$stage/MarkItDown Desktop.app"
    mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
    install -m755 "$binary" "$app/Contents/MacOS/markitdown-desktop"
    cp LICENSE THIRD-PARTY-LICENSES.txt "$app/Contents/Resources/"
    sed "s/APP_VERSION/$version/g" packaging/Info.plist > "$app/Contents/Info.plist"
    plutil -lint "$app/Contents/Info.plist"
    codesign --sign - "$app"
    codesign --verify --strict "$app"
    ditto -c -k --keepParent "$app" "dist/$name.zip"
    ;;
  *) exit 2 ;;
esac
