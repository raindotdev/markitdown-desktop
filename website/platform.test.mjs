import assert from "node:assert/strict";
import test from "node:test";
import { androidPackage, desktopOS, isAndroid, processor } from "./platform.mjs";

test("Android gets an APK only when the release lists the exact package", () => {
  const device = { platform: "Linux armv8l", userAgent: "Linux; Android 14" };
  assert.equal(isAndroid(device), true);
  assert.equal(isAndroid({ userAgent: "", userAgentData: { platform: "Android" } }), true);
  assert.equal(isAndroid({ userAgent: "X11; Linux x86_64" }), false);
  assert.equal(androidPackage(["markdwn-linux-x64.AppImage"]), null);
  assert.equal(androidPackage(["markdwn-android-universal.apk.sha256"]), null);
  assert.equal(androidPackage(["markdwn-android-universal.apk"]), "markdwn-android-universal.apk");
});

for (const [platform, userAgent, os, arch] of [
  ["Win32", "Windows NT 10.0; Win64; x64", "windows", "x64"],
  ["Win32", "Windows NT 10.0; ARM64", "windows", "arm64"],
  ["Win32", "Windows NT 10.0", "windows", null],
  ["MacIntel", "Macintosh; Intel Mac OS X", "macos", null],
  ["Linux x86_64", "X11; Linux x86_64", "linux", "x64"],
  ["Linux aarch64", "X11; Linux aarch64", "linux", "arm64"],
  ["FreeBSD amd64", "X11; FreeBSD amd64", "bsd"],
  ["Linux armv8l", "Linux; Android 14", null],
  ["Linux x86_64", "X11; CrOS x86_64", null],
  ["iPhone", "iPhone; CPU iPhone OS", null],
  ["", "Unknown", null],
]) {
  test(userAgent, async () => {
    const device = { platform, userAgent };
    assert.equal(desktopOS(device), os);
    if (arch !== undefined) assert.equal(await processor(device, os), arch);
  });
}

test("iPad in desktop mode is not a Mac", () => {
  assert.equal(desktopOS({ platform: "MacIntel", userAgent: "Macintosh", maxTouchPoints: 5 }), null);
});

test("client hints take precedence over compatibility strings", async () => {
  const device = {
    userAgent: "Windows NT 10.0; Win64; x64",
    userAgentData: { getHighEntropyValues: async () => ({ architecture: "arm", bitness: "64" }) },
  };
  assert.equal(await processor(device, "windows"), "arm64");
  device.userAgentData.getHighEntropyValues = async () => ({ architecture: "x86", bitness: "32" });
  assert.equal(await processor(device, "windows"), null);
  device.userAgentData.getHighEntropyValues = async () => {
    throw new Error("Denied");
  };
  assert.equal(await processor(device, "windows"), "x64");
});
