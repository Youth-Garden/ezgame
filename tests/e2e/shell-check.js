/* global CHECK, openTab, closeTab, sleep, display */
/*
 * Runs inside `aside repl`; run-shell.mjs prepends CHECK. Checks the shared
 * play-page shell during a match against tests/support/scripted-opponent.mjs.
 */
const results = [];
const report = (page, code, isPass, detail) =>
  results.push({ page, code, result: isPass ? "pass" : "FAIL", detail });

const tab = await openTab("about:blank");
const devtools = await tab.newCDPSession();
let isTouchMode = false;
const setTouch = async (isTouch, width = 360, height = 640) => {
  isTouchMode = isTouch;
  if (isTouch) {
    await tab.emulate({ viewport: { width, height }, hasTouch: true });
  } else {
    await tab.emulate(null);
  }
};

const opponent = (path, body) =>
  tab.evaluate(
    async ([url, payload]) => {
      const response = await fetch(url, {
        method: payload ? "POST" : "GET",
        body: payload ? JSON.stringify(payload) : undefined,
      });
      return response.json();
    },
    [`${CHECK.opponentUrl}${path}`, body],
  );

function measureShell() {
  const root = document.documentElement;
  const round = (value) => Math.round(value * 10) / 10;
  const boxOf = (element) => {
    const { left, top, right, bottom, width, height } =
      element.getBoundingClientRect();
    return { left, top, right, bottom, width, height };
  };
  const section = document.querySelector("[data-game-type]");
  const boardElement = section.firstElementChild;
  const board = boxOf(boardElement);
  const scoreboard = boxOf(section.previousElementSibling);
  const header = document.querySelector("header");
  const isInside = (box) =>
    box.left >= -1 &&
    box.top >= -1 &&
    box.right <= innerWidth + 1 &&
    box.bottom <= innerHeight + 1;
  const overlaps = (first, second, slack = 1) =>
    Math.min(first.right, second.right) - Math.max(first.left, second.left) >
      slack &&
    Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top) >
      slack;

  const grid = [...boardElement.querySelectorAll("*"), boardElement].find(
    (element) =>
      getComputedStyle(element).display === "grid" &&
      element.children.length >= 25,
  );
  const cells = grid ? [...grid.children] : [];
  const columns = grid
    ? getComputedStyle(grid).gridTemplateColumns.split(" ").length
    : 0;
  const cellBoxes = cells.map(boxOf);
  const corners = cells.length
    ? [0, columns - 1, cells.length - columns, cells.length - 1]
    : [];

  const isShown = (element) => {
    const box = boxOf(element);
    return (
      box.width > 0 &&
      box.height > 0 &&
      getComputedStyle(element).visibility !== "hidden"
    );
  };
  const controls = [
    ...document.querySelectorAll("button, a[href], input, [role='switch']"),
  ].filter((element) => isShown(element) && !grid?.contains(element));
  const nameOf = (element) =>
    (
      element.getAttribute("aria-label") ||
      element.textContent.trim() ||
      element.placeholder ||
      element.tagName
    ).slice(0, 24);
  const clashes = [];
  controls.forEach((first, index) => {
    for (const second of controls.slice(index + 1)) {
      if (first.contains(second) || second.contains(first)) continue;
      if (overlaps(boxOf(first), boxOf(second))) {
        clashes.push(`${nameOf(first)} / ${nameOf(second)}`);
      }
    }
  });
  const sizes = controls.map((element) => {
    const { width, height } = boxOf(element);
    return {
      name: nameOf(element),
      width: round(width),
      height: round(height),
    };
  });

  const shell = document.querySelector(".game-shell");
  const scrollY = Math.max(
    root.scrollHeight - innerHeight,
    shell ? shell.scrollHeight - shell.clientHeight : 0,
  );
  return {
    isCoarse: matchMedia("(pointer: coarse)").matches,
    overflowX: root.scrollWidth - root.clientWidth,
    overflowY: scrollY,
    board: [round(board.width), round(board.height)],
    boardLeft: round(board.left),
    scoreboard: [round(scoreboard.width), round(scoreboard.height)],
    scoreboardLeft: round(scoreboard.left),
    isBoardInside: isInside(board),
    isScoreboardInside: isInside(scoreboard),
    isOverlapping:
      overlaps(board, scoreboard) ||
      (header ? overlaps(board, boxOf(header)) : false),
    cell: cells.length
      ? {
          count: cells.length,
          smallest: round(
            Math.min(
              ...cellBoxes.flatMap(({ width, height }) => [width, height]),
            ),
          ),
          skew: round(
            Math.max(
              ...cellBoxes.map(({ width, height }) => Math.abs(width - height)),
            ),
          ),
        }
      : null,
    corners: corners.map((index) => {
      const { left, top, width, height } = cellBoxes[index];
      return { index, x: left + width / 2, y: top + height / 2 };
    }),
    small: sizes.filter(({ width, height }) => width < 43.5 || height < 43.5),
    sizes,
    clashes,
  };
}

/* Containers and media queries settle on the next painted frame. */
async function resize(width, height) {
  if (isTouchMode) {
    await tab.emulate({ viewport: { width, height }, hasTouch: true });
  } else {
    await tab.setViewportSize({ width, height });
  }
  await sleep(350);
}

async function start(game, width, height) {
  await setTouch(true, width, height);
  await sleep(350);
  await tab.goto(CHECK.opponentUrl, { waitUntil: "domcontentloaded" });
  const room = `SH${Date.now() % 1_000_000}`;
  await tab.goto(`${CHECK.baseUrl}/play/${game}/${room}?role=HOST`, {
    waitUntil: "domcontentloaded",
  });
  await opponent("/join", { room, role: "GUEST" });
  const end = Date.now() + 15_000;
  let isStarted = false;
  while (!isStarted && Date.now() < end) {
    await sleep(250);
    isStarted = (await opponent("/events")).some(
      ({ type }) => type === "GAME_START",
    );
  }
  if (!isStarted) throw new Error("The match did not start");
  await sleep(3000);
}

const tapPoint = async ({ x, y }) => {
  await devtools.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y }],
  });
  await devtools.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
};

/* Taps really happen, but are caught before the game reacts to them. */
async function checkCornerTaps(corners) {
  await tab.evaluate(() => {
    window.tapped = [];
    window.catchTap = (event) => {
      event.stopImmediatePropagation();
      event.preventDefault();
      const grid = event.target.closest("[data-game-type]");
      const cells = [...grid.querySelectorAll("*")].find(
        (element) =>
          getComputedStyle(element).display === "grid" &&
          element.children.length >= 25,
      );
      window.tapped.push(
        [...cells.children].findIndex((cell) => cell.contains(event.target)),
      );
    };
    document.addEventListener("click", window.catchTap, true);
  });
  for (const corner of corners) {
    await tapPoint(corner);
    await sleep(120);
  }
  return tab.evaluate(() => {
    document.removeEventListener("click", window.catchTap, true);
    return window.tapped;
  });
}

const rows = (layouts, describe) =>
  Object.entries(layouts)
    .map(([size, layout]) => `${size} ${describe(layout)}`)
    .join("; ");

async function checkGame({ game, limits, minimumCell }) {
  await start(game, 360, 640);
  await tab.evaluate(() => {
    window.firstBoard =
      document.querySelector("[data-game-type]").firstElementChild;
  });
  const layouts = {};
  const shorter = {};
  let isSameBoard = true;
  for (const [width, height] of CHECK.sizes) {
    await resize(width, height);
    layouts[`${width}x${height}`] = await tab.evaluate(measureShell);
    if (width === 360) {
      const { corners } = layouts["360x640"];
      if (corners.length) {
        const tapped = await checkCornerTaps(corners);
        const wanted = corners.map(({ index }) => index);
        const smallest = layouts["360x640"].cell.smallest;
        report(
          game,
          "AC-09 corner cells",
          JSON.stringify(tapped) === JSON.stringify(wanted) &&
            smallest >= minimumCell,
          `tapped ${tapped} of ${wanted}, smallest cell ${smallest}`,
        );
      }
    }
    await resize(width, height - 60);
    shorter[`${width}x${height - 60}`] = await tab.evaluate(measureShell);
    isSameBoard &&= await tab.evaluate(
      () =>
        window.firstBoard ===
        document.querySelector("[data-game-type]").firstElementChild,
    );
  }

  const fits = (layout) =>
    layout.isBoardInside && layout.isScoreboardInside && !layout.isOverlapping;
  const every = (set, test) => Object.values(set).every(test);
  report(
    game,
    "AC-01 fits, no overlap",
    every(layouts, fits),
    rows(layouts, (layout) => (fits(layout) ? "ok" : "NO")),
  );
  report(
    game,
    "AC-02 no page scroll",
    every(
      layouts,
      ({ overflowX, overflowY }) => overflowX < 2 && overflowY < 2,
    ),
    rows(layouts, ({ overflowX, overflowY }) => `${overflowX}/${overflowY}`),
  );
  if (limits) {
    report(
      game,
      "AC-03 board size, square cells",
      Object.entries(layouts).every(([size, { board, cell }]) => {
        const [width, height] = limits[size];
        return (
          Math.abs(board[0] - width) <= 8 &&
          Math.abs(board[1] - height) <= 8 &&
          cell.skew <= 1
        );
      }),
      rows(
        layouts,
        ({ board, cell }) => `${board.join("x")} skew ${cell.skew}`,
      ),
    );
  }
  const side = [layouts["640x360"], layouts["844x390"]];
  report(
    game,
    "AC-04 board left of the rail",
    side.every(
      ({ board, boardLeft, scoreboardLeft }) =>
        boardLeft + board[0] <= scoreboardLeft + 1,
    ),
    side
      .map(
        ({ board, boardLeft, scoreboard, scoreboardLeft }) =>
          `board ends ${boardLeft + board[0]}, rail starts ${scoreboardLeft}, rail ${scoreboard[0]} wide`,
      )
      .join("; "),
  );
  report(game, "AC-05 same board after 14 resizes", isSameBoard, "");
  report(
    game,
    "AC-06 60 px shorter",
    every(
      shorter,
      (layout) => fits(layout) && layout.overflowX < 2 && layout.overflowY < 2,
    ),
    rows(shorter, (layout) =>
      fits(layout) && layout.overflowY < 2
        ? "ok"
        : `NO, scroll ${layout.overflowY}`,
    ),
  );
  report(
    game,
    "AC-07 touch controls",
    every(
      layouts,
      ({ isCoarse, small, clashes }) =>
        isCoarse && small.length === 0 && clashes.length === 0,
    ),
    rows(
      layouts,
      ({ isCoarse, small, clashes }) =>
        `${isCoarse ? "" : "NOT COARSE "}${small.length} small ${small
          .slice(0, 3)
          .map(({ name, width, height }) => `${name} ${width}x${height}`)
          .join(", ")}${clashes.length ? ` clash ${clashes.slice(0, 2)}` : ""}`,
    ),
  );

  await resize(568, 280);
  const low = await tab.evaluate(measureShell);
  report(
    game,
    "AC-12 568x280",
    low.overflowX < 2 &&
      Math.min(...low.board) >= (limits ? 259.5 : 0) &&
      (low.overflowY > 1 || fits(low)),
    `board ${low.board.join("x")}, scroll ${low.overflowX}/${low.overflowY}`,
  );
  if (CHECK.screenshots) {
    await resize(640, 360);
    await tab
      .screenshot({ type: "jpeg", quality: 60 })
      .then(display)
      .catch(() => null);
    await resize(360, 640);
    await tab
      .screenshot({ type: "jpeg", quality: 60 })
      .then(display)
      .catch(() => null);
  }
}

try {
  for (const page of CHECK.pages) {
    try {
      await checkGame(page);
    } catch (error) {
      report(page.game, "run", false, `Stopped: ${error?.message ?? error}`);
    }
  }
} finally {
  await setTouch(false).catch(() => null);
  await devtools.detach().catch(() => null);
  await closeTab(tab);
}
console.log(`SHELL_RESULT ${JSON.stringify(results)}`);
