# markdwn website

The static site uses screenshots from the native Linux app, the desktop SVG icons and an original mountain illustration. It serves [Open Sans Medium](opensans-license.txt) and [Montserrat SemiBold](montserrat-license.txt) locally, following [Fedora's typography guidance](https://docs.fedoraproject.org/en-US/project/brand/).

## Preview published downloads

Run these commands from the repository root with Node.js 24 or newer and Python 3:

```sh
node website/build.mjs --check
python3 -m http.server 4295 --bind 127.0.0.1 --directory dist/site
```

Open <http://127.0.0.1:4295>. The build reads the version from [Tauri's configuration](../desktop/src-tauri/tauri.conf.json) and requests the corresponding public `markdwn-v<version>` tag from GitHub. It only lists uploaded packages with a matching `.sha256` asset. A missing, draft or empty release stops the build. `--check` also checks the root README's download URLs against that list. No GitHub CLI, credentials or browser-side API calls are required.

## Check platform selection

Run `node --test website/platform.test.mjs`. The main button uses browser platform and architecture hints to select a published download. If the browser hides the processor, the button opens the picker. A manual selection takes precedence over late browser hints. The Android option appears only when the manifest has `markdwn-android-universal.apk` with a SHA-256 sidecar. It does not depend on desktop architecture hints. No device information is sent to a detection service.

## Test local packages

Place packages and their SHA-256 files under `dist/markdwn-<version>/`. Run `node website/build.mjs --local` and serve `dist/site-local` instead. This checks the package hashes and copies the binaries there. Never deploy this directory. See [native packaging](../CONTRIBUTING.md#native-packages) for build commands.

## Vercel

Use the **repository root** as the project root. [vercel.json](../vercel.json) runs the dependency-free build and publishes only `dist/site`. The CLI upload list is in [.vercelignore](../.vercelignore).

```sh
vercel deploy --environment preview
```

Check the deployment status with `vercel inspect <deployment-url>`. Review the preview before merging: the connected project's production branch is `main`. Rebuild after adding release assets. Desktop release publication and website deployment are separate operations.
