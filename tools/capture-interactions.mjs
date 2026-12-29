import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = process.argv[2] || join(root, "proof", "interactions");
mkdirSync(outDir, { recursive: true });

const STILLS = {
  "park-view": 2.5,
  "reading-curve": 2.7,
  "category-ink": 1.1,
};

const browser = await chromium.launch();

async function open(size, mode) {
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:4173/?interaction=${mode}`);
  await page.waitForFunction(() => window.__protoReady && window.__protoReady());
  await page.addStyleTag({ content: "html { scroll-behavior: auto !important; }" });
  await page.evaluate(async () => {
    await document.fonts.ready;
    window.__renderFrame(0);
  });
  return page;
}

async function freeze(page, name, time) {
  await page.evaluate(({ name, time }) => {
    window.__showDemoPointer = false;
    scrollTo({ top: window.__demoScroll(name), behavior: "instant" });
    window.__demoInput(name, time);
    window.__renderFrame(time);
  }, { name, time });
}

for (const [name, time] of Object.entries(STILLS)) {
  const desktop = await open({ width: 1440, height: 900 }, name);
  await freeze(desktop, name, time);
  await desktop.screenshot({ path: join(outDir, `chromium-desktop-1440x900-${name}.png`) });
  await desktop.close();

  const mobile = await open({ width: 390, height: 844 }, name);
  await freeze(mobile, name, time);
  await mobile.screenshot({ path: join(outDir, `chromium-mobile-390x844-${name}.png`) });
  await mobile.close();
}

const clipPage = await open({ width: 1440, height: 900 }, "park-view");
const frames = join(root, ".audit", "interaction-frames");
mkdirSync(frames, { recursive: true });
let index = 0;
for (const [name, duration] of [["park-view", 2.4], ["reading-curve", 2.4], ["category-ink", 2.4]]) {
  await clipPage.goto(`http://127.0.0.1:4173/?interaction=${name}`);
  await clipPage.waitForFunction(() => window.__protoReady && window.__protoReady());
  await clipPage.addStyleTag({ content: "html { scroll-behavior: auto !important; }" });
  for (let t = 0; t < duration; t += 1 / 12) {
    await freeze(clipPage, name, t);
    const file = join(frames, `frame-${String(index).padStart(3, "0")}.png`);
    await clipPage.screenshot({ path: file });
    index += 1;
  }
}
await clipPage.close();
await browser.close();

const clip = join(outDir, "chromium-desktop-1440x900-motion.mp4");
const encoded = spawnSync("ffmpeg", [
  "-loglevel", "error", "-y", "-framerate", "12",
  "-i", join(frames, "frame-%03d.png"),
  "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", clip,
], { stdio: "inherit" });
if (encoded.status) process.exit(encoded.status);
console.log("wrote " + outDir);
