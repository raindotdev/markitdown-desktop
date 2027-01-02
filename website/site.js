import { androidPackage, desktopOS, isAndroid, processor } from "./platform.mjs";

const $ = (selector) => document.querySelector(selector);
const dialog = $("dialog");
function preview(dark) {
  $("figure").classList.toggle("dark", dark);
  $(".shot").src = dark ? "dark.png" : "light.png";
  $("#theme").textContent = dark ? "Light preview" : "Dark preview";
}
preview(matchMedia("(prefers-color-scheme: dark)").matches);
$("#theme").onclick = () => preview(!$("figure").classList.contains("dark"));
$(".window").onclick = () => {
  $("dialog img").src = $(".shot").src;
  dialog.showModal();
};

const repo = "https://github.com/raindotdev/markitdown-desktop";
const formats = {
  linux: [
    [".deb", "Debian package", "Debian, Ubuntu and derivatives"],
    [".rpm", "RPM package", "Fedora and compatible distributions"],
    [".AppImage", "AppImage", "Make executable and run"],
    [".tar.gz", "Portable archive", "Extract and run markdwn"],
  ],
  macos: [
    [".dmg", "Disk image", "Drag markdwn to Applications"],
    [".zip", "Application ZIP", "Unzip to get markdwn.app"],
  ],
  windows: [
    ["-setup.exe", "Windows installer", "Includes the WebView2 installer"],
    ["-portable.exe", "Standalone EXE", "Requires Microsoft Edge WebView2"],
    [".msi", "MSI package", "Windows Installer"],
  ],
  bsd: [],
};
const apk = androidPackage(release.assets);
$('[data-os="android"]').hidden = !apk;
const requirements = {
  linux:
    "Use a graphical session on a 64-bit Linux distribution. The archive needs WebKitGTK 4.1 and glibc 2.35 or newer. Packages are unsigned.",
  macos:
    "Requires macOS 12 or newer. Choose ARM64 for Apple Silicon or x64 for Intel. This preview is not notarized.",
  windows: "Choose x64 for most PCs, or ARM64 for Windows on Arm. These preview builds are not code-signed.",
  bsd: "BSD builds are experimental. There is no supported installer yet.",
  android: "Requires Android 7.0 or newer and a 64-bit ARM or x86 device. Open the APK to install it.",
};
const os = apk && isAndroid(navigator) ? "android" : desktopOS(navigator);
const systems = { linux: "Linux", macos: "macOS", windows: "Windows", android: "Android" };
let manual = false;
const arch = $("#arch");
const version = $("#release");
version.href = `${repo}/releases/tag/markdwn-v${release.version}`;
version.firstChild.textContent = `v${release.version} preview `;

function choose(platform, direct = true) {
  for (const button of document.querySelectorAll("[data-os]")) {
    button.setAttribute("aria-pressed", String(button.dataset.os === platform));
  }
  const android = platform === "android";
  arch.hidden = android || platform === "bsd";
  const list = $("#packages");
  list.replaceChildren();
  const packages = android
    ? [[apk, "Android APK", "ARM64 and x86-64"]]
    : formats[platform].map(([suffix, label, description]) => [`markdwn-${platform}-${arch.value}${suffix}`, label, description]);
  for (const [name, label, description] of packages) {
    if (!release.assets.includes(name)) continue;
    const row = document.createElement("div");
    row.className = "package";
    row.innerHTML = `<a href="${release.base}${name}" download><svg aria-hidden="true"><use href="#download"/></svg>${label}</a><span>${description}</span><a href="${release.base}${name}.sha256" aria-label="SHA-256 for ${label}">SHA-256</a>`;
    list.append(row);
  }
  const button = $(".primary");
  const download =
    direct &&
    (platform === "linux"
      ? (list.querySelector('a[href$=".AppImage"]') ?? list.querySelector('a[href$=".tar.gz"]'))
      : list.querySelector("a[download]"));
  const label =
    systems[platform] && (os || manual) ? `Download for ${systems[platform]}` : "Download markdwn";
  button.href = download ? download.href : "#downloads";
  button.querySelector("span").textContent = download
    ? `${label} · ${android ? "APK" : arch.value === "arm64" ? "ARM64" : "x64"}`
    : label;
  $("#alternatives").hidden = !download;
  $("#requirements").textContent = requirements[platform];
  if (platform === "bsd") {
    const source = document.createElement("a");
    source.href = `${repo}#bsd-experimental`;
    source.textContent = "Build from source";
    $("#requirements").append(" ", source);
  } else if (!list.childElementCount) {
    $("#requirements").textContent = "No package available for this processor in this release.";
  }
  $("#command").hidden = android || !list.childElementCount;
  const windows = platform === "windows";
  $("#command h3").textContent = windows ? "Install from PowerShell" : "Install from a terminal";
  $(".shell code").textContent = windows
    ? String.raw`& { $ErrorActionPreference = 'Stop'; Invoke-WebRequest -UseBasicParsing https://raw.githubusercontent.com/raindotdev/markitdown-desktop/main/install.ps1 -OutFile "$env:TEMP\markdwn-install.ps1"; & "$env:TEMP\markdwn-install.ps1" }`
    : "curl -fsSL https://raw.githubusercontent.com/raindotdev/markitdown-desktop/main/install.sh | sh";
  $("[role=status]").textContent = "";
}
for (const button of document.querySelectorAll("[data-os]")) {
  button.onclick = () => {
    manual = true;
    choose(button.dataset.os);
  };
}
arch.onchange = () => {
  manual = true;
  choose($("[data-os][aria-pressed=true]").dataset.os);
};
$(".shell button").onclick = async () => {
  try {
    await navigator.clipboard.writeText($(".shell code").textContent);
    $("[role=status]").textContent = "Command copied.";
  } catch {
    window.getSelection().selectAllChildren($(".shell code"));
    $("[role=status]").textContent = "Select Copy from your browser menu.";
  }
};
choose(os ?? "linux", os === "android");
$("#chooser").hidden = false;
if (os !== "android" && systems[os]) {
  processor(navigator, os).then((detected) => {
    if (!detected || manual) return;
    arch.value = detected;
    choose(os);
  });
}
