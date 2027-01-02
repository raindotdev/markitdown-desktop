# <img src="desktop/src/assets/markdwn.svg" width="48" align="middle" alt=""> markdwn

Convert PDFs, Office documents and saved web pages to Markdown on Linux, macOS and Windows. Preview the result, inspect the Markdown source, then copy or save it. The desktop app processes files locally without an account, Python or Office.

[Website](https://markdwn-amber.vercel.app/) · [Download for your system](https://markdwn-amber.vercel.app/#downloads) · [Install](#install-the-native-preview) · [Build from source](#build-from-source) · [Report a bug](https://github.com/raindotdev/markitdown-desktop/issues/new/choose) · [Contribute](CONTRIBUTING.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="website/dark.png">
  <img src="website/light.png" width="960" alt="markdwn on Linux showing an HTML field guide converted to Markdown, with headings, a list and a table">
</picture>

## Install the native preview

Choose **x64** for Intel or AMD, or **ARM64** for Apple Silicon and Windows or Linux on Arm.

| System | x64 | ARM64 |
| --- | --- | --- |
| Linux | [Portable archive][linux-x64] | [Portable archive][linux-arm64] |
| macOS 12+ | [Intel app][mac-x64] | [Apple Silicon app][mac-arm64] |
| Windows | [Setup EXE][win-x64] | [Setup EXE][win-arm64] |

Each package has a `.sha256` file on the [release page](https://github.com/raindotdev/markitdown-desktop/releases/tag/markdwn-v0.1.2). The installers check it before installation. Checksums are not code signatures. The macOS preview is not notarized and the Windows installer is not Authenticode-signed.

### Linux and macOS

```sh
curl -fsSL https://raw.githubusercontent.com/raindotdev/markitdown-desktop/main/install.sh | sh
```

- **Linux:** Run the [installer](install.sh) without `sudo`. Open markdwn from the application menu or run `~/.local/bin/markdwn`. The archive requires X11 or Wayland, glibc 2.35+ and WebKitGTK 4.1 (`webkit2gtk4.1` on Fedora or `libwebkit2gtk-4.1-0` on Ubuntu).
- **macOS:** Open `~/Applications/markdwn.app`. To replace a previous installation, move the old app to Trash first.

### Windows

Run the matching setup EXE above, or use the [PowerShell installer](install.ps1):

```powershell
& {
    $installer = Join-Path $env:TEMP 'markdwn-install.ps1'
    Invoke-WebRequest -UseBasicParsing -ErrorAction Stop -Uri 'https://raw.githubusercontent.com/raindotdev/markitdown-desktop/main/install.ps1' -OutFile $installer
    & $installer
}
```

### BSD (experimental)

There is no published BSD installer. See the [experimental build instructions](CONTRIBUTING.md#bsd-builds) or the [FreeBSD workflow](.github/workflows/markdwn-freebsd.yml).

Looking for the earlier **MarkItDown Desktop** app or its Flatpak? See the [legacy installation guide](docs/legacy-desktop.md).

## Convert a document

1. Drop files onto the window or choose **Open Files…** (`Ctrl+O`).
2. Select a document in the queue. Switch between **Preview** and **Markdown Source**.
3. Choose **Copy Markdown** or **Save As…** (`Ctrl+Shift+S`). Both use the full output, even when the preview is shortened.

Use `Command` instead of `Ctrl` on macOS. Files are processed one at a time, up to **128 MiB per file**. Common formats include PDF, DOCX, PPTX, XLSX, XLS, CSV, HTML, EPUB and Outlook MSG. Scanned pages need OCR first.

For the separate `/mdd` command in Pi, see [Pi integration and privacy](integrations/pi/README.md).

## Build from source

Install Rust, Node.js 24 and [Tauri's platform prerequisites](https://v2.tauri.app/start/prerequisites/). From the repository root:

```sh
cd desktop
npm ci
npm run tauri dev
```

To build and sideload the Android app, see the [Android build instructions](docs/android.md).

The desktop app uses Tauri, React and shadcn/ui. Its light and dark palettes follow the system color preference. The layout takes cues from the [KDE Human Interface Guidelines](https://develop.kde.org/hig/); it does not load the active Plasma theme.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the repository map, tests, packaging and pull request guidelines. The [website](website/README.md) has its own build and deployment instructions.

## License and credits

[MIT](LICENSE) · [Third-party notices](THIRD-PARTY-LICENSES.txt)

markdwn uses [markitdown-core](https://github.com/majiayu000/markitdown-rs) and is inspired by [Microsoft MarkItDown](https://github.com/microsoft/markitdown). It is an independent project, not affiliated with Microsoft, KDE or Fedora.

[linux-x64]: https://github.com/raindotdev/markitdown-desktop/releases/download/markdwn-v0.1.2/markdwn-linux-x64.tar.gz
[linux-arm64]: https://github.com/raindotdev/markitdown-desktop/releases/download/markdwn-v0.1.2/markdwn-linux-arm64.tar.gz
[mac-x64]: https://github.com/raindotdev/markitdown-desktop/releases/download/markdwn-v0.1.2/markdwn-macos-x64.zip
[mac-arm64]: https://github.com/raindotdev/markitdown-desktop/releases/download/markdwn-v0.1.2/markdwn-macos-arm64.zip
[win-x64]: https://github.com/raindotdev/markitdown-desktop/releases/download/markdwn-v0.1.2/markdwn-windows-x64-setup.exe
[win-arm64]: https://github.com/raindotdev/markitdown-desktop/releases/download/markdwn-v0.1.2/markdwn-windows-arm64-setup.exe
