/* global CHECK, openTab, closeTab, sleep */
/* Two real pages of one room; run-billiards.mjs prepends CHECK. */
const results = [];
const report = (code, isPass, detail) =>
  results.push({ code, result: isPass ? "pass" : "FAIL", detail });

const room = `PAIR${CHECK.label}${Date.now() % 100000}`.toUpperCase();
const host = await openTab("about:blank");
const guest = await openTab("about:blank");
const players = [host, guest];

const canShoot = (tab) =>
  tab.evaluate(() =>
    Boolean(document.querySelector("[data-game-type] .cursor-crosshair")),
  );
async function turns() {
  const [hostTurn, guestTurn] = await Promise.all(players.map(canShoot));
  return { hostTurn, guestTurn, text: `HOST ${hostTurn}, GUEST ${guestTurn}` };
}
async function waitForTurns(condition, timeoutMs) {
  const end = Date.now() + timeoutMs;
  let current = await turns();
  while (!condition(current) && Date.now() < end) {
    await sleep(200);
    current = await turns();
  }
  return current;
}
const isOneTurn = ({ hostTurn, guestTurn }) => hostTurn !== guestTurn;
const click = (tab, name) =>
  tab.getByRole("button", { name }).last().click({ timeout: 6000 });

/** A soft shot away from the rack: it always settles as a foul. */
async function shoot(tab) {
  const box = await tab.evaluate(() => {
    const canvas = document.querySelector("[data-game-type] canvas");
    canvas.scrollIntoView({ block: "center" });
    const { left, top, width, height } = canvas.getBoundingClientRect();
    return { left, top, width, height };
  });
  const at = (x, y) => [
    box.left + ((x + 50) / 940) * box.width,
    box.top + ((y + 50) / 540) * box.height,
  ];
  await tab.mouse.move(...at(212, 330));
  await tab.mouse.move(...at(210, 330));
  await sleep(60);
  await tab.mouse.down();
  await tab.mouse.move(...at(210, 300));
  await tab.mouse.move(...at(210, 280));
  await sleep(60);
  await tab.mouse.up();
}

try {
  for (const [tab, role] of [
    [host, "HOST"],
    [guest, "GUEST"],
  ]) {
    await tab.setViewportSize({ width: 1366, height: 768 });
    await tab.goto(`${CHECK.baseUrl}/play/bida/${room}?role=${role}`, {
      waitUntil: "domcontentloaded",
    });
  }
  let state = await waitForTurns(({ hostTurn }) => hostTurn, 15_000);
  await sleep(2500);
  state = await turns();
  report(
    "start: only HOST may break",
    state.hostTurn && !state.guestTurn,
    state.text,
  );

  await shoot(host);
  state = await waitForTurns(({ guestTurn }) => guestTurn, 9000);
  report(
    "a shot passes the turn on both pages",
    state.guestTurn && !state.hostTurn,
    state.text,
  );

  await guest.reload({ waitUntil: "domcontentloaded" });
  await sleep(4500);
  state = await turns();
  report(
    "GUEST reload keeps the turn",
    state.guestTurn && !state.hostTurn,
    state.text,
  );

  for (const round of [
    { loser: guest, winner: host, loserName: "GUEST", breaker: "GUEST" },
    { loser: host, winner: guest, loserName: "HOST", breaker: "HOST" },
  ]) {
    await click(round.loser, /surrender/i);
    await sleep(500);
    await click(round.loser, /^surrender$/i);
    await sleep(700);
    state = await turns();
    report(
      `${round.loserName} surrenders: nobody can shoot`,
      !state.hostTurn && !state.guestTurn,
      state.text,
    );
    await click(round.loser, /request rematch/i);
    await sleep(500);
    await click(round.winner, /requested rematch/i);
    await sleep(1500);
    state = await turns();
    const isExpected =
      isOneTurn(state) && state.hostTurn === (round.breaker === "HOST");
    report(
      `rematch accepted by ${round.loserName === "HOST" ? "GUEST" : "HOST"}: ${round.breaker} breaks on both pages`,
      isExpected,
      state.text,
    );
  }
} catch (error) {
  report("two clients", false, `Stopped: ${error?.message ?? error}`);
} finally {
  await closeTab(guest);
  await closeTab(host);
}
console.log(`BILLIARDS_RESULT ${JSON.stringify(results)}`);
