import { test, expect } from "@playwright/test";
import { decodePng } from "../tools/rgba.mjs";

async function ready(page) {
  await page.waitForFunction(function () {
    return window.HERO && window.HERO.ready;
  });
}

function glyphDiff(before, after, mask) {
  var a = decodePng(before);
  var b = decodePng(after);
  var m = decodePng(mask);
  if (a.w !== b.w || a.h !== b.h || a.w !== m.w || a.h !== m.h) return 999;
  var sum = 0;
  var n = 0;
  var i = 0;
  while (i < a.data.length) {
    var lum = 0.2126 * m.data[i] + 0.7152 * m.data[i + 1] + 0.0722 * m.data[i + 2];
    if (lum < 80) {
      sum += Math.abs(a.data[i] - b.data[i]);
      sum += Math.abs(a.data[i + 1] - b.data[i + 1]);
      sum += Math.abs(a.data[i + 2] - b.data[i + 2]);
      n += 3;
    }
    i += 4;
  }
  return n === 0 ? 999 : sum / n;
}

function watchErrors(page) {
  var errors = [];
  page.on("pageerror", function (err) {
    errors.push(String(err));
  });
  page.on("console", function (msg) {
    if (msg.type() === "error") errors.push(msg.text());
  });
  return errors;
}

function pointAndDraw(page, point) {
  return page.evaluate(function (p) {
    var hero = document.querySelector(".hero");
    var rect = hero.getBoundingClientRect();
    hero.dispatchEvent(new PointerEvent("pointermove", {
      bubbles: true,
      clientX: rect.left + p.x,
      clientY: rect.top + p.y,
      pointerType: "mouse"
    }));
    window.HERO.frame(0);
  }, point);
}

async function inkDistance(page, x, y) {
  return page.evaluate(function (point) {
    var canvas = document.querySelector(".hero-gl");
    var gl = window.HERO.gl();
    var rect = canvas.getBoundingClientRect();
    var px = Math.round((point.x - rect.left) * canvas.width / rect.width);
    var py = Math.round((point.y - rect.top) * canvas.height / rect.height);
    var gy = canvas.height - 1 - py;
    var pix = new Uint8Array(64);
    gl.readPixels(Math.max(0, px - 2), Math.max(0, gy - 2), 4, 4, gl.RGBA, gl.UNSIGNED_BYTE, pix);
    var foam = [230, 255, 246];
    var mid = [11, 92, 181];
    var dark = [6, 47, 102];
    function seg(r, g, b, a, c) {
      var abx = c[0] - a[0];
      var aby = c[1] - a[1];
      var abz = c[2] - a[2];
      var den = abx * abx + aby * aby + abz * abz;
      var t = ((r - a[0]) * abx + (g - a[1]) * aby + (b - a[2]) * abz) / den;
      if (t < 0) t = 0;
      if (t > 1) t = 1;
      var dx = a[0] + abx * t - r;
      var dy = a[1] + aby * t - g;
      var dz = a[2] + abz * t - b;
      return Math.sqrt(dx * dx + dy * dy + dz * dz);
    }
    var sum = 0;
    var n = 0;
    var i = 0;
    while (i < 16) {
      var o = i * 4;
      var dm = seg(pix[o], pix[o + 1], pix[o + 2], foam, mid);
      var dd = seg(pix[o], pix[o + 1], pix[o + 2], foam, dark);
      sum += dm < dd ? dm : dd;
      n += 1;
      i += 1;
    }
    return sum / n;
  }, { x: x, y: y });
}

test("mouse reveal follows and the name and blurb stay put", async function ({ page }) {
  var errors = watchErrors(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?manual=1");
  await ready(page);
  await page.waitForFunction(function () {
    var anim = document.querySelector(".hero-name-ink").getAnimations()[0];
    return !anim || anim.playState === "finished";
  });
  var nameBefore = await page.locator(".hero-name-ink").screenshot();
  var blurbBefore = await page.locator(".hero-blurb").screenshot();
  var hero = await page.locator(".hero").boundingBox();
  var right = { x: hero.width - 220, y: hero.height - 140 };
  var left = { x: hero.width * 0.55, y: hero.height - 140 };
  var boot = await page.evaluate(function () {
    window.HERO.frame(0);
    return { gl: !!window.HERO.gl(), reason: window.HERO.reason, status: window.HERO.status() };
  });
  expect(boot.gl, boot.reason + " " + boot.status).toBe(true);
  var far = await inkDistance(page, hero.x + 80, hero.y + 40);
  await page.locator(".hero").hover({ position: right });
  await pointAndDraw(page, right);
  var near = await inkDistance(page, hero.x + right.x, hero.y + right.y);
  expect(near).toBeGreaterThan(40);
  expect(far).toBeLessThan(35);
  await page.locator(".hero").hover({ position: left });
  await pointAndDraw(page, left);
  var moved = await inkDistance(page, hero.x + left.x, hero.y + left.y);
  var leftInk = await inkDistance(page, hero.x + right.x, hero.y + right.y);
  expect(moved).toBeGreaterThan(40);
  expect(leftInk).toBeLessThan(35);
  var nameAfter = await page.locator(".hero-name-ink").screenshot();
  var blurbAfter = await page.locator(".hero-blurb").screenshot();
  await page.addStyleTag({
    content: [
      ".hero-name-ink, .hero-blurb {",
      "  background: #fff !important;",
      "  background-image: none !important;",
      "  -webkit-background-clip: border-box !important;",
      "  background-clip: border-box !important;",
      "  color: #000 !important;",
      "  -webkit-text-fill-color: #000 !important;",
      "  animation: none !important;",
      "  text-shadow: none !important;",
      "}"
    ].join("\n")
  });
  var nameMask = await page.locator(".hero-name-ink").screenshot();
  var blurbMask = await page.locator(".hero-blurb").screenshot();
  expect(glyphDiff(nameBefore, nameAfter, nameMask)).toBeLessThan(3);
  expect(glyphDiff(blurbBefore, blurbAfter, blurbMask)).toBeLessThan(3);
  expect(errors).toEqual([]);
});

test("touch drag reveals color without scrolling, and the strip still scrolls", async function ({ page, browserName }) {
  test.skip(browserName !== "chromium", "trusted touch drags use CDP");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await ready(page);
  await page.waitForFunction(function () {
    return window.HERO.status() === "live" || window.HERO.reason === "slow";
  });
  var hero = await page.locator(".hero").boundingBox();
  var client = await page.context().newCDPSession(page);
  var x = hero.x + hero.width * 0.5;
  var y0 = hero.y + hero.height * 0.55;
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: x, y: y0, id: 1 }]
  });
  await client.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: x - 40, y: y0 - 30, id: 1 }]
  });
  await page.evaluate(function () {
    window.HERO.frame(0);
  });
  var near = await inkDistance(page, x - 40, y0 - 30);
  var scroll = await page.evaluate(function () {
    return window.scrollY;
  });
  expect(near).toBeGreaterThan(40);
  expect(scroll).toBe(0);
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  var intro = await page.locator(".intro").boundingBox();
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: intro.x + 40, y: intro.y + 20, id: 1 }]
  });
  await client.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: intro.x + 40, y: intro.y - 180, id: 1 }]
  });
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForTimeout(200);
  var after = await page.evaluate(function () {
    return window.scrollY;
  });
  expect(after).toBeGreaterThan(20);
  await client.detach();
});

test("the cue scrolls to the work list", async function ({ page }) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await ready(page);
  await page.locator(".cue").click();
  await expect(page.locator("#work")).toBeInViewport();
});

test("nogl shows the halftone poster and no error text", async function ({ page }) {
  var errors = watchErrors(page);
  await page.goto("/?nogl=1");
  await ready(page);
  var state = await page.evaluate(function () {
    return {
      status: window.HERO.status(),
      reason: window.HERO.reason,
      live: document.querySelector(".hero").classList.contains("is-live")
    };
  });
  expect(state.status).toBe("poster");
  expect(state.reason).toBe("nogl");
  expect(state.live).toBe(false);
  await expect(page.locator(".hero-still img")).toBeVisible();
  var text = await page.locator("body").innerText();
  expect(text.toLowerCase()).not.toContain("webgl");
  expect(text.toLowerCase()).not.toContain("error");
  expect(errors).toEqual([]);
});

test("context loss returns the poster", async function ({ page }) {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await ready(page);
  await page.waitForFunction(function () {
    return window.HERO.status() === "live";
  });
  await page.evaluate(function () {
    var ext = window.HERO.gl().getExtension("WEBGL_lose_context");
    ext.loseContext();
  });
  await page.waitForFunction(function () {
    return window.HERO.status() === "poster" && window.HERO.reason === "context";
  });
  await expect(page.locator(".hero")).not.toHaveClass(/is-live/);
  await expect(page.locator(".hero-still img")).toBeVisible();
});

test("reduced motion is a still poster with no sweep", async function ({ page }) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await ready(page);
  var state = await page.evaluate(function () {
    var ink = document.querySelector(".hero-name-ink");
    return {
      status: window.HERO.status(),
      reason: window.HERO.reason,
      frames: window.HERO.frames(),
      animation: getComputedStyle(ink).animationName,
      live: document.querySelector(".hero").classList.contains("is-live")
    };
  });
  expect(state.status).toBe("poster");
  expect(state.reason).toBe("reduced");
  expect(state.frames).toBe(0);
  expect(state.animation).toBe("none");
  expect(state.live).toBe(false);
  await page.waitForTimeout(300);
  var frames = await page.evaluate(function () {
    return window.HERO.frames();
  });
  expect(frames).toBe(0);
});

test("the loop stops when the tab is hidden and when the hero leaves", async function ({ page }) {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await ready(page);
  await page.waitForFunction(function () {
    return window.HERO.status() === "live";
  });
  var before = await page.evaluate(function () {
    return window.HERO.frames();
  });
  await page.waitForTimeout(250);
  var during = await page.evaluate(function () {
    return window.HERO.frames();
  });
  expect(during).toBeGreaterThan(before);
  var hidden = await page.evaluate(function () {
    Object.defineProperty(Document.prototype, "hidden", {
      configurable: true,
      get: function () { return true; }
    });
    document.dispatchEvent(new Event("visibilitychange"));
    return document.hidden;
  });
  expect(hidden).toBe(true);
  await page.waitForFunction(function () {
    return window.HERO.status() === "paused";
  });
  var paused = await page.evaluate(function () {
    return window.HERO.frames();
  });
  await page.waitForTimeout(300);
  var still = await page.evaluate(function () {
    return window.HERO.frames();
  });
  expect(still).toBe(paused);
  await page.evaluate(function () {
    Object.defineProperty(Document.prototype, "hidden", {
      configurable: true,
      get: function () { return false; }
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.locator("#photography").scrollIntoViewIfNeeded();
  await page.waitForFunction(function () {
    return window.HERO.status() === "paused";
  });
  var off = await page.evaluate(function () {
    return window.HERO.frames();
  });
  await page.waitForTimeout(300);
  var off2 = await page.evaluate(function () {
    return window.HERO.frames();
  });
  expect(off2).toBe(off);
});

test("the name sweep runs once for about 1.2 seconds", async function ({ page }) {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await ready(page);
  var started = await page.locator(".hero-name-ink").evaluate(function (el) {
    var anim = el.getAnimations()[0];
    var timing = anim.effect.getTiming();
    return {
      duration: timing.duration,
      iterations: timing.iterations,
      state: anim.playState
    };
  });
  expect(started.duration).toBe(1200);
  expect(started.iterations).toBe(1);
  expect(started.state === "running" || started.state === "finished").toBe(true);
  await page.waitForTimeout(1500);
  var done = await page.locator(".hero-name-ink").evaluate(function (el) {
    var anim = el.getAnimations()[0];
    return { state: anim.playState, time: anim.currentTime };
  });
  expect(done.state).toBe("finished");
  expect(done.time).toBeGreaterThanOrEqual(1200);
  await page.waitForTimeout(600);
  var later = await page.locator(".hero-name-ink").evaluate(function (el) {
    var anim = el.getAnimations()[0];
    return { state: anim.playState, time: anim.currentTime, n: el.getAnimations().length };
  });
  expect(later.n).toBe(1);
  expect(later.state).toBe("finished");
  expect(later.time).toBe(done.time);
});

function fadeReport(page) {
  return page.evaluate(function () {
    window.HERO.frame(0);
    var hero = document.querySelector(".hero").getBoundingClientRect();
    var cue = document.querySelector(".cue").getBoundingClientRect();
    var profile = window.HERO.profile();
    var bandPx = hero.height / profile.bands.length;
    var cueBand = Math.floor((cue.bottom - hero.top) / bandPx);
    var above = Math.max(0, cueBand - 1);
    var first = 0;
    while (first < profile.bands.length && profile.bands[first] > 0.9) first += 1;
    return {
      fade: window.HERO.fade,
      attr: document.querySelector(".hero").getAttribute("data-fade"),
      top: profile.top,
      bottom: profile.bottom,
      maxStep: profile.maxStep,
      mid: profile.bands[Math.floor(profile.bands.length * 0.5)],
      above: profile.bands[above],
      cueBand: cueBand,
      first: first
    };
  });
}

test("the hero stays solid down to the cue, then dissolves", async function ({ page }) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?manual=1");
  await ready(page);
  var desk = await fadeReport(page);
  expect(desk.fade).toBe("a");
  expect(desk.attr).toBe("a");
  expect(desk.top).toBeGreaterThan(0.95);
  expect(desk.mid).toBeGreaterThan(0.95);
  expect(desk.above).toBeGreaterThan(0.95);
  expect(desk.bottom).toBeLessThan(0.08);
  expect(desk.maxStep).toBeLessThan(0.4);
  expect(desk.first).toBeGreaterThanOrEqual(desk.cueBand - 1);
  expect(desk.first).toBeLessThan(desk.cueBand + 6);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?manual=1");
  await ready(page);
  var phone = await fadeReport(page);
  expect(phone.above).toBeGreaterThan(0.95);
  expect(phone.bottom).toBeLessThan(0.08);
  expect(phone.maxStep).toBeLessThan(0.4);
  expect(phone.first).toBeGreaterThanOrEqual(phone.cueBand - 1);
  expect(phone.first).toBeLessThan(phone.cueBand + 6);
});

test("fade b is a smooth gradient under the cue", async function ({ page }) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?manual=1&fade=b");
  await ready(page);
  var desk = await fadeReport(page);
  expect(desk.fade).toBe("b");
  expect(desk.attr).toBe("b");
  expect(desk.top).toBeGreaterThan(0.95);
  expect(desk.mid).toBeGreaterThan(0.95);
  expect(desk.above).toBeGreaterThan(0.95);
  expect(desk.bottom).toBeLessThan(0.08);
  expect(desk.maxStep).toBeLessThan(0.25);
  expect(desk.first).toBeGreaterThanOrEqual(desk.cueBand - 1);
  expect(desk.first).toBeLessThan(desk.cueBand + 6);
});

test("a slow device keeps the poster", async function ({ page }) {
  test.setTimeout(20000);
  await page.setViewportSize({ width: 1100, height: 700 });
  await page.goto("/?slow=1");
  await page.waitForFunction(function () {
    return window.HERO && window.HERO.ready && window.HERO.reason === "slow";
  }, null, { timeout: 15000 });
  var state = await page.evaluate(function () {
    return {
      status: window.HERO.status(),
      live: document.querySelector(".hero").classList.contains("is-live")
    };
  });
  expect(state.status).toBe("poster");
  expect(state.live).toBe(false);
});

test("no horizontal scroll at 360px", async function ({ page }) {
  var errors = watchErrors(page);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await ready(page);
  var overflow = await page.evaluate(function () {
    return document.documentElement.scrollWidth - document.documentElement.clientWidth;
  });
  expect(overflow).toBeLessThanOrEqual(1);
  expect(errors).toEqual([]);
});

test.describe("javascript off", function () {
  test.use({ javaScriptEnabled: false });

  test("the halftone poster is the first paint", async function ({ page }) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    var img = page.locator(".hero-still img");
    await expect(img).toBeVisible();
    var src = await img.getAttribute("src");
    expect(src).toBe("assets/hero/poster.webp");
    await expect(page.locator(".hero")).not.toHaveClass(/is-live/);
    var text = await page.locator("body").innerText();
    expect(text).toContain("Jor-El Santos");
    expect(text.toLowerCase()).not.toContain("error");
  });
});
