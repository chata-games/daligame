import { test, expect } from "@playwright/test";
test("a complete live match reaches full time through keyboard play", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "desktop",
    "One real-time desktop playthrough",
  );
  test.setTimeout(150000);
  await page.goto("?test");
  await page.locator("#difficulty").selectOption("rookie");
  await page.locator("#quick").click();
  const down = new Set();
  let chargeStart = 0;
  let sawHalf = false;
  let shots = 0;
  const started = Date.now();
  while (Date.now() - started < 135000) {
    const state = await page.evaluate(() => {
      const g = window.__test.game;
      return {
        state: g.state,
        x: g.hero.x,
        y: g.hero.y,
        own: g.carrier === g.hero,
        mate: g.carrier?.team === 0,
        target: g.carrier
          ? { x: g.carrier.x, y: g.carrier.y }
          : { x: g.ball.x, y: g.ball.y },
        half: g.half,
        shots: g.stats.shots,
        elapsed: g.elapsed,
      };
    });
    sawHalf ||= state.half === 2;
    shots = state.shots;
    if (state.state === "ended") break;
    const wanted = new Set();
    if (state.state === "playing") {
      const tx = state.own ? 650 : state.target.x,
        ty = state.own ? 225 : state.target.y;
      if (tx - state.x > 15) wanted.add("ArrowRight");
      if (tx - state.x < -15) wanted.add("ArrowLeft");
      if (ty - state.y > 15) wanted.add("ArrowDown");
      if (ty - state.y < -15) wanted.add("ArrowUp");
      if (state.own && state.x > 560) {
        if (!chargeStart) chargeStart = Date.now();
        if (Date.now() - chargeStart < 850) wanted.add("KeyC");
        else chargeStart = 0;
      } else chargeStart = 0;
      if (!state.own) {
        wanted.add("ShiftLeft");
        await page.keyboard.press("KeyX");
      }
    }
    for (const key of down)
      if (!wanted.has(key)) {
        await page.keyboard.up(key);
        down.delete(key);
      }
    for (const key of wanted)
      if (!down.has(key)) {
        await page.keyboard.down(key);
        down.add(key);
      }
    await page.waitForTimeout(120);
  }
  for (const key of down) await page.keyboard.up(key);
  expect(sawHalf).toBe(true);
  expect(shots).toBeGreaterThan(0);
  await expect(page.locator("#modal")).toBeVisible();
  expect(
    await page.evaluate(() => window.__test.game.elapsed),
  ).toBeGreaterThanOrEqual(90);
  await page.screenshot({ path: "test-results/full-match-result.png" });
});
