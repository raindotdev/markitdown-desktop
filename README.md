# MarkItDown Desktop

Convert a local document to Markdown on Windows, macOS, or Linux. Open a file, preview the extracted Markdown, and copy it or save a `.md` file. Conversion runs offline with no Python, Office, or cloud account required.

## Download

Get the archive for your system from [GitHub Releases](https://github.com/raindotdev/markitdown-desktop/releases). Every release includes SHA-256 checksums.

| System | Download and run |
| --- | --- |
| Windows x64 | Extract `markitdown-desktop-windows-x64.zip` and run `markitdown-desktop.exe`. The executable is not Authenticode-signed. |
| macOS 12+ | Extract the `macos-arm64.zip` build for Apple Silicon or `macos-x64.zip` for Intel, then open **MarkItDown Desktop.app**. The app is ad hoc signed, not notarized. macOS may require approval under **System Settings → Privacy & Security**. |
| Linux x64 or ARM64 | Use the matching `.flatpak` for broad distro compatibility, or extract the matching `.tar.gz` and run `./markitdown-desktop`. |

The Linux archive targets glibc 2.35 or later and needs a graphical X11 or Wayland session, OpenGL drivers, libxkbcommon (including libxkbcommon-x11 for X11), and an XDG desktop portal with a file chooser backend (or `zenity`) for the native file dialogs. For a musl distro or an older glibc, use Flatpak if the distro supports it. A headless Linux installation cannot run the GUI.

To install the x64 Flatpak, download it first and run (substitute `arm64` on ARM64):

```sh
flatpak remote-add --user --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
flatpak install --user ./markitdown-desktop-linux-x64.flatpak
flatpak run io.github.raindotdev.MarkItDownDesktop
```

## Convert a file

1. Click **Open File…**, or drop a file onto the window if your desktop supports file drops.
2. Read the Markdown preview.
3. Click **Copy** or **Save As…**. Both use the full output, even when a long preview is shortened.

Use **Ctrl+O** and **Ctrl+S** on Windows and Linux, or **⌘O** and **⌘S** on macOS. Portable builds also accept a local file path as their first argument.

Common formats include PDF, DOCX, PPTX, XLSX, XLS, HTML, CSV, EPUB, and Outlook MSG. The app converts one file at a time and accepts inputs up to 128 MiB. It does not do OCR, audio transcription, cloud extraction, or Python plugins. Formatting can differ from the original document and from Microsoft's Python converter.

## Build and test

Install [Rust](https://rustup.rs/), then run:

```sh
cargo run --locked
cargo test --locked
```

CI uses Rust 1.101.0 and runs the conversion tests on each release platform. The Linux jobs also start the GUI in a virtual X11 session. For packaging, see [the build workflow](.github/workflows/build.yml).

## Credits

This independent app is inspired by [Microsoft MarkItDown](https://github.com/microsoft/markitdown) and uses the community [markitdown-core](https://github.com/majiayu000/markitdown-rs) Rust conversion library. It is not affiliated with Microsoft. The desktop app is MIT-licensed.
