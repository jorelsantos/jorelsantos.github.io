import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = process.argv[2] || join(root, "proof", "rolling-hills");
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();

async function ready(page) {
  await page.goto("http://127.0.0.1:4173/");
  await page.waitForFunction(() => window.__protoReady && window.__protoReady());
  await page.addStyleTag({ content: "html { scroll-behavior: auto !important; }" });
  await page.evaluate(() => window.__renderFrame(2.4));
}

async function scrollToY(page, y) {
  await page.evaluate((top) => {
    window.scrollTo(0, top);
    window.__setGround();
  }, y);
}

async function shotWorkTop(page, name) {
  const y = await page.evaluate(() => {
    const heading = document.querySelector("#work-title");
    const headingTop = heading.getBoundingClientRect().top + window.scrollY;
    return Math.max(0, headingTop - Math.round(window.innerHeight * 0.28));
  });
  await scrollToY(page, y);
  await page.screenshot({ path: join(outDir, name) });
}

const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await ready(desktop);
await shotWorkTop(desktop, "chromium-desktop-1440x900-work-all.png");
await desktop.getByRole("tab", { name: "Products" }).click();
await desktop.waitForTimeout(80);
await shotWorkTop(desktop, "chromium-desktop-1440x900-work-products.png");
await desktop.getByRole("tab", { name: "All" }).click();
const fadeY = await desktop.evaluate(() => {
  const photo = document.querySelector("#photography");
  return photo.getBoundingClientRect().top + window.scrollY - Math.round(window.innerHeight * 0.72);
});
await scrollToY(desktop, fadeY);
await desktop.screenshot({ path: join(outDir, "chromium-desktop-1440x900-fade.png") });

const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
await ready(mobile);
await shotWorkTop(mobile, "chromium-mobile-390x844-work.png");

await browser.close();
console.log("wrote " + outDir);
