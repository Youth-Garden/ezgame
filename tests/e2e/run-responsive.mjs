/*
 * Usage: bun tests/e2e/run-responsive.mjs <group> [--base=http://localhost:3110] [--out=<file.json>]
 * Needs a running app and Aside. Run one group at a time: Aside stops a script
 * after 120 seconds, and parallel tabs in its browser slow each other down.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/* Phone sizes come in portrait and landscape: the page is resized, not reloaded. */
const SIZES = [
  [360, 640],
  [390, 844],
  [768, 1024],
  [1366, 768],
  [1920, 1080],
  [640, 360],
  [844, 390],
];
const ROOM_CODE = "QATEST";
const play = (game) => ({
  name: game,
  path: `/play/${game}/${ROOM_CODE}?role=HOST`,
});

const GROUPS = {
  site: [
    { name: "lobby", path: "/" },
    { name: "about", path: "/about" },
    { name: "not-found", path: "/qa-missing-page" },
  ],
  dialogs: [
    {
      name: "room-create",
      path: "/?dialog=room&game=bida&tab=create",
      isDialog: true,
    },
    {
      name: "room-join",
      path: "/?dialog=room&game=bida&tab=join",
      isDialog: true,
    },
    { name: "search", path: "/?dialog=search", isDialog: true },
  ],
  board: [play("caro"), play("chess"), play("xiangqi")],
  board2: [play("animal-chess"), play("bida"), play("werewolf")],
  words: [play("word-duel"), play("word-grid"), play("vocab-blitz")],
};

const [groupName, ...flags] = process.argv.slice(2);
const option = (name, fallback) =>
  flags.find((flag) => flag.startsWith(`--${name}=`))?.slice(name.length + 3) ??
  fallback;

if (!GROUPS[groupName]) {
  console.error(
    `Unknown group. Choose one of: ${Object.keys(GROUPS).join(", ")}`,
  );
  process.exit(2);
}

const check = {
  baseUrl: option("base", "http://localhost:3110"),
  pages: GROUPS[groupName],
  sizes: SIZES,
  isTouch: flags.includes("--touch"),
  settleMs: Number(option("settle", "1500")),
};

const body = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "responsive-check.js"),
  "utf8",
);
const workDirectory = mkdtempSync(join(tmpdir(), "ezgame-responsive-"));
const scriptPath = join(workDirectory, "script.js");
writeFileSync(scriptPath, `const CHECK = ${JSON.stringify(check)};\n${body}`);

const run = spawnSync(
  "aside",
  [
    "repl",
    "--agent",
    "claude-code",
    "--title",
    `Responsive check ${groupName}`,
    "--file",
    scriptPath,
  ],
  { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
);
rmSync(workDirectory, { recursive: true, force: true });

const line = run.stdout
  ?.split(/\r?\n/)
  .find((text) => text.startsWith("RESPONSIVE_RESULT "));
if (!line) {
  console.error(run.error ?? `${run.stdout}\n${run.stderr}`);
  process.exit(1);
}

const results = JSON.parse(line.slice("RESPONSIVE_RESULT ".length));
const outputPath = option("out");
if (outputPath) writeFileSync(outputPath, JSON.stringify(results, null, 2));

function describeCell(layout) {
  if (!layout) return "not run";
  const problems = [];
  if (layout.overflowX > 1) problems.push(`overflow ${layout.overflowX}px`);
  for (const part of ["scoreboard", "board", "dialog"]) {
    const hidden = layout[part]?.hidden;
    if (hidden && (hidden.x > 1 || hidden.y > 1)) {
      problems.push(`${part} cut ${Math.max(hidden.x, hidden.y)}px`);
    }
  }
  const bottom = Math.max(
    layout.scoreboard?.bottom ?? 0,
    layout.board?.bottom ?? 0,
  );
  if (bottom > layout.viewport.height + 1) {
    problems.push(`${bottom - layout.viewport.height}px below the screen`);
  }
  problems.push(`${layout.smallControls}/${layout.controls} small`);
  if (layout.smallestCell !== null)
    problems.push(`cell ${layout.smallestCell}`);
  return problems.join(", ");
}

const sizeNames = SIZES.map(([width, height]) => `${width}x${height}`);
console.log(`| Page | ${sizeNames.join(" | ")} | Resize and rotation |`);
console.log(`|${"---|".repeat(sizeNames.length + 2)}`);
for (const page of results) {
  const cells = sizeNames.map((size) => describeCell(page.sizes[size]));
  const rotation =
    page.freshLoadMatches === null
      ? "not run"
      : `${page.contentKept ? "content kept" : "content changed"}, ${
          page.freshLoadMatches
            ? "same as fresh load"
            : "differs from fresh load"
        }`;
  console.log(`| ${page.name} | ${cells.join(" | ")} | ${rotation} |`);
}
for (const page of results) {
  if (page.error) console.log(`${page.name}: ERROR ${page.error}`);
  for (const message of page.messages) console.log(`${page.name}: ${message}`);
}
process.exit(results.some((page) => page.error) ? 1 : 0);
