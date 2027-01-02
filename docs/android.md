# Build markdwn for Android

The Android app uses the same offline Rust converter, Preview and Markdown Source tabs as the desktop app. Android's system picker grants access to each selected document and save destination. markdwn does not need broad storage access. It reads documents one at a time, with the same 128 MiB input limit as desktop.

## Prerequisites

Use Android Studio's bundled JDK (verified with JDK 25) or point `JAVA_HOME` at a compatible JDK. Install Node.js and npm, Rust with `rustup`, and the Android SDK command-line tools. On Linux, with the SDK at `~/Android/Sdk`:

```sh
export ANDROID_HOME="$HOME/Android/Sdk"
export NDK_HOME="$ANDROID_HOME/ndk/28.2.13676358"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"

# If your command-line tools are installed under a versioned folder, use that folder instead of latest.
sdkmanager --licenses
sdkmanager 'platform-tools' 'platforms;android-36' 'platforms;android-37.0' \
  'build-tools;37.0.0' 'ndk;28.2.13676358'
rustup target add aarch64-linux-android x86_64-linux-android
```

The minimum OS is Android 7.0 (API 24) on 64-bit ARM or x86, with an up-to-date Android System WebView. The newer SDK platforms above are build dependencies, not minimum device versions.

## Build and install

From the repository root:

```sh
cd desktop
npm ci
npm run tauri -- android build --apk --debug --target aarch64 x86_64 --ci
```

The Android Gradle project is tracked in `desktop/src-tauri/gen/android/`; do not run `tauri android init` over it. The debug build embeds the frontend and Gradle signs it with a local debug key. The Tauri CLI prints the APK path (normally `src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk` from `desktop/`). Use `--target x86_64` if you only need an x86-64 emulator build.

```sh
adb devices -l
adb -s SERIAL install -r src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk
```

Always replace `SERIAL` with the intended emulator or device. For a clean emulator test, create a fresh AVD in Android Studio or use `avdmanager` with an isolated `ANDROID_AVD_HOME`, then boot with `-no-snapshot`. Do not wipe a personal AVD. The APK does not need a development server.

## Verify on Android

1. Push `tests/fixtures/sample.html` to `/sdcard/Download/` on the test device. Disable the emulator's network to check offline behavior.
2. Launch markdwn and select the HTML file in the system picker. Check the provider's filename and the rendered `Café` heading, then switch to **Markdown Source** and check `# Café`.
3. Tap **Copy**, then paste into another app to check the system clipboard. Tap **Save As…**, save to Downloads, pull the `.md` file and compare it with `cargo run --locked --bin mdd -- tests/fixtures/sample.html` from the repository root.
4. Cancel both pickers and confirm you can open them again without losing the current document. Check the launcher icon and rotate the emulator to check that the app stays inside the system bars.

A browser preview exercises only the frontend. An emulator tests Android's WebView, picker, file access and clipboard on its own ABI. It does not substitute for testing an ARM64 phone and its document providers.

## Prepare a distributable APK

Omit `--debug` in the build command to produce an unsigned release APK. From `desktop/`, align it, then sign it with a distribution keystore kept outside the repository. `apksigner` prompts for the keystore password.

```sh
BT="$ANDROID_HOME/build-tools/37.0.0"
APK_DIR=src-tauri/gen/android/app/build/outputs/apk/universal/release
"$BT/zipalign" -f -P 16 4 "$APK_DIR/app-universal-release-unsigned.apk" "$APK_DIR/aligned.apk"
"$BT/apksigner" sign --ks /path/to/distribution.keystore --v4-signing-enabled false \
  --out markdwn-android-universal.apk "$APK_DIR/aligned.apk"
"$BT/apksigner" verify --print-certs markdwn-android-universal.apk
sha256sum markdwn-android-universal.apk > markdwn-android-universal.apk.sha256
```

Install and test that exact signed APK before publishing. Do not publish debug APKs, APKs signed with a test key, or keystores. The website only offers Android when the release lists both the dual-ABI APK and its `.sha256` sidecar.
