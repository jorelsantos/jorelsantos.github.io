import { test, expect } from "@playwright/test";

const HEADLINE = "I build practical AI\nthat pushes creative\nminds forward.";
const WORK_TITLE = "Selected Work";

async function ready(page, path = "/") {
  await page.goto(path);
  await page.waitForFunction(() => window.__protoReady && window.__protoReady());
  await page.addStyleTag({ content: "html { scroll-behavior: auto !important; }" });
  await page.evaluate(() => document.fonts.ready);
}

async function headingText(page) {
  return page.evaluate(() => ({
    h1: document.querySelector("h1").innerText,
    work: document.querySelector("#work-title").innerText,
    breaks: document.querySelectorAll("h1 > br").length,
  }));
}

async function stageScale(page) {
  return page.locator(".stage").evaluate((el) => {
    const transform = getComputedStyle(el).transform;
    return transform === "none" ? 1 : new DOMMatrix(transform).a;
  });
}

async function wordLift(page, word) {
  return page.evaluate((text) => {
    const el = [...document.querySelectorAll("h1 > span")].find((node) => node.textContent === text);
    if (!el) return 0;
    const transform = getComputedStyle(el).transform;
    return transform === "none" ? 0 : -new DOMMatrix(transform).f;
  }, word);
}

test.describe("desktop input", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("headings stay intact and the demo pointer stays hidden", async ({ page }) => {
    await ready(page);
    expect(await headingText(page)).toEqual({ h1: HEADLINE, work: WORK_TITLE, breaks: 2 });
    await expect(page.locator("body > div[aria-hidden='true']")).toHaveCount(0);
    expect(await page.evaluate(() => window.__showDemoPointer)).toBe(false);
  });

  test("Scrolling leaves the skyline untransformed", async ({ page }) => {
    await ready(page);
    expect(await stageScale(page)).toBe(1);
    await page.mouse.move(720, 450);
    await page.mouse.wheel(0, 280);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(280);
    expect(await stageScale(page)).toBe(1);
    expect(await page.locator(".stage").evaluate((el) => getComputedStyle(el).transform)).toBe("none");
    await page.mouse.wheel(0, -280);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    expect(await stageScale(page)).toBe(1);
    await page.locator("body").click({ position: { x: 20, y: 20 } });
    await page.keyboard.press("PageDown");
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    expect(await stageScale(page)).toBe(1);
    expect(await page.locator(".stage").evaluate((el) => getComputedStyle(el).transform)).toBe("none");
    await page.keyboard.press("Home");
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    expect(await stageScale(page)).toBe(1);
    expect(await headingText(page)).toEqual({ h1: HEADLINE, work: WORK_TITLE, breaks: 2 });
  });

  test("Reading Curve lifts the nearest word on mouse move and settles", async ({ page }) => {
    await ready(page);
    const word = page.locator("h1 > span", { hasText: "practical" });
    const box = await word.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect.poll(() => wordLift(page, "practical")).toBeGreaterThan(1);
    expect(await word.evaluate((el) => el.style.color.includes("--light"))).toBeTruthy();
    const lifts = await page.locator("h1 > span").evaluateAll((nodes) =>
      nodes.map((el) => {
        const transform = getComputedStyle(el).transform;
        return transform === "none" ? 0 : -new DOMMatrix(transform).f;
      })
    );
    expect(Math.max(...lifts)).toBe(lifts[await page.locator("h1 > span").evaluateAll(
      (nodes) => nodes.findIndex((el) => el.textContent === "practical")
    )]);
    await page.mouse.move(12, 90);
    await expect.poll(() => wordLift(page, "practical")).toBe(0);
    expect(await headingText(page)).toEqual({ h1: HEADLINE, work: WORK_TITLE, breaks: 2 });
  });

  test("Reading Curve lifts the last word when View my work is focused", async ({ page }) => {
    await ready(page);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(page.locator(".intro .pill")).toBeFocused();
    await expect.poll(() => wordLift(page, "forward.")).toBeGreaterThan(0.5);
    await page.keyboard.press("Tab");
    await expect.poll(() => wordLift(page, "forward.")).toBe(0);
  });

  test("Category Ink preview does not filter, then click and Enter still filter", async ({ page }) => {
    await ready(page);
    const products = page.getByRole("tab", { name: "Products" });
    await products.scrollIntoViewIfNeeded();
    await products.hover();
    await expect.poll(() =>
      page.locator("#work-title > span").last().evaluate((el) => el.style.color.includes("--gold"))
    ).toBeTruthy();
    await expect(page.locator(".work-lists .card:visible")).toHaveCount(7);

    await page.mouse.move(12, 90);
    await page.getByRole("tab", { name: "All" }).click();
    await page.mouse.move(12, 90);
    await page.locator("body").click({ position: { x: 8, y: 8 } });
    for (let i = 0; i < 24; i++) {
      if (await page.getByRole("tab", { name: "All" }).evaluate((el) => el === document.activeElement)) break;
      await page.keyboard.press("Tab");
    }
    await expect(page.getByRole("tab", { name: "All" })).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(products).toBeFocused();
    await expect.poll(() =>
      page.locator("#work-title > span").last().evaluate((el) => el.style.color.includes("--gold"))
    ).toBeTruthy();
    await expect(page.locator(".work-lists .card:visible")).toHaveCount(7);

    await products.click();
    await expect(page.locator(".work-lists .card:visible")).toHaveCount(3);
    await expect(page.locator(".featured .card:visible h3")).toHaveText(["SOS:BIO (Data TA)"]);
    await expect(page.locator(".additional .card:visible h3")).toHaveText(["Spiffy", "Vinland"]);

    await page.getByRole("tab", { name: "All" }).click();
    await page.getByRole("tab", { name: "Experiments" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(".work-lists .card:visible")).toHaveCount(3);
    await expect(page.locator(".featured .card:visible h3")).toHaveText(["MISO ML Forecast"]);
    await expect(page.locator(".additional .card:visible h3")).toHaveText(["Know Ball", "Noiseful"]);
    expect(await headingText(page)).toEqual({ h1: HEADLINE, work: WORK_TITLE, breaks: 2 });
  });

  test("isolation query runs one effect and off matches a still page", async ({ page }) => {
    await ready(page, "/?interaction=reading-curve");
    await expect(page.locator("#work-title > span")).toHaveCount(0);
    await page.mouse.wheel(0, 280);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(280);
    expect(await stageScale(page)).toBe(1);
    const word = page.locator("h1 > span", { hasText: "creative" });
    const box = await word.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect.poll(() => wordLift(page, "creative")).toBeGreaterThan(1);

    await ready(page, "/?interaction=category-ink");
    await expect(page.locator("h1 > span")).toHaveCount(0);
    await page.mouse.wheel(0, 280);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(280);
    expect(await stageScale(page)).toBe(1);
    const products = page.getByRole("tab", { name: "Products" });
    await products.scrollIntoViewIfNeeded();
    await products.hover();
    await expect.poll(() =>
      page.locator("#work-title > span").last().evaluate((el) => el.style.color.includes("--gold"))
    ).toBeTruthy();

    await ready(page, "/?interaction=off");
    await expect(page.locator("h1 > span")).toHaveCount(0);
    await page.mouse.wheel(0, 280);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(280);
    expect(await stageScale(page)).toBe(1);
    await page.locator("h1").hover();
    expect(await page.locator("h1").evaluate((el) => getComputedStyle(el).transform)).toBe("none");
  });
});

test.describe("reduced motion", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("clears the two interactions and keeps filters usable", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await ready(page);
    await page.mouse.move(720, 450);
    await page.mouse.wheel(0, 280);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(280);
    expect(await stageScale(page)).toBe(1);

    await page.evaluate(() => scrollTo(0, 0));
    const word = page.locator("h1 > span", { hasText: "practical" });
    if (await word.count()) {
      const box = await word.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForTimeout(120);
      expect(await wordLift(page, "practical")).toBe(0);
    }

    const products = page.getByRole("tab", { name: "Products" });
    await products.scrollIntoViewIfNeeded();
    await products.hover();
    await page.waitForTimeout(120);
    expect(await page.locator("#work-title > span").last().evaluate((el) => el.style.color)).toBe("");
    await page.getByRole("tab", { name: "Products" }).click();
    await expect(page.locator(".work-lists .card:visible")).toHaveCount(3);
    expect(await headingText(page)).toEqual({ h1: HEADLINE, work: WORK_TITLE, breaks: 2 });
  });
});

test.describe("touch", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("Reading Curve and Category Ink respond to tap, and filters still work", async ({ page }) => {
    await ready(page);
    const word = page.locator("h1 > span", { hasText: "practical" });
    await word.tap();
    await expect.poll(() => wordLift(page, "practical")).toBeGreaterThan(1);
    await expect.poll(() => wordLift(page, "practical")).toBe(0);

    await page.locator(".filters").scrollIntoViewIfNeeded();
    const products = page.getByRole("tab", { name: "Products" });
    await products.tap();
    await expect(page.locator(".work-lists .card:visible")).toHaveCount(3);
    await expect(page.locator(".featured .card:visible h3")).toHaveText(["SOS:BIO (Data TA)"]);
    await expect(page.locator(".additional .card:visible h3")).toHaveText(["Spiffy", "Vinland"]);
    expect(await headingText(page)).toEqual({ h1: HEADLINE, work: WORK_TITLE, breaks: 2 });
  });

  test("a swipe scroll leaves the skyline untransformed", async ({ page }) => {
    await ready(page);
    expect(await stageScale(page)).toBe(1);
    await page.mouse.wheel(0, 240);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(240);
    expect(await stageScale(page)).toBe(1);
    expect(await page.locator(".stage").evaluate((el) => getComputedStyle(el).transform)).toBe("none");
  });
});
