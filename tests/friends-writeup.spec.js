import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

const CAPTION = "94 seconds · Music: FRIENDS by Laundry Day · Posted on Instagram, Nov 30, 2026";
const ESSAY = readFileSync("tests/fixtures/FRIENDS-v7.md", "utf8").trim();
const PARAGRAPHS = ESSAY.split("\n\n");
const DIALOGS = [
  ["SOS:BIO (Data TA)", "#project-sosbio", "Research discovery knowledge graph. Instructors find datasets through the papers that cite them."],
  ["MISO ML Forecast", "#project-miso", "Next-day electricity demand model using 7 airport weather stations. 2.64% MAPE vs. MISO's 2.38%."],
  ["Spiffy", "#project-spiffy", "Built in 48 hours at Grokathon: an Ann Arbor cleanup service with customer intake, a live tracker, an ops board, and Grok-powered dispatch. I designed the user flows for both customers and the business."],
  ["Vinland", "#project-vinland", "A hybrid-athlete dashboard that unifies lifting and running in one place, logged in plain language instead of forms."],
  ["Know Ball", "#project-knowball", "One frame, name the anime. A free 10-round guessing game with search-as-you-type answers."],
  ["Noiseful", "#project-noiseful", "Music GeoGuessr on the Every Noise at Once genre map."],
];

function watchErrors(page) {
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  return errors;
}

async function openHome(page) {
  await page.goto("/");
  await page.waitForFunction(() => window.__protoReady && window.__protoReady());
  await page.addStyleTag({ content: "html { scroll-behavior: auto !important; }" });
  await page.evaluate(() => document.fonts.ready);
}

async function expectWriteup(page) {
  const story = page.locator("main.friends-story");
  await expect(story).toBeVisible();
  await expect(story.getByRole("heading", { name: "FRIENDS Fall Break" })).toBeVisible();
  await expect(page.locator("#work")).toBeHidden();
  await expect(page).toHaveURL(/#friends-fall-break$/);
  await expect(story.locator(".essay p")).toHaveText(PARAGRAPHS);
  await expect(story.locator("figcaption")).toHaveText(CAPTION);

  const video = story.locator("video");
  await expect(video).toHaveAttribute("poster", "assets/video/friends/friends-fall-break-poster.webp");
  await expect(video).toHaveAttribute("preload", "none");
  await expect(video).toHaveAttribute("playsinline", "");
  await expect(video).toHaveJSProperty("controls", true);
  await expect(video).toHaveJSProperty("autoplay", false);
  await expect(video).toHaveAttribute("aria-label", "FRIENDS Fall Break video, 94 seconds");
  await expect(video.locator("source")).toHaveAttribute("src", "assets/video/friends/friends-fall-break-720p.mp4");

  const html = await page.content();
  expect(html).not.toMatch(/case study/i);
  expect(html).not.toMatch(/—/);
  expect(await page.locator("body").innerText()).not.toMatch(/case study/i);
  expect(await page.locator("body").innerText()).not.toMatch(/—/);
}

async function expectFriendsCard(page) {
  const card = page.locator('.featured .card:has(h3:text("FRIENDS Fall Break"))');
  await expect(page.locator("#work-title")).toHaveText("Selected Work");
  await expect(card).toBeVisible();
  await expect(card).toBeInViewport();
  await expect(page.locator("main.friends-story")).toHaveCount(0);
}

test.describe("FRIENDS Fall Break write-up", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("View project opens the write-up, and Back returns to the FRIENDS card", async ({ page }) => {
    const errors = watchErrors(page);
    await openHome(page);
    const opener = page.getByRole("button", { name: "View project for FRIENDS Fall Break" });
    await opener.scrollIntoViewIfNeeded();
    await opener.click();
    await expectWriteup(page);

    const video = page.locator("main.friends-story video");
    await video.evaluate(async (el) => {
      el.muted = true;
      await el.play();
    });
    await expect.poll(async () => video.evaluate((el) => el.readyState)).toBeGreaterThan(0);

    await page.getByRole("link", { name: "Back to Selected Work" }).click();
    await expectFriendsCard(page);
    expect(errors).toEqual([]);
  });

  test("the direct hash URL opens the write-up, and Back returns to Selected Work", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/#friends-fall-break");
    await expectWriteup(page);
    await page.getByRole("link", { name: "Back to Selected Work" }).click();
    await expectFriendsCard(page);
    expect(errors).toEqual([]);
  });

  test("the browser back button returns from the write-up to the FRIENDS card", async ({ page }) => {
    const errors = watchErrors(page);
    await openHome(page);
    const opener = page.getByRole("button", { name: "View project for FRIENDS Fall Break" });
    await opener.scrollIntoViewIfNeeded();
    await opener.click();
    await expectWriteup(page);
    await page.goBack();
    await expectFriendsCard(page);
    expect(errors).toEqual([]);
  });

  test("other projects still open their dialogs", async ({ page }) => {
    const errors = watchErrors(page);
    await openHome(page);
    for (const [title, selector, copy] of DIALOGS) {
      const opener = page.getByRole("button", { name: `View project for ${title}` });
      await opener.scrollIntoViewIfNeeded();
      await opener.click();
      const dialog = page.locator(selector);
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("heading", { name: title })).toBeVisible();
      await expect(dialog).toContainText(copy);
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
    }
    await expect(page.locator("main.friends-story")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

test.describe("FRIENDS Fall Break write-up phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("no horizontal overflow at 390px", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/#friends-fall-break");
    await expectWriteup(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflow).toBeFalsy();
    await page.locator(".essay").scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBeFalsy();
    expect(errors).toEqual([]);
  });
});
