# Earlier MarkItDown Desktop app

These instructions apply to the [egui release v0.1.1](https://github.com/raindotdev/markitdown-desktop/releases/tag/v0.1.1), not the [markdwn Tauri preview](../README.md#install-the-native-preview). The two apps share the Rust conversion library but use different installers and shortcuts.

| System | Download and run |
| --- | --- |
| Windows x64 | Extract `markitdown-desktop-windows-x64.zip` and run `markitdown-desktop.exe`. The executable is not Authenticode-signed. |
| macOS 12+ | Extract the `macos-arm64.zip` build for Apple Silicon or `macos-x64.zip` for Intel. Open **MarkItDown Desktop.app**. The app is ad hoc signed, not notarized. |
| Linux x64 or ARM64 | Install the matching `.flatpak` or extract the `.tar.gz` and run `./markitdown-desktop`. |

The Linux archive requires glibc 2.35+, X11 or Wayland, OpenGL drivers, libxkbcommon (including libxkbcommon-x11 on X11), and an XDG desktop portal with a file chooser backend or `zenity`. On musl or an older glibc, use Flatpak if available.

## Flatpak

Download the bundle from the release page and run the following commands in the download directory. Substitute `arm64` for `x64` on ARM64.

```sh
flatpak remote-add --user --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
flatpak install --user ./markitdown-desktop-linux-x64.flatpak
flatpak run io.github.raindotdev.MarkItDownDesktop
```

## Convert a file

Choose **Open File…** or drop a file onto the window. Review the preview and choose **Copy** or **Save As…**. Both use the full output. The shortcuts are `Ctrl+O` and `Ctrl+S` (`Command` on macOS). Portable builds also accept a local path as their first argument.

Run `cargo run --locked` from the repository root to start the egui app from source. See the [original packaging workflow](../.github/workflows/build.yml) for its build targets.
