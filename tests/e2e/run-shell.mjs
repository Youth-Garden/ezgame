/*
 * Usage: bun tests/e2e/run-shell.mjs <group> [--base=http://127.0.0.1:3110] [--raw=file.json]
 * Needs the app built against tests/support/fake-realtime-server.mjs, and
 * tests/support/scripted-opponent.mjs running on port 3112.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SIZES = [
  [360, 640],
  [390, 844],
  [640, 360],
  [844, 390],
  [768, 1024],
  [1366, 768],
  [1920, 1080],
];
/** foundation/spec.md, table 3.3, in the order of SIZES. */
const byTable = (...boards) =>
  Object.fromEntries(
    SIZES.map(([width, height], index) => [
      `${width}x${height}`,
      boards[index],
    ]),
  );
const square = (...sides) => byTable(...sides.map((side) => [side, side]));
const CARO = square(344, 374, 344, 374, 540, 540, 540);
const PAGES = {
  caro: { game: "caro", minimumCell: 21, limits: CARO },
  chess: { game: "chess", minimumCell: 32, limits: CARO },
  xiangqi: {
    game: "xiangqi",
    minimumCell: 32,
    limits: byTable(
      [344, 380],
      [374, 413],
      [311, 344],
      [338, 374],
      [540, 597],
      [495, 548],
      [540, 597],
    ),
  },
  "animal-chess": {
    game: "animal-chess",
    minimumCell: 32,
    limits: byTable(
      [344, 432],
      [374, 470],
      [275, 344],
      [298, 374],
      [560, 706],
      [436, 548],
      [560, 706],
    ),
  },
  "word-grid": {
    game: "word-grid",
    minimumCell: 32,
    limits: square(344, 374, 344, 374, 540, 488, 540),
  },
  "word-duel": { game: "word-duel" },
  "vocab-blitz": { game: "vocab-blitz" },
};
const GROUPS = {
  one: ["caro", "chess"],
  two: ["xiangqi", "animal-chess"],
  three: ["word-grid", "word-duel"],
  four: ["vocab-blitz"],
};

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
  sizes: SIZES,
  pages: GROUPS[groupName].map((name) => PAGES[name]),
};
const directory = mkdtempSync(join(tmpdir(), "ezgame-shell-"));
const scriptPath = join(directory, "script.js");
writeFileSync(
  scriptPath,
  `const CHECK = ${JSON.stringify(check)};\n${readFileSync(join(import.meta.dir, "shell-check.js"), "utf8")}`,
);
const run = spawnSync(
  "aside",
  [
    "repl",
    "--agent",
    "claude-code",
    "--title",
    `Shell check ${groupName}`,
    "--json",
    "--file",
    scriptPath,
  ],
  { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 },
);
rmSync(directory, { recursive: true, force: true });
const rawPath = option("raw");
if (rawPath) writeFileSync(rawPath, run.stdout ?? "");

function findLine(value) {
  if (typeof value === "string") {
    return value
      .split(/\r?\n/)
      .find((text) => text.startsWith("SHELL_RESULT "));
  }
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) {
      const line = findLine(child);
      if (line) return line;
    }
  }
  return undefined;
}
let line;
try {
  line = findLine(JSON.parse(run.stdout));
} catch {
  line = undefined;
}
if (!line) {
  console.error(run.error ?? `${run.stdout?.slice(-3000)}\n${run.stderr}`);
  process.exit(1);
}
const results = JSON.parse(line.slice("SHELL_RESULT ".length));
console.log("| Page | Check | Result | Measured |\n|---|---|---|---|");
for (const { page, code, result, detail } of results) {
  console.log(`| ${page} | ${code} | ${result} | ${detail} |`);
}
process.exit(results.every(({ result }) => result === "pass") ? 0 : 1);
