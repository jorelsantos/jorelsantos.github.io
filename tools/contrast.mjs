import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { decodePng } from "./rgba.mjs";

var PORT = 4175;

function channel(c) {
  var x = c / 255;
  if (x <= 0.04045) return x / 12.92;
  return Math.pow((x + 0.055) / 1.055, 2.4);
}

function lumAt(img, x, y) {
  var o = (y * img.w + x) * 4;
  return 0.2126 * channel(img.data[o]) + 0.7152 * channel(img.data[o + 1]) + 0.0722 * channel(img.data[o + 2]);
}

function contrast(a, b) {
  var hi = a > b ? a : b;
  var lo = a < b ? a : b;
  return (hi + 0.05) / (lo + 0.05);
}

function percentile(values, p) {
  var copy = values.slice().sort(function (a, b) { return a - b; });
  var idx = Math.min(copy.length - 1, Math.max(0, Math.floor((copy.length - 1) * p)));
  return copy[idx];
}

function dilate(mask, w, h) {
  var next = new Uint8Array(mask.length);
  var y = 0;
  while (y < h) {
    var x = 0;
    while (x < w) {
      var i = y * w + x;
      var on = mask[i];
      if (x > 0 && mask[i - 1]) on = 1;
      if (x + 1 < w && mask[i + 1]) on = 1;
      if (y > 0 && mask[i - w]) on = 1;
      if (y + 1 < h && mask[i + w]) on = 1;
      next[i] = on ? 1 : 0;
      x += 1;
    }
    y += 1;
  }
  return next;
}

function ringContrast(color, mask, box) {
  var pad = 8;
  var x0 = Math.max(0, Math.floor(box.x) - pad);
  var y0 = Math.max(0, Math.floor(box.y) - pad);
  var x1 = Math.min(color.w, Math.ceil(box.x + box.width) + pad);
  var y1 = Math.min(color.h, Math.ceil(box.y + box.height) + pad);
  var w = x1 - x0;
  var h = y1 - y0;
  var glyph = new Uint8Array(w * h);
  var y = 0;
  var glyphLum = [];
  while (y < h) {
    var x = 0;
    while (x < w) {
      if (lumAt(mask, x0 + x, y0 + y) < 0.45) {
        glyph[y * w + x] = 1;
        glyphLum.push(lumAt(color, x0 + x, y0 + y));
      }
      x += 1;
    }
    y += 1;
  }
  var d1 = dilate(glyph, w, h);
  var d = d1;
  var n = 0;
  while (n < 3) {
    d = dilate(d, w, h);
    n += 1;
  }
  var fill = percentile(glyphLum, 0.9);
  var ratios = [];
  y = 0;
  while (y < h) {
    var x = 0;
    while (x < w) {
      var i = y * w + x;
      if (d[i] && !d1[i]) ratios.push(contrast(fill, lumAt(color, x0 + x, y0 + y)));
      x += 1;
    }
    y += 1;
  }
  return {
    glyphs: glyphLum.length,
    ring: ratios.length,
    fill: fill,
    p10: ratios.length ? percentile(ratios, 0.1) : 0
  };
}

var FOAM_L = 0.2126 * channel(230) + 0.7152 * channel(255) + 0.0722 * channel(246);

function glyphVsFoam(color, mask, box) {
  var x0 = Math.max(0, Math.floor(box.x));
  var y0 = Math.max(0, Math.floor(box.y));
  var x1 = Math.min(color.w, Math.ceil(box.x + box.width));
  var y1 = Math.min(color.h, Math.ceil(box.y + box.height));
  var ratios = [];
  var y = y0;
  while (y < y1) {
    var x = x0;
    while (x < x1) {
      if (lumAt(mask, x, y) < 0.45) ratios.push(contrast(FOAM_L, lumAt(color, x, y)));
      x += 1;
    }
    y += 1;
  }
  return {
    pixels: ratios.length,
    worst: ratios.length ? percentile(ratios, 0) : 0,
    p10: ratios.length ? percentile(ratios, 0.1) : 0,
    median: ratios.length ? percentile(ratios, 0.5) : 0
  };
}

var MASK = [
  ".hero-name-halo, .hero-stage, .cue, .hero-nav, .bar { visibility: hidden !important; }",
  "html, body, .hero, .panel { background: #fff !important; }",
  ".hero-name-ink, .hero-blurb {",
  "  color: #000 !important;",
  "  text-shadow: none !important;",
  "  -webkit-text-fill-color: #000 !important;",
  "  background: none !important;",
  "  background-image: none !important;",
  "  animation: none !important;",
  "  filter: none !important;",
  "}"
].join("\n");

function startServer() {
  return spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], {
    cwd: new URL("..", import.meta.url),
    stdio: "ignore"
  });
}

async function waitForServer() {
  var tries = 0;
  while (tries < 50) {
    try {
      var res = await fetch("http://127.0.0.1:" + PORT + "/");
      if (res.ok) return;
    } catch (err) {
      void err;
    }
    await new Promise(function (resolve) { setTimeout(resolve, 100); });
    tries += 1;
  }
  throw new Error("server did not start");
}

async function measure(page, label) {
  await page.goto("http://127.0.0.1:" + PORT + "/?manual=1", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(function () {
    return window.HERO && window.HERO.ready && document.fonts.ready;
  });
  await page.evaluate(function () {
    return document.fonts.ready;
  });
  var times = [0, 16, 32];
  var shots = [];
  var t = 0;
  while (t < times.length) {
    await page.evaluate(function (time) {
      window.HERO.frame(time);
      var anim = document.querySelector(".hero-name-ink").getAnimations()[0];
      if (anim) {
        anim.pause();
        anim.currentTime = 1200;
      }
    }, times[t]);
    var colorShot = await page.screenshot();
    var boxes = await page.evaluate(function () {
      function box(sel) {
        var r = document.querySelector(sel).getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height };
      }
      return { name: box(".hero-name-ink"), blurb: box(".hero-blurb") };
    });
    shots.push({ time: times[t], color: decodePng(colorShot), boxes: boxes });
    t += 1;
  }
  await page.addStyleTag({ content: MASK });
  var mask = decodePng(await page.screenshot());
  var nameP10 = 99;
  var blurbP10 = 99;
  var s = 0;
  while (s < shots.length) {
    var shot = shots[s];
    var name = ringContrast(shot.color, mask, shot.boxes.name);
    var blurb = ringContrast(shot.color, mask, shot.boxes.blurb);
    console.log(label + " t=" + shot.time + " name ring p10 " + name.p10.toFixed(2) + " glyphs " + name.glyphs + " ring " + name.ring);
    console.log(label + " t=" + shot.time + " blurb ring p10 " + blurb.p10.toFixed(2) + " glyphs " + blurb.glyphs + " ring " + blurb.ring);
    if (name.p10 < nameP10) nameP10 = name.p10;
    if (blurb.p10 < blurbP10) blurbP10 = blurb.p10;
    s += 1;
  }
  console.log(label + " worst name ring p10 " + nameP10.toFixed(2) + " (large text gate 3)");
  console.log(label + " worst blurb ring p10 " + blurbP10.toFixed(2) + " (large text gate 3, normal text gate 4.5)");

  var rest = glyphVsFoam(shots[0].color, mask, shots[0].boxes.name);
  var blurbFoam = glyphVsFoam(shots[0].color, mask, shots[0].boxes.blurb);
  console.log(label + " name letters vs foam worst " + rest.worst.toFixed(2) + " p10 " + rest.p10.toFixed(2) + " median " + rest.median.toFixed(2));
  console.log(label + " blurb letters vs foam worst " + blurbFoam.worst.toFixed(2) + " p10 " + blurbFoam.p10.toFixed(2) + " median " + blurbFoam.median.toFixed(2));

  await page.goto("http://127.0.0.1:" + PORT + "/?manual=1", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(function () {
    return window.HERO && window.HERO.ready;
  });
  var steps = [0, 200, 400, 600, 800, 1000, 1200];
  var sweepShots = [];
  var step = 0;
  while (step < steps.length) {
    await page.evaluate(function (time) {
      var anim = document.querySelector(".hero-name-ink").getAnimations()[0];
      anim.pause();
      anim.currentTime = time;
    }, steps[step]);
    var frame = decodePng(await page.screenshot());
    var box = await page.evaluate(function () {
      var r = document.querySelector(".hero-name-ink").getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    });
    sweepShots.push({ time: steps[step], color: frame, box: box });
    step += 1;
  }
  await page.addStyleTag({ content: MASK });
  var sweepMask = decodePng(await page.screenshot());
  var worst = 99;
  var worstAt = 0;
  step = 0;
  while (step < sweepShots.length) {
    var item = sweepShots[step];
    var score = glyphVsFoam(item.color, sweepMask, item.box);
    console.log(label + " n1 " + item.time + "ms letter vs foam worst " + score.worst.toFixed(2) + " p10 " + score.p10.toFixed(2) + " pixels " + score.pixels);
    if (score.worst < worst) {
      worst = score.worst;
      worstAt = item.time;
    }
    step += 1;
  }
  console.log(label + " n1 worst " + worst.toFixed(2) + " at " + worstAt + "ms (large text gate 3)");
}

var server = startServer();
var browser;
try {
  await waitForServer();
  browser = await chromium.launch();
  var desk = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await measure(desk, "desktop");
  await desk.close();
  var phone = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await measure(phone, "phone");
  await phone.close();
} finally {
  if (browser) await browser.close();
  server.kill();
}
writeFileSync("/tmp/contrast-done.txt", "ok");
