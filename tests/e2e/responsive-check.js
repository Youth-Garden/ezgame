/* global CHECK, openTab, closeTab, sleep */
/*
 * Runs inside `aside repl`, which has no imports. run-responsive.mjs prepends
 * the CHECK constant: { baseUrl, pages: [{ name, path }], sizes, settleMs }.
 */

function measureLayout() {
  const MIN_TOUCH_TARGET = 44;
  const TOLERANCE = 1;
  const root = document.documentElement;
  const toBox = (element) => {
    const { left, top, right, bottom, width, height } =
      element.getBoundingClientRect();
    return { left, top, right, bottom, width, height };
  };
  const describe = (element) =>
    (
      element.getAttribute("aria-label") ||
      element.textContent ||
      element.getAttribute("href") ||
      element.tagName
    )
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, 40);

  /* Pixels of an element that no amount of page scrolling can reveal. */
  const hiddenPixels = (element) => {
    const box = toBox(element);
    let hiddenY = Math.max(0, -(box.top + window.scrollY));
    let hiddenX = Math.max(
      0,
      -(box.left + window.scrollX),
      box.right + window.scrollX - root.clientWidth,
    );
    for (
      let parent = element.parentElement;
      parent && parent !== document.body;
      parent = parent.parentElement
    ) {
      const style = getComputedStyle(parent);
      const parentBox = toBox(parent);
      if (style.overflowY === "hidden" || style.overflowY === "clip") {
        hiddenY = Math.max(
          hiddenY,
          parentBox.top - box.top,
          box.bottom - parentBox.bottom,
        );
      }
      if (style.overflowX === "hidden" || style.overflowX === "clip") {
        hiddenX = Math.max(
          hiddenX,
          parentBox.left - box.left,
          box.right - parentBox.right,
        );
      }
    }
    return { x: Math.round(hiddenX), y: Math.round(hiddenY) };
  };

  const summarize = (element) => {
    if (!element) return null;
    const box = toBox(element);
    if (box.width === 0 || box.height === 0) return null;
    return {
      width: Math.round(box.width),
      height: Math.round(box.height),
      top: Math.round(box.top + window.scrollY),
      bottom: Math.round(box.bottom + window.scrollY),
      hidden: hiddenPixels(element),
    };
  };

  /* Dialogs carry no role, so the portal markup is the only way to find one. */
  const dialogElement = [
    ...document.querySelectorAll(
      "body > div.fixed.inset-0 > div.absolute > div.pointer-events-auto",
    ),
  ].at(-1)?.firstElementChild;
  const dialog = summarize(dialogElement);
  if (dialog) {
    const box = toBox(dialogElement);
    dialog.hidden.x = Math.round(
      Math.max(0, -box.left, box.right - window.innerWidth),
    );
    dialog.hidden.y = Math.round(
      Math.max(0, -box.top, box.bottom - window.innerHeight),
    );
  }
  const boardElement = document.querySelector("[data-game-type]");
  const board = summarize(boardElement);
  const scoreboard = summarize(boardElement?.previousElementSibling);

  const isRendered = (element) => {
    const box = toBox(element);
    const style = getComputedStyle(element);
    return box.width > 0 && box.height > 0 && style.visibility !== "hidden";
  };
  const controls = [
    ...document.querySelectorAll(
      "button, a[href], input, select, textarea, [role='button']",
    ),
  ]
    .filter(isRendered)
    .filter((element) => !dialog || dialogElement.contains(element));
  const isBoardCell = (element) => boardElement?.contains(element) ?? false;
  const smallestSide = (element) => {
    const box = toBox(element);
    return Math.min(box.width, box.height);
  };
  const outside = controls.filter((element) => !isBoardCell(element));
  const small = outside.filter(
    (element) => smallestSide(element) < MIN_TOUCH_TARGET - TOLERANCE,
  );
  const cells = controls.filter(isBoardCell);

  const parts = [scoreboard, board].filter(Boolean);
  const contentTop = Math.min(...parts.map((part) => part.top));
  const contentBottom = Math.max(...parts.map((part) => part.bottom));

  return {
    viewport: { width: window.innerWidth, height: window.innerHeight },
    isCoarse: matchMedia("(pointer: coarse)").matches,
    overflowX: Math.max(0, root.scrollWidth - root.clientWidth),
    scrollY: Math.max(0, root.scrollHeight - window.innerHeight),
    board,
    dialog,
    scoreboard,
    fitsWithoutScroll:
      parts.length === 0
        ? null
        : contentTop >= 0 &&
          contentBottom <= window.innerHeight + TOLERANCE &&
          parts.every((part) => part.hidden.x <= 1 && part.hidden.y <= 1),
    controls: outside.length,
    smallControls: small.length,
    smallest: small
      .sort((first, second) => smallestSide(first) - smallestSide(second))
      .slice(0, 8)
      .map((element) => {
        const box = toBox(element);
        return `${describe(element)} ${Math.round(box.width)}x${Math.round(box.height)}`;
      }),
    boardCells: cells.length,
    smallestCell: cells.length
      ? Math.round(Math.min(...cells.map(smallestSide)))
      : null,
  };
}

function boardSignature() {
  const board = document.querySelector("[data-game-type]");
  return {
    marker: window.__responsiveCheckMarker === true,
    path: location.pathname,
    nodes: board ? board.querySelectorAll("*").length : null,
    text: board ? board.textContent : null,
  };
}

/* Resolves when entry animations have ended, or after CHECK.settleMs. */
function layoutSettled(settleMs) {
  const endings = [
    document.fonts.ready,
    ...document
      .getAnimations()
      .filter(
        (animation) => animation.effect?.getTiming().iterations !== Infinity,
      )
      .map((animation) => animation.finished.catch(() => null)),
  ];
  return Promise.race([
    Promise.all(endings).then(() => true),
    new Promise((resolve) => setTimeout(() => resolve(false), settleMs)),
  ]);
}

/* Aside discards everything when it stops a script, so stop earlier. */
const deadline = Date.now() + 105_000;
async function settle() {
  if (Date.now() > deadline) throw new Error("Not run: out of time");
  await sleep(150);
  await tab.evaluate(layoutSettled, CHECK.settleMs);
}
async function load(target) {
  if (Date.now() > deadline) throw new Error("Not run: out of time");
  const url = `${CHECK.baseUrl}${target.path}`;
  /* The load event can stall in a busy shared browser; the page itself has not. */
  await tab.goto(url, { waitUntil: "domcontentloaded" });
  await tab.waitForSelector("button, main", { timeout: 15_000 });
  await sleep(500);
  if (target.isDialog) {
    /* A fresh load ignores the dialog in the address; going back in history does not. */
    for (let attempt = 0; attempt < 8; attempt += 1) {
      await tab.evaluate(() =>
        window.dispatchEvent(new PopStateEvent("popstate")),
      );
      await sleep(1000);
      if ((await tab.evaluate(measureLayout)).dialog) break;
    }
    /* The opening spring is not a CSS animation, so settle() cannot see it. */
    await sleep(800);
  }
  await settle();
  if (target.isDialog && !(await tab.evaluate(measureLayout)).dialog) {
    throw new Error("The dialog did not open");
  }
}

const results = [];
const tab = await openTab("about:blank");
const setSize = async (width, height) => {
  if (CHECK.isTouch) {
    await tab.emulate({ viewport: { width, height }, hasTouch: true });
  } else {
    await tab.setViewportSize({ width, height });
  }
};
let currentPage = null;
const record = (kind, text) => {
  const entry = `${kind}: ${String(text).replace(/\s+/g, " ").slice(0, 300)}`;
  if (currentPage && !currentPage.messages.includes(entry)) {
    currentPage.messages.push(entry);
  }
};
tab.on("requestfailed", (request) => record("requestfailed", request.url()));
tab.on("response", (response) => {
  if (response.status() >= 400) {
    record(`http ${response.status()}`, response.url());
  }
});

/*
 * Aside clears the log on navigation, so this runs before the next load. It offers
 * no way to see an uncaught exception; do not read "no messages" as "no errors".
 */
async function recordConsole() {
  for (const { level, message } of await tab.console.logs()) {
    if (level === "error" || level.startsWith("warn")) {
      record(`console.${level}`, message);
    }
  }
}

try {
  for (const target of CHECK.pages) {
    currentPage = {
      name: target.name,
      path: target.path,
      sizes: {},
      contentKept: null,
      freshLoadMatches: null,
      messages: [],
      error: null,
    };
    results.push(currentPage);
    try {
      const [[firstWidth, firstHeight]] = CHECK.sizes;
      await setSize(firstWidth, firstHeight);
      await load(target);
      await tab.evaluate(() => {
        window.__responsiveCheckMarker = true;
      });
      const before = JSON.stringify(await tab.evaluate(boardSignature));

      let lastLayout = null;
      currentPage.contentKept = true;
      for (const [width, height] of CHECK.sizes) {
        await setSize(width, height);
        await settle();
        lastLayout = await tab.evaluate(measureLayout);
        currentPage.sizes[`${width}x${height}`] = lastLayout;
        currentPage.contentKept &&=
          before === JSON.stringify(await tab.evaluate(boardSignature));
      }
      await recordConsole();

      await load(target);
      const freshLayout = await tab.evaluate(measureLayout);
      currentPage.freshLoadMatches =
        JSON.stringify(lastLayout) === JSON.stringify(freshLayout);
      if (!currentPage.freshLoadMatches) currentPage.freshLayout = freshLayout;
      await recordConsole();
    } catch (error) {
      currentPage.error = String(error?.message ?? error);
    }
  }
} finally {
  if (CHECK.isTouch) await tab.emulate(null).catch(() => null);
  await closeTab(tab);
}
console.log(`RESPONSIVE_RESULT ${JSON.stringify(results)}`);
