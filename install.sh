#!/bin/sh
set -eu

fail() { printf 'markdwn: %s\n' "$*" >&2; exit 1; }

main() {
    version=0.1.1
    base="https://github.com/raindotdev/markitdown-desktop/releases/download/markdwn-v$version"
    case "$(uname -s)" in
        Linux) platform=linux; extension=tar.gz; hash=sha256sum ;;
        Darwin) platform=macos; extension=zip; hash=shasum ;;
        *) fail 'This installer is for Linux and macOS. See the README for Windows and BSD.' ;;
    esac
    case "$(uname -m)" in
        x86_64) arch=x64 ;;
        aarch64|arm64) arch=arm64 ;;
        *) fail 'Supported architectures: x86-64 and ARM64.' ;;
    esac
    if [ "$platform" = macos ] && [ "$(sysctl -n hw.optional.arm64 2>/dev/null || true)" = 1 ]; then
        arch=arm64
    fi
    [ "$(id -u)" -ne 0 ] || fail 'Run as your desktop user, without sudo.'
    for command in curl "$hash" mktemp; do
        command -v "$command" >/dev/null 2>&1 || fail "Missing command: $command"
    done

    asset="markdwn-$platform-$arch.$extension"
    work=$(mktemp -d)
    trap 'rm -rf -- "$work"' EXIT
    trap 'exit 1' HUP INT TERM
    curl -fsSL --proto '=https' -o "$work/$asset" "$base/$asset"
    curl -fsSL --proto '=https' -o "$work/$asset.sha256" "$base/$asset.sha256"
    read -r expected remainder < "$work/$asset.sha256"
    if [ "$platform" = macos ]; then
        actual=$(shasum -a 256 "$work/$asset")
    else
        actual=$(sha256sum "$work/$asset")
    fi
    [ "$expected" = "${actual%% *}" ] || fail 'Checksum mismatch; nothing installed.'

    if [ "$platform" = macos ]; then
        install_macos
    else
        install_linux
    fi
}

install_macos() {
    ditto -x -k "$work/$asset" "$work/unpacked"
    [ -f "$work/unpacked/markdwn.app/Contents/Info.plist" ] || fail 'Invalid app bundle.'
    mkdir -p "$HOME/Applications"
    app="$HOME/Applications/markdwn.app"
    if [ -e "$app" ] || [ -L "$app" ]; then
        fail "Move the existing $app to Trash and rerun this command."
    fi
    ditto "$work/unpacked/markdwn.app" "$app"
    xattr -w com.apple.quarantine "0081;$(printf '%x' "$(date +%s)");markdwn;" "$app"
    printf 'Installed markdwn %s in %s.\n' "$version" "$app"
}

install_linux() {
    tar -xOzf "$work/$asset" markdwn > "$work/markdwn"
    tar -xOzf "$work/$asset" markdwn.png > "$work/markdwn.png"
    tar -xOzf "$work/$asset" markdwn.desktop > "$work/markdwn.desktop"
    data=${XDG_DATA_HOME:-"$HOME/.local/share"}
    install -Dm755 "$work/markdwn" "$HOME/.local/bin/markdwn"
    install -Dm644 "$work/markdwn.png" "$data/icons/hicolor/512x512/apps/markdwn.png"
    install -Dm644 "$work/markdwn.desktop" "$data/applications/markdwn.desktop"
    printf 'Installed markdwn %s. Open it from your app menu or run %s.\n' "$version" "$HOME/.local/bin/markdwn"
}

main
