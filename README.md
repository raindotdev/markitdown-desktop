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

## Agent intake for Pi

Build the headless converter (no desktop dependencies), then start Pi with the extension:

```sh
cargo build --release --locked --no-default-features --bin mdd
MDD_BIN="$PWD/target/release/mdd" pi -e "$PWD/integrations/pi/mdd.ts"
```

On Windows, point `MDD_BIN` to `target/release/mdd.exe`, or put `mdd` on `PATH`. Inside Pi, type the path as-is, including spaces:

```text
/mdd reports/Q3 results.pdf -- What decisions does this report recommend?
```

The command accepts PDF, DOCX, PPTX, EPUB, HTML, Markdown, and TXT. It leaves normal prompts and attachments alone; images, Excel, and CSV are not converted for agent intake. Scanned PDFs may need OCR first. A successful conversion stores a temporary `.md` file in an `mdd-*` folder under the system temp directory and sends Pi a reference, not the full document. Delete the folder when it is no longer needed. Pi can send any excerpts it reads to your configured model provider. This avoids upfront PDF parsing in the agent, but token savings depend on how much the agent reads.

Run `python3 integrations/pi/smoke.py` after building `mdd` to verify the handoff with a local model stub instead of a paid provider.

## markdwn (Tauri preview)

[markdwn](desktop/) uses React and shadcn/ui with a Breeze-inspired layout based on the [KDE Human Interface Guidelines](https://develop.kde.org/hig/). Its light and dark palettes follow the webview's system color preference; it does not load the active Plasma theme. It has a conversion queue, rendered and raw Markdown previews, clipboard, and file export. It uses the same Rust converter as the released desktop app and the Pi extension. Use **Ctrl+O** to open files and **Ctrl+Shift+S** to save Markdown (use Command instead of Ctrl on macOS). markdwn does not yet send documents directly to Pi.

### Install the native preview

The commands below install the [markdwn preview](https://github.com/raindotdev/markitdown-desktop/releases/tag/markdwn-v0.1.2) once its release is published. The existing MarkItDown Desktop downloads above are separate.

**Linux and macOS** (Intel/AMD or ARM64):

```sh
curl -fsSL https://raw.githubusercontent.com/raindotdev/markitdown-desktop/main/install.sh | sh
```

On Linux, use an X11 or Wayland session, glibc 2.35 or later, and WebKitGTK 4.1 (for example, `libwebkit2gtk-4.1-0` on Ubuntu or `webkit2gtk4.1` on Fedora). Find markdwn in your app menu or run `~/.local/bin/markdwn`. On macOS 12 or later, the installer puts `markdwn.app` in `~/Applications`. To replace an existing copy on macOS, move it to Trash first.

**Windows** (x64 or ARM64), in PowerShell:

```powershell
& { $ErrorActionPreference = 'Stop'; Invoke-WebRequest -UseBasicParsing https://raw.githubusercontent.com/raindotdev/markitdown-desktop/main/install.ps1 -OutFile "$env:TEMP\markdwn-install.ps1"; & "$env:TEMP\markdwn-install.ps1" }
```

Both scripts check the downloaded package's SHA-256 hash. You can inspect the [shell script](install.sh) or [PowerShell script](install.ps1) before running it, or download your package directly from [GitHub Releases](https://github.com/raindotdev/markitdown-desktop/releases). Checksums are not code signatures. The macOS preview isn't notarized, and the Windows installer isn't Authenticode-signed; system policy may block them.

### Build from source

Install [Tauri's platform prerequisites](https://v2.tauri.app/start/prerequisites/), then run:

```sh
cd desktop
npm ci
npm run tauri dev
```

### BSD (experimental)

There is no public BSD installer. The [manual FreeBSD CI workflow](.github/workflows/markdwn-freebsd.yml) attempts a native amd64 build and an X11 window check before uploading a CI artifact. FreeBSD support is unverified until that workflow passes. OpenBSD, NetBSD, and DragonFly BSD do not have CI builds yet.

To try a native BSD build, run `npm ci && npm run build` under `desktop/` on a supported frontend build host, then copy `desktop/dist/` into the same checkout on BSD. With GTK 3, WebKitGTK 4.1 (version 2.40 or later), `pkgconf`, and a recent Rust toolchain installed on BSD, try:

```sh
cargo build --manifest-path desktop/src-tauri/Cargo.toml --release --locked --features tauri/custom-protocol
desktop/src-tauri/target/release/markitdown-studio
```

## Build and test

Install [Rust](https://rustup.rs/), then run:

```sh
cargo run --locked
cargo test --locked
```

CI uses Rust 1.101.0 and runs the conversion tests on each release platform. The Linux jobs also start the GUI in a virtual X11 session. For packaging, see [the build workflow](.github/workflows/build.yml).

## Credits

This independent app is inspired by [Microsoft MarkItDown](https://github.com/microsoft/markitdown) and uses the community [markitdown-core](https://github.com/majiayu000/markitdown-rs) Rust conversion library. It is not affiliated with Microsoft. The desktop app is MIT-licensed.
