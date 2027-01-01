import assert from "node:assert/strict";
import test from "node:test";
import { desktopOS, processor } from "./platform.mjs";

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
