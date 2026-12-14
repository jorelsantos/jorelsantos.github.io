import { spawnSync } from "node:child_process";
import { chromium } from "@playwright/test";

var FOAM = [230, 255, 246];
var MID = [11, 92, 181];
var DARK = [6, 47, 102];

function dot(ax, ay, az, bx, by, bz) {
  return ax * bx + ay * by + az * bz;
}

function quantize(raw, levels, alevels) {
  var out = Buffer.alloc(raw.length);
  var mdx = MID[0] - FOAM[0];
  var mdy = MID[1] - FOAM[1];
  var mdz = MID[2] - FOAM[2];
  var ddx = DARK[0] - FOAM[0];
  var ddy = DARK[1] - FOAM[1];
  var ddz = DARK[2] - FOAM[2];
  var md = dot(mdx, mdy, mdz, mdx, mdy, mdz);
  var dd = dot(ddx, ddy, ddz, ddx, ddy, ddz);
  var i = 0;
  while (i < raw.length) {
    var r = raw[i] - FOAM[0];
    var g = raw[i + 1] - FOAM[1];
    var b = raw[i + 2] - FOAM[2];
    var tm = Math.min(1, Math.max(0, dot(r, g, b, mdx, mdy, mdz) / md));
    var td = Math.min(1, Math.max(0, dot(r, g, b, ddx, ddy, ddz) / dd));
    var emx = FOAM[0] + mdx * tm - raw[i];
    var emy = FOAM[1] + mdy * tm - raw[i + 1];
    var emz = FOAM[2] + mdz * tm - raw[i + 2];
    var edx = FOAM[0] + ddx * td - raw[i];
    var edy = FOAM[1] + ddy * td - raw[i + 1];
    var edz = FOAM[2] + ddz * td - raw[i + 2];
    var useDark = edx * edx + edy * edy + edz * edz < emx * emx + emy * emy + emz * emz;
    var t = useDark ? td : tm;
    var steps = levels - 1;
    var tq = Math.round(t * steps) / steps;
    var ax = useDark ? ddx : mdx;
    var ay = useDark ? ddy : mdy;
    var az = useDark ? ddz : mdz;
    out[i] = Math.round(FOAM[0] + ax * tq);
    out[i + 1] = Math.round(FOAM[1] + ay * tq);
    out[i + 2] = Math.round(FOAM[2] + az * tq);
    var asteps = alevels - 1;
    out[i + 3] = Math.round(Math.round(raw[i + 3] / 255 * asteps) / asteps * 255);
    i += 4;
  }
  return out;
}

function encode(raw, w, h, out) {
  var result = spawnSync("ffmpeg", [
    "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", w + "x" + h,
    "-i", "pipe:0", "-c:v", "libwebp", "-lossless", "1", "-compression_level", "6", out
  ], { input: raw });
  if (result.status !== 0) {
    console.error(String(result.stderr));
    process.exit(1);
  }
}

var jobs = [
  {
    out: "assets/hero/poster.webp",
    viewport: { width: 1440, height: 900 },
    levels: 4,
    alevels: 8,
    limit: 150 * 1024
  },
  {
    out: "assets/hero/poster-phone.webp",
    viewport: { width: 390, height: 844 },
    levels: 8,
    alevels: 8,
    limit: 80 * 1024
  }
];

var browser = await chromium.launch();
var job = 0;
while (job < jobs.length) {
  var item = jobs[job];
  var page = await browser.newPage({ viewport: item.viewport, deviceScaleFactor: 1 });
  await page.goto("http://127.0.0.1:4173/?manual=1", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(function () {
    return window.HERO && window.HERO.ready;
  });
  var shot = await page.evaluate(function () {
    window.HERO.frame(0);
    var canvas = document.querySelector(".hero-gl");
    return { w: canvas.width, h: canvas.height, pix: window.HERO.pixels() };
  });
  var raw = Buffer.from(shot.pix.b64, "base64");
  if (raw.length !== shot.w * shot.h * 4) {
    console.error("bad pixel buffer");
    process.exit(1);
  }
  var snapped = quantize(raw, item.levels, item.alevels);
  encode(snapped, shot.w, shot.h, item.out);
  var size = Number(spawnSync("stat", ["-c", "%s", item.out], { encoding: "utf8" }).stdout.trim());
  console.log(item.out, shot.w + "x" + shot.h, "bytes", size, "limit", item.limit);
  if (size >= item.limit) process.exit(1);
  await page.close();
  job += 1;
}
await browser.close();
