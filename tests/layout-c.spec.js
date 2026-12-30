import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

const FEATURED = ["Data TA", "MISO ML Forecast", "FRIENDS Fall Break"];
const ADDITIONAL = ["Spiffy", "Vinland", "Know Ball", "Noiseful"];
const DESCRIPTIONS = {
  Spiffy:
    "Built in 48 hours at Grokathon: an Ann Arbor cleanup service with customer intake, a live tracker, an ops board, and Grok-powered dispatch. I designed the user flows for both customers and the business.",
  Vinland:
    "A hybrid-athlete dashboard that unifies lifting and running in one place, logged in plain language instead of forms.",
  "Know Ball": "One frame, name the anime. A free 10-round guessing game with search-as-you-type answers.",
  Noiseful: "Music GeoGuessr on the Every Noise at Once genre map.",
};

async function ready(page, path = "/") {
  await page.goto(path);
  await page.waitForFunction(() => window.__protoReady && window.__protoReady());
  await page.addStyleTag({ content: "html { scroll-behavior: auto !important; }" });
  await page.evaluate(() => document.fonts.ready);
}

test.describe("layout C project list", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("ships Featured and Additional Work with no layout query, counts, or removed cards", async ({ page }) => {
    await ready(page);
    await expect(page.locator("#work-title")).toHaveText("Selected Work");
    await expect(page.locator("#featured-title")).toHaveText("Featured");
    await expect(page.locator("#additional-title")).toHaveText("Additional Work");
    await expect(page.locator(".featured .card h3")).toHaveText(FEATURED);
    await expect(page.locator(".additional .card h3")).toHaveText(ADDITIONAL);
    for (const title of ADDITIONAL) {
      await expect(page.locator(`.additional .card:has(h3:text("${title}")) .summary`)).toHaveText(DESCRIPTIONS[title]);
    }
    await expect(page.locator(".featured .summary")).toHaveCount(0);
    await expect(page.getByText("Reel 2 Meal")).toHaveCount(0);
    await expect(page.getByText("Metro Manila Photography")).toHaveCount(0);
    await expect(page.locator("[data-count]")).toHaveCount(0);
    await expect(page.locator(".total")).toHaveCount(0);
    await expect(page.getByRole("tab")).toHaveText(["All", "Products", "Experiments", "Stories"]);

    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/\bArchive\b/);
    expect(body).not.toMatch(/case study/i);
    expect(body).not.toMatch(/\b\d+\s+projects\b/i);
    expect(await page.content()).not.toMatch(/[?&]layout=/);
    expect(readFileSync("js/work.js", "utf8")).not.toMatch(/layout/);
    expect(readFileSync("index.html", "utf8")).not.toMatch(/layouts\.js|layouts\.css|data-layout/);

    await ready(page, "/?layout=6");
    await expect(page.locator(".featured .card h3")).toHaveText(FEATURED);
    await expect(page.locator(".additional .card h3")).toHaveText(ADDITIONAL);
  });

  test("View project opens a dialog, Close and Escape dismiss it, and focus returns", async ({ page }) => {
    await ready(page);
    const opener = page.getByRole("button", { name: "View project for Vinland" });
    await opener.scrollIntoViewIfNeeded();
    await opener.click();
    const dialog = page.locator("#project-vinland");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { name: "Vinland" })).toBeVisible();
    await expect(dialog).toContainText(DESCRIPTIONS.Vinland);
    await expect(dialog).toContainText("Private beta. Opening design later.");
    await expect(dialog.getByText("Placeholder")).toHaveCount(0);
    await expect(dialog.getByRole("button", { name: "Close" })).toBeVisible();
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();

    await opener.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();

    const friends = page.getByRole("button", { name: "View project for FRIENDS Fall Break" });
    await friends.click();
    await expect(page.locator("#project-friends")).toContainText("VIDEO · making-of voiceover cut pending");
    await expect(page.locator("#project-friends")).toContainText(
      "Narrated making-of video and workflow write-up from a 1,648-file Fall Break edit."
    );
    await page.keyboard.press("Escape");
  });

  test("filters hide and show cards in both groups and hide an empty group title", async ({ page }) => {
    await ready(page);
    await page.getByRole("tab", { name: "Stories" }).click();
    await expect(page.locator(".featured")).toBeVisible();
    await expect(page.locator(".featured .card:visible h3")).toHaveText(["FRIENDS Fall Break"]);
    await expect(page.locator(".additional")).toBeHidden();
    await expect(page.locator("#additional-title")).toBeHidden();

    await page.getByRole("tab", { name: "Products" }).click();
    await expect(page.locator(".featured .card:visible h3")).toHaveText(["Data TA"]);
    await expect(page.locator(".additional")).toBeVisible();
    await expect(page.locator(".additional .card:visible h3")).toHaveText(["Spiffy", "Vinland"]);
  });

  test("Featured card and dialog read Data TA", async ({ page }) => {
    await ready(page);
    const card = page.locator(".featured .card").first();
    await expect(card.locator("h3")).toHaveText("Data TA");
    await expect(page.getByText("SOS:BIO", { exact: false })).toHaveCount(0);
    const opener = page.getByRole("button", { name: "View project for Data TA" });
    await opener.scrollIntoViewIfNeeded();
    await opener.click();
    const dialog = page.locator("#project-sosbio");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { name: "Data TA" })).toBeVisible();
    await expect(dialog).toContainText("Research discovery knowledge graph. Instructors find datasets through the papers that cite them.");
    await expect(page.locator('img[src="assets/cards/sos-bio/screen-1.webp"]')).toHaveAttribute(
      "alt",
      "Data TA search landing with 12,221 studies, 98,626 publications, and 199,136+ citation links"
    );
    await expect(page.locator('img[src="assets/cards/sos-bio/screen-2.webp"]')).toHaveAttribute(
      "alt",
      "Data TA Pre-Kindergarten NCEDL dataset detail page cited by 77+ papers"
    );
  });

  test("Photography and About still render", async ({ page }) => {
    await ready(page);
    await expect(page.locator("#photography")).toBeVisible();
    await expect(page.locator(".gallery img")).toHaveCount(9);
    await expect(page.locator("#about")).toContainText("Hi! I'm a Master's student at the UM School of Information");
  });
});

test.describe("layout C phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("no horizontal overflow at 390px", async ({ page }) => {
    await ready(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflow).toBeFalsy();
    await page.locator("#work").scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBeFalsy();
  });
});
