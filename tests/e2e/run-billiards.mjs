/*
 * Usage: bun tests/e2e/run-billiards.mjs <group> [--base=http://127.0.0.1:3110] [--label=X]
 * Needs the app built against tests/support/fake-realtime-server.mjs, and
 * tests/support/scripted-opponent.mjs running on port 3112.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const GROUPS = {
  desktop: [
    { width: 1366, height: 768, checks: ["mouse", "last-ball", "refresh"] },
    { width: 1366, height: 768, isRotated: true, checks: ["mouse"] },
  ],
  pair: [],
  refresh: [{ width: 1366, height: 768, checks: ["refresh"] }],
  phone: [
    { width: 844, height: 390, checks: ["mouse", "touch"] },
    { width: 390, height: 844, isRotated: true, checks: ["mouse", "touch"] },
  ],
};
const SCRIPTS = { pair: "billiards-two-clients.js" };
const [groupName, ...flags] = process.argv.slice(2);
const option = (name, fallback) =>
  flags.find((flag) => flag.startsWith(`--${name}=`))?.slice(name.length + 3) ??
  fallback;
if (!GROUPS[groupName]) {
  console.error(`Unknown group. Choose one of: ${Object.keys(GROUPS)}`);
  process.exit(2);
}
const check = {
  baseUrl: option("base", "http://127.0.0.1:3110"),
  opponentUrl: "http://127.0.0.1:3112",
  label: option("label", "X"),
  steps: GROUPS[groupName],
};
const directory = mkdtempSync(join(tmpdir(), "ezgame-billiards-"));
const scriptPath = join(directory, "script.js");
writeFileSync(
  scriptPath,
  `const CHECK = ${JSON.stringify(check)};\n${readFileSync(join(import.meta.dir, SCRIPTS[groupName] ?? "billiards-input-check.js"), "utf8")}`,
);
const run = spawnSync(
  "aside",
  [
    "repl",
    "--agent",
    "claude-code",
    "--title",
    `Billiards check ${groupName}`,
    "--file",
    scriptPath,
  ],
  { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
);
rmSync(directory, { recursive: true, force: true });
const line = run.stdout
  ?.split(/\r?\n/)
  .find((text) => text.startsWith("BILLIARDS_RESULT "));
if (!line) {
  console.error(run.error ?? `${run.stdout}\n${run.stderr}`);
  process.exit(1);
}
const results = JSON.parse(line.slice("BILLIARDS_RESULT ".length));
console.log("| Check | Result | Measured |\n|---|---|---|");
for (const { code, result, detail } of results) {
  console.log(`| ${code} | ${result} | ${detail} |`);
}
process.exit(results.every(({ result }) => result === "pass") ? 0 : 1);
