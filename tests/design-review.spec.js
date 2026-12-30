import { test, expect } from "@playwright/test";
import { decodePng } from "../tools/rgba.mjs";

const SPIFFY =
  "Built in 48 hours at Grokathon: an Ann Arbor cleanup service with customer intake, a live tracker, an ops board, and Grok-powered dispatch. I designed the user flows for both customers and the business.";

async function ready(page, path = "/") {
  await page.goto(path);
  await page.waitForFunction(() => window.__protoReady && window.__protoReady());
  await page.addStyleTag({ content: "html { scroll-behavior: auto !important; }" });
  await page.evaluate(() => document.fonts.ready);
}

async function sampleClip(page, clip) {
  const png = decodePng(await page.screenshot({ clip, animations: "disabled" }));
  const pixels = [];
  for (let y = 0; y < png.h; y += 1) {
    for (let x = 0; x < png.w; x += 1) {
      const i = (y * png.w + x) * 4;
      pixels.push([png.data[i], png.data[i + 1], png.data[i + 2]]);
    }
  }
  return pixels;
}

test.describe("desktop design review", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("nav is Work, About, and Email with no disabled items", async ({ page }) => {
    await ready(page);
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link")).toHaveText(["Work", "About", "Email"]);
    await expect(page.locator("nav [aria-disabled]")).toHaveCount(0);
    await expect(nav.getByText("Resume")).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "About" })).toHaveAttribute("href", "#about");
    await expect(nav.getByRole("link", { name: "Email" })).toHaveAttribute("href", "mailto:jorsanto@umich.edu");
  });

  test("About anchor opens the live-site bio", async ({ page }) => {
    await ready(page);
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "About" }).click();
    await expect(page).toHaveURL(/#about$/);
    await expect(page.locator("#about")).toBeInViewport();
    await expect(page.locator("#about")).toContainText(
      "Hi! I'm a Master's student at the UM School of Information, working in research, ed-tech, and health, with a BBA from UM Ross."
    );
    await expect(page.locator('#about a[href="mailto:jorsanto@umich.edu"]')).toHaveText("jorsanto@umich.edu");
    await expect(page.locator('#about a[href="https://www.linkedin.com/in/jorelsantos/"]')).toHaveText("LinkedIn");
    await expect(page.locator('.site-footer a[href="mailto:jorsanto@umich.edu"]')).toHaveText("jorsanto@umich.edu");
    await expect(page.locator(".site-footer .back")).toHaveAttribute("href", "#hero");
  });

  test("Spiffy text matches the approved sentence", async ({ page }) => {
    await ready(page);
    await expect(page.locator('.additional .card:has(h3:text("Spiffy")) .summary')).toHaveText(SPIFFY);
    await expect(page.getByRole("link", { name: "Live demo of Spiffy" })).toHaveAttribute("href", "https://spiffy-v1.onrender.com");
    await expect(page.getByRole("link", { name: "GitHub for Spiffy" })).toHaveAttribute("href", "https://github.com/jorelsantos/grokathon");
    await expect(page.getByRole("link", { name: "Play Know Ball" })).toHaveAttribute("href", "https://knowball.apps.grok.bot");
    await expect(page.getByRole("link", { name: "GitHub for MISO ML Forecast" })).toHaveAttribute(
      "href",
      "https://github.com/jorelsantos/si670-miso-forecast"
    );
  });

  test("project screenshots open the viewer and Close restores focus", async ({ page }) => {
    await ready(page);
    const screens = page.locator("button.screen");
    await expect(screens).toHaveCount(await page.locator(".work-lists .screen").count());

    const opener = page.locator("button.spiffy-ops");
    await opener.scrollIntoViewIfNeeded();
    await opener.click({ position: { x: 24, y: 24 } });
    const dialog = page.locator("dialog.lightbox");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Close" })).toBeVisible();
    await expect(dialog.locator("img")).toHaveAttribute("alt", /Spiffy operations board/);
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();

    await opener.focus();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();

    const photo = page.locator(".gallery .shot").first();
    await photo.scrollIntoViewIfNeeded();
    await photo.focus();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(photo).toBeFocused();
  });

  test("arrow keys move filter focus without selecting, then Enter and Space select", async ({ page }) => {
    await ready(page);
    const all = page.getByRole("tab", { name: "All" });
    const products = page.getByRole("tab", { name: "Products" });
    const experiments = page.getByRole("tab", { name: "Experiments" });
    await all.scrollIntoViewIfNeeded();
    await all.focus();
    await page.keyboard.press("ArrowRight");
    await expect(products).toBeFocused();
    await expect(all).toHaveAttribute("aria-selected", "true");
    await expect(products).toHaveAttribute("aria-selected", "false");
    await expect(page.locator(".work-lists .card:visible")).toHaveCount(7);

    await page.keyboard.press("Enter");
    await expect(products).toHaveAttribute("aria-selected", "true");
    await expect(page.locator(".work-lists .card:visible")).toHaveCount(3);

    await page.keyboard.press("ArrowRight");
    await expect(experiments).toBeFocused();
    await expect(products).toHaveAttribute("aria-selected", "true");
    await expect(page.locator(".work-lists .card:visible")).toHaveCount(3);
    await page.keyboard.press(" ");
    await expect(experiments).toHaveAttribute("aria-selected", "true");
    await expect(page.locator(".work-lists .card:visible")).toHaveCount(3);
    await expect(page.locator(".featured .card:visible h3")).toHaveText(["MISO ML Forecast"]);
    await expect(page.locator(".additional .card:visible h3")).toHaveText(["Know Ball", "Noiseful"]);
  });

  test("highlighted Experiments label uses light blue", async ({ page }) => {
    await ready(page);
    const experiments = page.getByRole("tab", { name: "Experiments" });
    await experiments.scrollIntoViewIfNeeded();
    await experiments.hover();
    await expect.poll(() => experiments.evaluate((el) => el.style.color.includes("--light") || el.style.color.includes("7FB0FF") || el.style.color.includes("127, 176, 255"))).toBeTruthy();
    await expect(page.locator(".work-lists .card:visible")).toHaveCount(7);
  });

  test("gallery starts with 02.jpg and has nine photos", async ({ page }) => {
    await ready(page);
    await page.locator("#photography").scrollIntoViewIfNeeded();
    const srcs = await page.locator(".gallery img").evaluateAll((imgs) => imgs.map((img) => img.getAttribute("src")));
    expect(srcs).toEqual([
      "assets/photos/web/02.jpg",
      "assets/photos/web/01.jpg",
      "assets/photos/web/03.jpg",
      "assets/photos/web/04.jpg",
      "assets/photos/web/05.jpg",
      "assets/photos/web/06.jpg",
      "assets/photos/web/07.jpg",
      "assets/photos/web/08.jpg",
      "assets/photos/web/09.jpg",
    ]);
    await expect(page.locator("#work").getByText("Metro Manila Photography")).toHaveCount(0);
  });

  test("ground is black before Photography", async ({ page }) => {
    await ready(page);
    await page.locator("#photography").evaluate((section) => section.scrollIntoView({ block: "start" }));
    const band = await page.locator("#photography").evaluate((section) => {
      const rect = section.getBoundingClientRect();
      return {
        x: Math.round(rect.left + 24),
        y: Math.round(rect.top + 8),
        width: 48,
        height: 16,
      };
    });
    expect(band.y).toBeGreaterThanOrEqual(0);
    const pixels = await sampleClip(page, band);
    expect(pixels.length).toBeGreaterThan(0);
    expect(pixels.every(([r, g, b]) => r <= 8 && g <= 8 && b <= 8)).toBeTruthy();
  });
});

test.describe("phone design review", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("no horizontal overflow at 390px and project links keep tap height", async ({ page }) => {
    await ready(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflow).toBeFalsy();
    await page.locator("#work").scrollIntoViewIfNeeded();
    const heights = await page.locator(".work-lists .links a").evaluateAll((links) =>
      links.map((link) => link.getBoundingClientRect().height)
    );
    expect(heights.length).toBeGreaterThan(0);
    expect(heights.every((height) => height >= 44)).toBeTruthy();
  });

  test("ground is black before Photography on a phone", async ({ page }) => {
    await ready(page);
    await page.locator("#photography").evaluate((section) => section.scrollIntoView({ block: "start" }));
    const band = await page.locator("#photography").evaluate((section) => {
      const rect = section.getBoundingClientRect();
      return {
        x: Math.round(rect.left + 16),
        y: Math.round(rect.top + 6),
        width: 40,
        height: 12,
      };
    });
    const pixels = await sampleClip(page, band);
    expect(pixels.every(([r, g, b]) => r <= 8 && g <= 8 && b <= 8)).toBeTruthy();
  });

  test("tap opens the viewer and Close restores focus", async ({ page }) => {
    await ready(page);
    const opener = page.locator("button.spiffy-tracker");
    await opener.scrollIntoViewIfNeeded();
    await opener.tap();
    const dialog = page.locator("dialog.lightbox");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Close" })).toBeVisible();
    await dialog.getByRole("button", { name: "Close" }).tap();
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });
});
