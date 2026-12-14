import { test, expect } from "@playwright/test";

var TITLE = "Jor-El Santos — Portfolio";
var DESCRIPTION = "Jor-El Santos — Product, data, and applied AI projects.";
var BLURB = "Building fun & useful tools in Research, Ed-Tech, and Health.";

test("skeleton meets the U4 checks", async function ({ page }) {
  var errors = [];
  var fontHosts = [];

  page.on("pageerror", function (err) {
    errors.push(String(err));
  });
  page.on("console", function (msg) {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("request", function (req) {
    var url = req.url();
    if (url.indexOf("fonts.googleapis.com") !== -1 || url.indexOf("fonts.gstatic.com") !== -1) {
      fontHosts.push(url);
    }
  });

  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");

  await expect(page).toHaveTitle(TITLE);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", DESCRIPTION);

  var heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveAccessibleName("Jor-El Santos");
  var nameTag = await heading.evaluate(function (el) {
    return el.tagName;
  });
  expect(nameTag).toBe("H1");
  var nameText = await page.locator(".hero-name-ink").evaluate(function (el) {
    return el.textContent;
  });
  expect(nameText).toBe("Jor-El Santos");

  var blurb = page.locator(".hero-blurb");
  await expect(blurb).toHaveText(BLURB);
  var blurbTag = await blurb.evaluate(function (el) {
    return el.tagName;
  });
  expect(blurbTag).toBe("P");

  await page.keyboard.press("Tab");
  var skip = page.locator(".skip");
  await expect(skip).toBeFocused();
  var ring = await skip.evaluate(function (el) {
    var style = getComputedStyle(el);
    var rect = el.getBoundingClientRect();
    return {
      style: style.outlineStyle,
      width: parseFloat(style.outlineWidth),
      top: rect.top,
      left: rect.left,
      height: rect.height,
    };
  });
  expect(ring.style).not.toBe("none");
  expect(ring.width).toBeGreaterThanOrEqual(2);
  expect(ring.top).toBeGreaterThanOrEqual(0);
  expect(ring.left).toBeGreaterThanOrEqual(0);
  expect(ring.height).toBeGreaterThan(0);

  var overflow = await page.evaluate(function () {
    return {
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    };
  });
  expect(overflow.scroll).toBeLessThanOrEqual(overflow.client);

  expect(fontHosts).toEqual([]);
  expect(errors).toEqual([]);
});
