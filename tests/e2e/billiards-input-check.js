/* global CHECK, openTab, closeTab, sleep */
/*
 * Runs inside `aside repl`; run-billiards.mjs prepends CHECK. The page plays
 * HOST against tests/support/scripted-opponent.mjs, which sets up exact tables
 * and records every event the page sends, so aim errors are read in degrees.
 */
const VIEW = { width: 940, height: 540, margin: 50 };
const BALL_TYPES = (id) =>
  id === 0 ? "CUE" : id === 8 ? "EIGHT_BALL" : id < 8 ? "SOLIDS" : "STRIPES";
const degrees = (radians) => (radians * 180) / Math.PI;
const angleError = (actual, expected) => {
  const turn = 2 * Math.PI;
  const difference = (((actual - expected) % turn) + 3 * Math.PI) % turn;
  return Math.abs(degrees(difference - Math.PI));
};

const results = [];
const report = (code, isPass, detail) =>
  results.push({ code, result: isPass ? "pass" : "FAIL", detail });

const tab = await openTab("about:blank");
const devtools = await tab.newCDPSession();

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
const events = async (type) =>
  (await opponent("/events")).filter((event) => event.type === type);
async function waitForEvent(type, count, timeoutMs) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const found = await events(type);
    if (found.length >= count) return found[count - 1];
    await sleep(60);
  }
  return null;
}

/** Puts the listed balls on the table; all others are pocketed. */
async function setTable(positions, { groups, isBallInHand = false } = {}) {
  await opponent("/send", {
    type: "BIDA_STATE_SYNC",
    payload: {
      balls: Array.from({ length: 16 }, (_, id) => ({
        id,
        type: BALL_TYPES(id),
        x: positions[id]?.[0] ?? 0,
        y: positions[id]?.[1] ?? 0,
        vx: 0,
        vy: 0,
        radius: 13.5,
        isPocketed: !positions[id],
      })),
      currentTurn: "HOST",
      assignedGroups: groups ?? { HOST: null, GUEST: null },
      winner: null,
      isBallInHand,
      timestamp: Date.now(),
    },
  });
  await sleep(200);
}

const canvasBox = () =>
  tab.evaluate(() => {
    const canvas = document.querySelector("[data-game-type] canvas");
    canvas.scrollIntoView({ block: "center" });
    const { left, top, width, height } = canvas.getBoundingClientRect();
    return { left, top, width, height };
  });

/** Where the page draws a table point, from the published view geometry. */
function toScreen([x, y], box) {
  const isVertical = box.height > box.width;
  const viewX = x + VIEW.margin;
  const viewY = y + VIEW.margin;
  return isVertical
    ? {
        x: box.left + (1 - viewY / VIEW.height) * box.width,
        y: box.top + (viewX / VIEW.width) * box.height,
      }
    : {
        x: box.left + (viewX / VIEW.width) * box.width,
        y: box.top + (viewY / VIEW.height) * box.height,
      };
}

async function mouseShot(target, cue, pullPixels) {
  const box = await canvasBox();
  const aim = toScreen(target, box);
  const from = toScreen(cue, box);
  const length = Math.hypot(aim.x - from.x, aim.y - from.y);
  const back = {
    x: aim.x - ((aim.x - from.x) / length) * pullPixels,
    y: aim.y - ((aim.y - from.y) / length) * pullPixels,
  };
  await tab.mouse.move(aim.x + 2, aim.y + 2);
  await tab.mouse.move(aim.x, aim.y);
  await sleep(60);
  await tab.mouse.down();
  await tab.mouse.move((aim.x + back.x) / 2, (aim.y + back.y) / 2);
  await tab.mouse.move(back.x, back.y);
  await sleep(60);
  await tab.mouse.up();
}

const touch = (type, points) =>
  devtools.send("Input.dispatchTouchEvent", {
    type,
    touchPoints: points.map(({ x, y }, id) => ({ x, y, id })),
  });

async function start({ width, height }, isRotated) {
  await tab.setViewportSize({ width, height });
  await tab.goto(CHECK.opponentUrl, { waitUntil: "domcontentloaded" });
  const room = `QA${width}${height}${CHECK.label}`.toUpperCase();
  await tab.goto(`${CHECK.baseUrl}/play/bida/${room}?role=HOST`, {
    waitUntil: "domcontentloaded",
  });
  await opponent("/join", { room, role: "GUEST" });
  const started = await waitForEvent("GAME_START", 1, 15_000);
  if (!started) throw new Error("The match did not start");
  await sleep(400);
  /* Aside repaints an unfocused tab only when asked, so sizes can be stale. */
  const isUpright = async () => {
    await tab.screenshot({ type: "jpeg", quality: 20 });
    await sleep(400);
    const box = await canvasBox();
    return box.height > box.width;
  };
  if (isRotated && !(await isUpright())) {
    await tab
      .getByRole("button", { name: /vertical view/i })
      .first()
      .click();
    if (!(await isUpright())) throw new Error("The table did not turn");
  }
}

const CUE = [210, 220];
const TARGETS = [
  [650, 330],
  [420, 80],
  [120, 120],
  [330, 370],
];
const FAR = { 8: [740, 60] };

async function checkMouseAim(name) {
  const errors = [];
  for (const target of TARGETS) {
    await setTable({ 0: CUE, ...FAR });
    const count = (await events("BIDA_SHOT")).length;
    await mouseShot(target, CUE, 25);
    const shot = await waitForEvent("BIDA_SHOT", count + 1, 1500);
    const expected = Math.atan2(target[1] - CUE[1], target[0] - CUE[0]);
    errors.push(
      shot
        ? Number(angleError(shot.payload.cueAngle, expected).toFixed(2))
        : null,
    );
  }
  report(
    `${name} mouse aim, degrees off`,
    errors.every((error) => error !== null && error < 1),
    errors.join(", "),
  );
}

async function checkTouch(name) {
  await setTable({ 0: CUE, ...FAR });
  const box = await canvasBox();
  const count = (await events("BIDA_SHOT")).length;
  const from = toScreen([500, 100], box);
  const target = [650, 330];
  const to = toScreen(target, box);
  await touch("touchStart", [from]);
  for (const share of [0.25, 0.5, 0.75, 1]) {
    await touch("touchMove", [
      {
        x: from.x + (to.x - from.x) * share,
        y: from.y + (to.y - from.y) * share,
      },
    ]);
    await sleep(30);
  }
  await touch("touchEnd", []);
  await sleep(300);
  const afterDrag = (await events("BIDA_SHOT")).length;
  report(
    `${name} touch drag fires no shot`,
    afterDrag === count,
    `${afterDrag - count} shots`,
  );

  const bar = tab.locator('[role="meter"]').first();
  if (afterDrag !== count || (await bar.count()) === 0) {
    report(`${name} touch aim and power bar`, false, "No separate power bar");
    return;
  }
  const meter = await bar.boundingBox();
  const isUpright = meter.height > meter.width;
  const at = (share) =>
    isUpright
      ? { x: meter.x + meter.width / 2, y: meter.y + meter.height * share }
      : { x: meter.x + meter.width * share, y: meter.y + meter.height / 2 };

  await touch("touchStart", [at(0.05)]);
  await touch("touchMove", [at(0.5)]);
  await touch("touchMove", [at(0.0)]);
  await touch("touchEnd", []);
  await sleep(300);
  const afterCancel = (await events("BIDA_SHOT")).length;
  report(
    `${name} power bar back to zero cancels`,
    afterCancel === count,
    `${afterCancel - count} shots`,
  );
  await touch("touchStart", [at(0.05)]);
  await touch("touchMove", [at(0.2)]);
  await touch("touchMove", [at(0.4)]);
  await sleep(60);
  await touch("touchEnd", []);
  const shot = await waitForEvent("BIDA_SHOT", afterCancel + 1, 1500);
  const expected = Math.atan2(target[1] - CUE[1], target[0] - CUE[0]);
  const error = shot ? angleError(shot.payload.cueAngle, expected) : null;
  report(
    `${name} touch aim and power bar`,
    shot !== null && error < 1 && Math.abs(shot.payload.power - 40) < 2,
    shot
      ? `${error.toFixed(2)} degrees off, power ${shot.payload.power.toFixed(1)} for 40`
      : "No shot",
  );
}

async function checkLastBall() {
  await setTable(
    {
      0: [640, 265],
      3: [720, 345],
      8: [300, 120],
      9: [200, 320],
      10: [420, 300],
    },
    { groups: { HOST: "SOLIDS", GUEST: "STRIPES" } },
  );
  const shots = (await events("BIDA_SHOT")).length;
  const syncs = (await events("BIDA_STATE_SYNC")).length;
  await mouseShot([700, 325], [640, 265], 45);
  const shot = await waitForEvent("BIDA_SHOT", shots + 1, 1500);
  const settled = await waitForEvent("BIDA_STATE_SYNC", syncs + 1, 10_000);
  const outcome = settled?.payload;
  const isDown = outcome?.balls.find((ball) => ball.id === 3).isPocketed;
  report(
    "last ball of the group",
    Boolean(isDown) &&
      outcome.currentTurn === "HOST" &&
      !outcome.isBallInHand &&
      !(outcome.foulCode ?? outcome.foulMessage),
    outcome
      ? `ball 3 down ${isDown}, next ${outcome.currentTurn}, ball in hand ${Boolean(outcome.isBallInHand)}, foul ${outcome.foulCode ?? outcome.foulMessage ?? "none"}, power ${shot?.payload.power.toFixed(0)}`
      : "Shot did not settle",
  );
}

/*
 * Replaces the display by a virtual one: every frame is exactly 1/rate seconds
 * long, however slow this machine is. Outgoing messages are stamped with it.
 */
const setRefreshRate = (hertz) =>
  tab.evaluate((rate) => {
    const FIRST_ID = 1e9;
    if (!window.display) {
      const nativeCancel = window.cancelAnimationFrame.bind(window);
      const channel = new MessageChannel();
      const pending = new Map();
      const display = { interval: 0, now: performance.now(), stamps: {} };
      let nextId = FIRST_ID;
      channel.port1.onmessage = () => {
        display.now += display.interval;
        const callbacks = [...pending.values()];
        pending.clear();
        callbacks.forEach((callback) => callback(display.now));
      };
      window.requestAnimationFrame = (callback) => {
        if (pending.size === 0) channel.port2.postMessage(0);
        nextId += 1;
        pending.set(nextId, callback);
        return nextId;
      };
      window.cancelAnimationFrame = (id) => {
        if (id > FIRST_ID) pending.delete(id);
        else nativeCancel(id);
      };
      const nativeSend = WebSocket.prototype.send;
      WebSocket.prototype.send = function send(data) {
        const text =
          typeof data === "string" ? data : new TextDecoder().decode(data);
        for (const type of ["BIDA_SHOT", "BIDA_STATE_SYNC"]) {
          if (text.includes(type)) display.stamps[type] = display.now;
        }
        return nativeSend.call(this, data);
      };
      window.display = display;
    }
    window.display.interval = 1000 / rate;
    window.display.stamps = {};
  }, hertz);

async function checkRefreshRates() {
  const timings = [];
  const seconds = [];
  const places = new Set();
  for (const hertz of [120, 30, 144, 60]) {
    await setTable({ 0: CUE, ...FAR });
    await setRefreshRate(hertz);
    const syncs = (await events("BIDA_STATE_SYNC")).length;
    await mouseShot([300, 400], CUE, 130);
    const settled = await waitForEvent("BIDA_STATE_SYNC", syncs + 1, 20_000);
    if (!settled) {
      timings.push(`${hertz} Hz: did not settle`);
      seconds.push(NaN);
      continue;
    }
    const stamps = await tab.evaluate(() => window.display.stamps);
    seconds.push((stamps.BIDA_STATE_SYNC - stamps.BIDA_SHOT) / 1000);
    const cue = settled.payload.balls.find((ball) => ball.id === 0);
    places.add(`${cue.x.toFixed(3)},${cue.y.toFixed(3)}`);
    timings.push(
      `${hertz} Hz: ${seconds.at(-1).toFixed(2)} s, cue ${[...places].at(-1)}`,
    );
  }
  report(
    "refresh rate: same duration and result",
    Math.max(...seconds) - Math.min(...seconds) < 0.1 && places.size === 1,
    timings.join("; "),
  );
}

try {
  for (const step of CHECK.steps) {
    const name = `${step.width}x${step.height}${step.isRotated ? " rotated" : ""}`;
    try {
      await start(step, step.isRotated);
      if (step.checks.includes("mouse")) await checkMouseAim(name);
      if (step.checks.includes("touch")) await checkTouch(name);
      if (step.checks.includes("last-ball")) await checkLastBall();
      if (step.checks.includes("refresh")) await checkRefreshRates();
    } catch (error) {
      report(name, false, `Stopped: ${error?.message ?? error}`);
    }
  }
} finally {
  await closeTab(tab);
}
console.log(`BILLIARDS_RESULT ${JSON.stringify(results)}`);
