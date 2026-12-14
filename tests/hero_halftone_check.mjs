import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import { readRgba, compositeNavy, colorfulness, paletteShare, dotScores } from "../tools/rgba.mjs";

var PORT = 4174;
var CLOSE = 30;
var failed = false;

function fail(msg) {
  failed = true;
  console.error("FAIL " + msg);
}

function startServer() {
  var child = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], {
    cwd: new URL("..", import.meta.url),
    stdio: "ignore"
  });
  return child;
}

function waitForServer() {
  return new Promise(function (resolve, reject) {
    var tries = 0;
    function ping() {
      fetch("http://127.0.0.1:" + PORT + "/").then(function (res) {
        if (res.ok) resolve();
        else retry();
      }).catch(retry);
    }
    function retry() {
      tries += 1;
      if (tries > 50) reject(new Error("server did not start"));
      else setTimeout(ping, 100);
    }
    ping();
  });
}

function reportStill(label, img) {
  var color = colorfulness(img);
  var share = paletteShare(img, CLOSE);
  var dots = dotScores(img);
  console.log(label + " colorfulness " + color.toFixed(2));
  console.log(label + " palette share (<= " + CLOSE + ") " + share.toFixed(4));
  console.log(label + " dots c2 " + dots.c2.toFixed(3) + " c4 " + dots.c4.toFixed(3) + " c6 " + dots.c6.toFixed(3));
  return { color: color, share: share, dots: dots };
}

function expectHalftone(label, stats, colorStats) {
  if (stats.share < 0.85) fail(label + " palette share " + stats.share.toFixed(3) + " is under 0.85");
  if (stats.share < colorStats.share + 0.35) {
    fail(label + " palette share is not far above the color poster");
  }
  if (!(stats.dots.c4 > 0.15 && stats.dots.c4 > stats.dots.c2)) {
    fail(label + " has no 4px peak along the 45 degree grid");
  }
}

mkdirSync("test-results", { recursive: true });
var server = startServer();
var browser;
try {
  await waitForServer();
  var colorDesk = readRgba("tests/fixtures/color-poster.webp");
  var colorPhone = readRgba("tests/fixtures/color-poster-phone.webp");
  var posterDesk = compositeNavy(readRgba("assets/hero/poster.webp"));
  var posterPhone = compositeNavy(readRgba("assets/hero/poster-phone.webp"));
  console.log("Gate: a halftone frame is pixels within " + CLOSE + " of the Sea Foam to navy-ink lines (share >= 0.85 and at least 0.35 above the color poster) and a period-4 peak along the 45 degree sample (c4 > 0.15 and c4 > c2).");
  console.log("Colorfulness is printed for both. Navy ink is more chromatic than the cliff photograph, so the halftone number is not required to be lower.");
  var colorDeskStats = reportStill("color poster desktop", colorDesk);
  var posterDeskStats = reportStill("halftone poster desktop", posterDesk);
  var colorPhoneStats = reportStill("color poster phone", colorPhone);
  var posterPhoneStats = reportStill("halftone poster phone", posterPhone);
  expectHalftone("poster desktop", posterDeskStats, colorDeskStats);
  expectHalftone("poster phone", posterPhoneStats, colorPhoneStats);
  if (colorDeskStats.dots.c4 > 0.15 && colorDeskStats.dots.c4 > colorDeskStats.dots.c2 && colorDeskStats.share > 0.85) {
    fail("the color poster itself looks like the halftone");
  }

  browser = await chromium.launch();
  var views = [
    { name: "desktop", width: 1440, height: 900, color: colorDeskStats },
    { name: "phone", width: 390, height: 844, color: colorPhoneStats }
  ];
  var v = 0;
  while (v < views.length) {
    var view = views[v];
    var page = await browser.newPage({
      viewport: { width: view.width, height: view.height },
      deviceScaleFactor: 1
    });
    await page.goto("http://127.0.0.1:" + PORT + "/?manual=1", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(function () {
      return window.HERO && window.HERO.ready;
    });
    await page.evaluate(function () {
      document.querySelector(".hero-copy").style.visibility = "hidden";
      document.querySelector(".cue").style.visibility = "hidden";
      var nav = document.querySelector(".hero-nav");
      if (nav) nav.style.visibility = "hidden";
      window.HERO.frame(0);
    });
    var shot = "test-results/halftone-" + view.name + ".png";
    await page.locator(".hero").screenshot({ path: shot });
    var live = reportStill("live " + view.name, readRgba(shot));
    expectHalftone("live " + view.name, live, view.color);

    var motion = await page.evaluate(function () {
      function strip(y, h) {
        var canvas = document.querySelector(".hero-gl");
        var gl = window.HERO.gl();
        var pix = new Uint8Array(canvas.width * h * 4);
        gl.readPixels(0, y, canvas.width, h, gl.RGBA, gl.UNSIGNED_BYTE, pix);
        return pix;
      }
      function mad(a, b) {
        var s = 0;
        var i = 0;
        while (i < a.length) {
          s += Math.abs(a[i] - b[i]);
          i += 1;
        }
        return s / a.length;
      }
      var canvas = document.querySelector(".hero-gl");
      window.HERO.frame(0);
      var sky0 = strip(canvas.height - 70, 40);
      var land0 = strip(30, 40);
      var mid0 = strip(Math.floor(canvas.height * 0.42), 30);
      window.HERO.frame(0.2);
      var sky02 = strip(canvas.height - 70, 40);
      window.HERO.frame(3);
      var sky3 = strip(canvas.height - 70, 40);
      var land3 = strip(30, 40);
      window.HERO.frame(47.9);
      var skyLate = strip(canvas.height - 70, 40);
      window.HERO.frame(0.1);
      var skyEarly = strip(canvas.height - 70, 40);
      window.HERO.frame(48);
      var sky48 = strip(canvas.height - 70, 40);
      var land48 = strip(30, 40);
      var mid48 = strip(Math.floor(canvas.height * 0.42), 30);
      return {
        sky3: mad(sky0, sky3),
        land3: mad(land0, land3),
        step: mad(sky0, sky02),
        seam: mad(skyLate, skyEarly),
        wrap: (mad(sky0, sky48) + mad(land0, land48) + mad(mid0, mid48)) / 3
      };
    });
    console.log(view.name + " cloud sky MAD 3s " + motion.sky3.toFixed(3));
    console.log(view.name + " cloud land MAD 3s " + motion.land3.toFixed(3));
    console.log(view.name + " cloud 0.2s step " + motion.step.toFixed(3) + " wrap seam " + motion.seam.toFixed(3) + " frame 48 vs 0 " + motion.wrap.toFixed(3));
    if (!(motion.sky3 > 4 && motion.land3 < 1.5 && motion.sky3 > motion.land3 * 5)) {
      fail(view.name + " clouds did not move against a still land");
    }
    if (motion.wrap > 1) fail(view.name + " cloud cycle does not repeat at 48s");
    if (motion.seam > motion.step * 4 + 1) fail(view.name + " clouds jump at the cycle seam");
    await page.close();
    v += 1;
  }
} finally {
  if (browser) await browser.close();
  server.kill();
}

if (failed) process.exit(1);
console.log("halftone check passed");
