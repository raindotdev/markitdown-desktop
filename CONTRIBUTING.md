# Contributing to markdwn

[Report a bug](https://github.com/raindotdev/markitdown-desktop/issues/new/choose) with the app version, operating system, processor, steps to reproduce and expected result. For conversion errors, share a small synthetic file rather than a private document.

## Repository map

| Area | Start here |
| --- | --- |
| Shared app interface | [React and shadcn/ui](desktop/src/main.tsx), [theme](desktop/src/index.css), [icons](desktop/src/assets/) |
| Native commands and permissions | [Tauri backend](desktop/src-tauri/src/lib.rs), [capabilities](desktop/src-tauri/capabilities/) |
| Android document picker and packaging | [Android project](desktop/src-tauri/gen/android/), [build and smoke test](docs/android.md) |
| Shared conversion and file limits | [Rust library](src/lib.rs), [fixtures and tests](tests/) |
| Pi integration | [Headless binary](src/bin/mdd.rs), [extension and smoke test](integrations/pi/README.md) |
| Website | [Build, preview and deploy](website/README.md) |
| Desktop distribution | [Packaging](packaging/), [installer workflow](.github/workflows/markdwn.yml) |
| Older egui application | [Entry point](src/main.rs), [legacy guide](docs/legacy-desktop.md) |

## Before opening a pull request

Run the checks for the component you changed. Describe the user-visible change, commands you ran and any platform you could not test. Include light and dark screenshots for visual changes. Keep generated packages, build directories and private documents out of Git.

**Converter:** Run `cargo test --locked` from the root. Add a small fixture and a test for each new format or regression. Test both successful output and rejection of unsupported inputs.

**Desktop:** Follow the [build instructions](README.md#build-from-source), then run `npm run build` in `desktop/` to type-check and bundle the frontend. For native changes, launch `npm run tauri dev`, open `tests/fixtures/sample.pdf`, switch between Preview and Markdown Source, and compare the clipboard and saved `.md` output. A browser-only test cannot verify the native dialogs.

**Android:** Install an APK and run the [Android smoke test](docs/android.md#verify-on-android). Record the Android version, ABI, and whether the run was on an emulator or physical device.

**Website:** Follow the [website guide](website/README.md). Check the download links for both processor types and verify the layout in a narrow window.

## Native packages

Install [Tauri's prerequisites](https://v2.tauri.app/start/prerequisites/) and run `npm ci` in `desktop/`. Run the command for your host from the same directory:

| Host | Command |
| --- | --- |
| Linux | `npm run tauri -- build --bundles deb,rpm,appimage -- --locked` |
| macOS | `npm run tauri -- build --bundles app,dmg -- --locked` |
| Windows | `npm run tauri -- build --bundles nsis,msi -- --locked` |

Find bundles in `desktop/src-tauri/target/release/bundle/`. The [installer workflow](.github/workflows/markdwn.yml) also prepares the Linux archive, macOS ZIP and portable Windows EXE. Run it manually for test builds. Pushing a `markdwn-v*` tag triggers publication; `v*` tags belong to the earlier egui app.

## BSD builds

The [manual FreeBSD workflow](.github/workflows/markdwn-freebsd.yml) attempts a native amd64 build and checks for an X11 window. OpenBSD, NetBSD and DragonFly BSD do not have CI coverage.

To try an experimental build, run `npm ci && npm run build` in `desktop/` on a supported frontend host. Copy `desktop/dist/` into the same revision on BSD. Install GTK 3, WebKitGTK 4.1 (2.40+), `pkgconf` and a recent Rust toolchain. From the root, run:

```sh
cargo build --manifest-path desktop/src-tauri/Cargo.toml --release --locked --features tauri/custom-protocol
desktop/src-tauri/target/release/markitdown-studio
```
