import { test, expect } from "@playwright/test";
test("menu, match, input, pause and return work without resource errors", async ({
  page,
  browserName,
}, info) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
  });
  await page.goto("?test");
  await expect(page.locator("#quick")).toBeEnabled();
  await expect(page.locator("h1")).toContainText("GLORIA");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: `test-results/${info.project.name}-menu.png`,
    fullPage: true,
  });
  await page.locator("#how").click();
  await expect(
    page.getByRole("heading", { name: "Make your move." }),
  ).toBeVisible();
  await page.locator("#help-close").click();
  await page.locator("#training").click();
  await expect(page.locator("#menu")).toBeHidden();
  await page.waitForFunction(() => window.__test.game.state === "playing");
  const before = await page.evaluate(() => ({
    x: window.__test.game.hero.x,
    y: window.__test.game.hero.y,
  }));
  if (info.project.use.hasTouch && browserName === "chromium") {
    const box = await page.locator("#joystick").boundingBox();
    const cx = box.x + box.width / 2,
      cy = box.y + box.height / 2;
    const session = await page.context().newCDPSession(page);
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: cx + 30, y: cy, id: 1 }],
    });
    await page.waitForTimeout(450);
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  } else {
    await page.keyboard.down("ArrowRight");
    await page.waitForTimeout(450);
    await page.keyboard.up("ArrowRight");
  }
  const after = await page.evaluate(() => ({
    x: window.__test.game.hero.x,
    y: window.__test.game.hero.y,
  }));
  expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeGreaterThan(
    35,
  );
  await page.screenshot({
    path: `test-results/${info.project.name}-match.png`,
  });
  await page.locator("#pause").click();
  await expect(
    page.getByRole("heading", { name: "Match paused." }),
  ).toBeVisible();
  const t = await page.evaluate(() => window.__test.game.elapsed);
  await page.waitForTimeout(150);
  expect(await page.evaluate(() => window.__test.game.elapsed)).toBe(t);
  await page.locator("#resume").click();
  await expect(page.locator("#modal")).toBeHidden();
  await page.locator("#pause").click();
  await page.locator("#leave").click();
  await expect(page.locator("#menu")).toBeVisible();
  expect(errors).toEqual([]);
});
