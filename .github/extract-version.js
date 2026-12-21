// Separate from update-versions.js so tests can import it.

import { execSync } from "node:child_process";

export function versionCompare(a, b) {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < 4; i++) {
    if (pa[i] !== pb[i]) return pa[i] - pb[i];
  }
  return 0;
}

export function tarFlag(path) {
  return path.endsWith(".xz") ? "-xJf" : "-xf";
}

// Chrome/ tokens are UA strings, not the engine version (#33).
// Third component > 1000 filters out IP addresses.
export function pickChromiumVersion(candidates) {
  const versions = candidates
    .split("\n")
    .map((s) => s.trim())
    .filter((s) => /^1\d{2}\.\d+\.\d+\.\d+$/.test(s))
    .filter((s) => parseInt(s.split(".")[2], 10) > 1000);
  if (!versions.length) throw new Error("No Chromium-like versions found");
  return versions.reduce((best, v) => (versionCompare(v, best) > 0 ? v : best));
}

export function extractChromeVersionBroadSearch(dataTarPath, binaryPath) {
  const cmd =
    `tar ${tarFlag(dataTarPath)} "${dataTarPath}" --to-stdout "${binaryPath}" 2>&1` +
    ` | strings` +
    ` | grep -oE '(Chrome/)?\\b1[0-9]{2}\\.[0-9]+\\.[0-9]+\\.[0-9]+\\b'` +
    ` | sort -u`;
  const out = execSync(cmd, { encoding: "utf8", timeout: 60_000 }).trim();
  if (!out) throw new Error("No plausible Chromium version found");
  return pickChromiumVersion(out);
}
