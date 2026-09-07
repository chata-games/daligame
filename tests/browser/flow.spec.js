import { test, expect } from "@playwright/test";
test("three wins complete the tournament and save each round", async ({
  page,
}) => {
  await page.goto("?test");
  await page.locator("#tournament").click();
  for (let round = 0; round < 3; round++) {
    await page.waitForFunction(() => window.__test.game.state === "playing");
    await expect(page.locator("#rival")).toHaveText(
      ["NED", "FRA", "ARG"][round],
    );
    await page.evaluate(() => {
      const g = window.__test.game;
      g.score = [2, 1];
      g.half = 2;
      g.elapsed = 89.99;
    });
    await expect(page.locator("#modal")).toBeVisible();
    if (round < 2) {
      expect(await page.evaluate(() => window.__test.save.round)).toBe(
        round + 1,
      );
      await page.locator("#next").click();
    } else {
      await expect(
        page.getByRole("heading", { name: "Glory is yours." }),
      ).toBeVisible();
      expect(await page.evaluate(() => window.__test.save.cups)).toBe(1);
      await page.locator("#next").click();
    }
  }
  await page.reload();
  await expect(page.locator("#tournament-label")).toHaveText("Road to glory");
  expect(await page.evaluate(() => window.__test.save.cups)).toBe(1);
});
test("loss can be retried and saved tournament progress survives reload", async ({
  page,
}) => {
  await page.goto("?test");
  await page.locator("#tournament").click();
  await page.waitForFunction(() => window.__test.game.state === "playing");
  await page.evaluate(() => {
    const g = window.__test.game;
    g.score = [1, 0];
    g.half = 2;
    g.elapsed = 89.99;
  });
  await expect(page.locator("#next")).toBeVisible();
  await page.locator("#result-home").click();
  await page.reload();
  await expect(page.locator("#tournament-label")).toHaveText(
    "Continue the journey",
  );
  await page.locator("#tournament").click();
  await page.waitForFunction(() => window.__test.game.state === "playing");
  await expect(page.locator("#rival")).toHaveText("FRA");
  await page.evaluate(() => {
    const g = window.__test.game;
    g.score = [0, 1];
    g.half = 2;
    g.elapsed = 89.99;
  });
  await expect(
    page.getByRole("heading", { name: "Come back stronger." }),
  ).toBeVisible();
  await page.locator("#next").click();
  await page.waitForFunction(() => window.__test.game.state === "playing");
  await expect(page.locator("#score")).toHaveText("0 : 0");
  await expect(page.locator("#rival")).toHaveText("FRA");
});
test("a charged keyboard shot scores during real play", async ({
  page,
}, info) => {
  test.skip(
    !!info.project.use.hasTouch,
    "Keyboard play uses the desktop projects",
  );
  await page.goto("?test");
  await page.locator("#training").click();
  await page.waitForFunction(() => window.__test.game.state === "playing");
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(950);
  await page.keyboard.up("ArrowRight");
  await page.keyboard.down("KeyC");
  await page.waitForTimeout(850);
  await page.keyboard.up("KeyC");
  await expect
    .poll(() => page.evaluate(() => window.__test.game.score[0]))
    .toBe(1);
  await expect(page.locator("#announcement")).toContainText("GOOOOL");
});
test("touch movement and charged shot work at the same time; rotation clears input", async ({
  page,
}, info) => {
  test.skip(
    !info.project.use.hasTouch || info.project.name === "webkit",
    "Chromium multi-touch projects only",
  );
  await page.goto("?test");
  await page.locator("#training").click();
  await page.waitForFunction(() => window.__test.game.state === "playing");
  const j = await page.locator("#joystick").boundingBox(),
    s = await page.locator("#shoot").boundingBox();
  const session = await page.context().newCDPSession(page);
  const touches = [
    { x: j.x + j.width / 2, y: j.y + j.height / 2 - 30, id: 1 },
    { x: s.x + s.width / 2, y: s.y + s.height / 2, id: 2 },
  ];
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: touches,
  });
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.__test.input.charge)).toBeGreaterThan(
    0.4,
  );
  expect(
    await page.evaluate(() =>
      Math.hypot(window.__test.game.hero.vx, window.__test.game.hero.vy),
    ),
  ).toBeGreaterThan(100);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [touches[1]],
  });
  await page.waitForTimeout(80);
  expect(await page.evaluate(() => window.__test.game.stats.shots)).toBe(1);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await page.setViewportSize({ width: 812, height: 375 });
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => window.__test.renderer.portrait)).toBe(
    false,
  );
  expect(await page.evaluate(() => window.__test.input.joy)).toEqual({
    x: 0,
    y: 0,
  });
  const fits = await page.evaluate(() => {
    const r = window.__test.renderer;
    return [r.point(0, 0), r.point(1000, 620)].every(
      (p) => p.x >= 0 && p.x <= innerWidth && p.y >= 0 && p.y <= innerHeight,
    );
  });
  expect(fits).toBe(true);
});
