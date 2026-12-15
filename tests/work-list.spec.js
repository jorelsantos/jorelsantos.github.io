import { test, expect } from "@playwright/test";

async function settle(page) {
  await page.evaluate(function () {
    return document.fonts.ready;
  });
  await page.evaluate(function () {
    return new Promise(function (resolve) {
      requestAnimationFrame(function () {
        requestAnimationFrame(resolve);
      });
    });
  });
}

async function listBox(page) {
  return page.locator("#work-list").evaluate(function (el) {
    var style = getComputedStyle(el);
    var rect = el.getBoundingClientRect();
    return {
      minHeight: parseFloat(style.minHeight),
      height: rect.height,
      children: el.children.length,
      text: el.textContent,
    };
  });
}

test("work list preloads data and keeps its height", async function ({ page, browserName }) {
  await page.addInitScript(function () {
    window.__cls = 0;
    try {
      new PerformanceObserver(function (list) {
        list.getEntries().forEach(function (entry) {
          if (!entry.hadRecentInput) window.__cls += entry.value;
        });
      }).observe({ type: "layout-shift", buffered: true });
    } catch {
      window.__cls = null;
    }
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await settle(page);

  var preload = page.locator('link[rel="preload"][href="data/works.json"]');
  await expect(preload).toHaveCount(1);
  await expect(preload).toHaveAttribute("as", "fetch");
  var crossorigin = await preload.getAttribute("crossorigin");
  expect(crossorigin === "" || crossorigin === "anonymous").toBe(true);

  var file = await page.request.get("/data/works.json");
  expect(file.status()).toBe(200);
  var body = await file.json();
  expect(body.entries).toHaveLength(4);

  await page.waitForSelector("#work-list .card");
  var desktop = await listBox(page);
  expect(desktop.children).toBeGreaterThanOrEqual(4);
  expect(desktop.minHeight).toBeGreaterThan(0);
  expect(Math.abs(desktop.height - desktop.minHeight)).toBeLessThan(8);

  if (browserName === "chromium") {
    var desktopCls = await page.evaluate(function () {
      return window.__cls;
    });
    expect(desktopCls).toBeLessThan(0.05);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await settle(page);
  await page.waitForSelector("#work-list .card");
  var phone = await listBox(page);
  expect(phone.children).toBeGreaterThanOrEqual(4);
  expect(phone.minHeight).toBeGreaterThan(0);
  expect(Math.abs(phone.height - phone.minHeight)).toBeLessThan(8);

  if (browserName === "chromium") {
    var phoneCls = await page.evaluate(function () {
      return window.__cls;
    });
    expect(phoneCls).toBeLessThan(0.05);
  }
});
