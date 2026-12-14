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

  var desktop = await listBox(page);
  expect(desktop.children).toBe(0);
  expect(desktop.text).toBe("");
  expect(desktop.minHeight).toBe(880);
  expect(Math.abs(desktop.height - 880)).toBeLessThan(1);

  if (browserName === "chromium") {
    var desktopCls = await page.evaluate(function () {
      return window.__cls;
    });
    expect(desktopCls).toBeLessThan(0.05);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await settle(page);
  var phone = await listBox(page);
  expect(phone.children).toBe(0);
  expect(phone.text).toBe("");
  expect(phone.minHeight).toBe(1010);
  expect(Math.abs(phone.height - 1010)).toBeLessThan(1);

  if (browserName === "chromium") {
    var phoneCls = await page.evaluate(function () {
      return window.__cls;
    });
    expect(phoneCls).toBeLessThan(0.05);
  }
});
