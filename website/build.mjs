import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { basename } from "node:path";

process.chdir(import.meta.dirname);
const local = process.argv.includes("--local");
const { version } = JSON.parse(readFileSync("../desktop/src-tauri/tauri.conf.json"));
const tag = `markdwn-v${version}`;
const repo = "raindotdev/markitdown-desktop";
const out = local ? "../dist/site-local" : "../dist/site";
const packages = `../dist/markdwn-${version}`;
async function publishedFiles() {
  const response = await fetch(`https://api.github.com/repos/${repo}/releases/tags/${tag}`, {
    headers: { Accept: "application/vnd.github+json" },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw Error(`GitHub release ${tag}: HTTP ${response.status}`);
  const release = await response.json();
  if (release.draft || release.tag_name !== tag) throw Error(`Expected public release ${tag}`);
  return release.assets.filter((file) => file.state === "uploaded" && file.size > 0).map((file) => file.name);
}

const files = local ? readdirSync(packages) : await publishedFiles();
const assets = files.filter((name) => /^markdwn-[\w.-]+$/.test(name) && files.includes(`${name}.sha256`));
if (!assets.length) throw Error(`No checksummed downloads found for ${tag}`);
mkdirSync(out, { recursive: true });
for (const path of [
  "index.html",
  "site.css",
  "opensans-500.woff2",
  "opensans-license.txt",
  "montserrat-600.woff2",
  "montserrat-license.txt",
  "site.js",
  "platform.mjs",
  "peaks.svg",
  "light.png",
  "dark.png",
  "../desktop/src/assets/markdwn.svg",
  "../desktop/src/assets/markdwn-symbolic.svg",
]) {
  copyFileSync(path, `${out}/${basename(path)}`);
}
if (local) {
  mkdirSync(`${out}/downloads`, { recursive: true });
  for (const asset of assets) {
    const digest = createHash("sha256")
      .update(readFileSync(`${packages}/${asset}`))
      .digest("hex");
    const expected = readFileSync(`${packages}/${asset}.sha256`, "utf8").split(/\s+/)[0];
    if (digest !== expected) throw Error(`Checksum mismatch: ${asset}`);
    for (const name of [asset, `${asset}.sha256`])
      copyFileSync(`${packages}/${name}`, `${out}/downloads/${name}`);
  }
}
const base = local ? "./downloads/" : `https://github.com/${repo}/releases/download/${tag}/`;
if (process.argv.includes("--check")) {
  const readme = readFileSync("../README.md", "utf8");
  for (const [, url] of readme.matchAll(
    /^\[[^\]]+\]: (https:\/\/github\.com\/\S+\/releases\/download\/\S+)$/gm,
  )) {
    if (!assets.some((name) => url === base + name)) throw Error(`Unpublished README download: ${url}`);
  }
}
writeFileSync(`${out}/downloads.js`, `const release = ${JSON.stringify({ version, base, assets })};\n`);
console.log(`${out}: ${assets.length} packages for ${tag}`);
