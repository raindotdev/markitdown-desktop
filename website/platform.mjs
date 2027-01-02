export function isAndroid({ userAgent, userAgentData }) {
  return userAgentData?.platform === "Android" || /Android/i.test(userAgent);
}

export function androidPackage(assets) {
  const name = "markdwn-android-universal.apk";
  return assets.includes(name) ? name : null;
}

export function desktopOS({ userAgent, userAgentData, platform, maxTouchPoints }) {
  const system = `${userAgentData?.platform ?? ""} ${platform}`;
  if (isAndroid({ userAgent, userAgentData }) || userAgentData?.mobile || /iPhone|iPad|iPod|CrOS|Windows Phone/i.test(userAgent)) return null;
  if (/Mac/i.test(system) && maxTouchPoints > 1) return null;
  if (/BSD|DragonFly/i.test(system)) return "bsd";
  if (/Windows NT/i.test(userAgent)) return "windows";
  if (/Macintosh/i.test(userAgent)) return "macos";
  if (/Linux/i.test(userAgent)) return "linux";
  if (/Win32|Windows/i.test(system)) return "windows";
  if (/Mac/i.test(system)) return "macos";
  if (/Linux/i.test(system)) return "linux";
  return null;
}

export async function processor({ userAgentData, userAgent, platform }, os) {
  try {
    const hints = await userAgentData?.getHighEntropyValues?.(["architecture", "bitness"]);
    if (hints?.bitness === "32") return null;
    if (hints?.bitness === "64" && hints.architecture) {
      if (hints.architecture === "arm") return "arm64";
      if (hints.architecture === "x86") return "x64";
      return null;
    }
  } catch {
    // Browsers may block high-entropy hints even in a secure context.
  }
  if (/arm64|aarch64/i.test(userAgent)) return "arm64";
  // Safari on Apple Silicon also reports an Intel Mac.
  if (os === "macos") return null;
  if (os === "windows") return /Win64|WOW64|x64/i.test(userAgent) ? "x64" : null;
  if (/aarch64|arm64/i.test(platform)) return "arm64";
  return /x86_64|amd64/i.test(`${userAgent} ${platform}`) ? "x64" : null;
}
