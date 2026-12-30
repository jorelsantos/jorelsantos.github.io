import { test, expect } from "@playwright/test";

const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];

const featured = ["SOS:BIO (Data TA)", "MISO ML Forecast", "FRIENDS Fall Break"];
const additional = ["Spiffy", "Vinland", "Know Ball", "Noiseful"];

for (const viewport of viewports) {
  test.describe(viewport.name, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test("hero, filters, project list, and photography render cleanly", async ({ page }) => {
      const errors = [];
      page.on("pageerror", (err) => errors.push(String(err)));
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });

      await page.goto("/");
      await page.waitForFunction(() => window.__protoReady && window.__protoReady());

      await expect(page.locator(".eyebrow")).toHaveText("PRODUCT & GROWTH · ANN ARBOR");
      await expect(page.locator("h1")).toContainText("I build practical AI");
      await expect(page.locator("h1")).toContainText("that pushes creative");
      await expect(page.locator("h1")).toContainText("minds forward.");
      await expect(page.locator(".intro .pill")).toContainText("View my work");

      const skyline = page.locator(".stage img");
      await expect(skyline).toHaveAttribute("src", "assets/hero/v17-skyline-4k.webp");
      await expect(page.locator('link[rel="preload"][href="assets/hero/v17-skyline-4k.webp"]')).toHaveCount(1);
      expect(await skyline.evaluate((img) => img.naturalWidth)).toBe(3840);
      expect(await skyline.evaluate((img) => img.naturalHeight)).toBe(2160);

      const overlap = await page.evaluate(() => {
        const h1 = document.querySelector("h1");
        const range = document.createRange();
        range.selectNodeContents(h1);
        const lines = [...range.getClientRects()].filter((rect) => rect.width > 1);
        const img = document.querySelector(".stage img");
        const box = img.getBoundingClientRect();
        const scale = Math.max(box.width / 1920, box.height / 1080);
        const cropLeft = (1920 * scale - box.width) * 0.4;
        const cropTop = 1080 * scale - box.height;
        const willisLeft = box.left + 735 * scale - cropLeft;
        const towerTop = box.top + 340 * scale - cropTop;
        const desktop = window.innerWidth > 820;
        const headlineHitsTower = desktop && lines.some((line) => line.right > willisLeft - 8 && line.bottom > towerTop);
        const wrapped = h1.innerText.trim().split("\n").length !== 3;
        return { headlineHitsTower, wrapped, willisLeft, towerTop, lines: lines.map((line) => ({ right: line.right, bottom: line.bottom })) };
      });
      expect(overlap.wrapped).toBeFalsy();
      expect(overlap.headlineHitsTower).toBeFalsy();

      await expect(page.locator("#sky")).toHaveCount(1);
      await expect(page.locator("#crest")).toHaveCount(1);
      await expect(page.locator("#topography")).toHaveCount(1);

      await page.locator("#work").scrollIntoViewIfNeeded();
      await expect(page.locator(".featured .card")).toHaveCount(3);
      await expect(page.locator(".additional .card")).toHaveCount(4);
      await expect(page.locator(".featured .card h3")).toHaveText(featured);
      await expect(page.locator(".additional .card h3")).toHaveText(additional);
      await expect(page.locator("[data-count]")).toHaveCount(0);
      await expect(page.locator(".collection-title .total")).toHaveCount(0);

      await page.getByRole("tab", { name: "Products" }).click();
      await expect(page.locator(".work-lists .card:visible")).toHaveCount(3);
      await expect(page.locator(".featured .card:visible h3")).toHaveText(["SOS:BIO (Data TA)"]);
      await expect(page.locator(".additional .card:visible h3")).toHaveText(["Spiffy", "Vinland"]);

      await page.getByRole("tab", { name: "Experiments" }).click();
      await expect(page.locator(".work-lists .card:visible")).toHaveCount(3);
      await expect(page.locator(".featured .card:visible h3")).toHaveText(["MISO ML Forecast"]);
      await expect(page.locator(".additional .card:visible h3")).toHaveText(["Know Ball", "Noiseful"]);

      await page.getByRole("tab", { name: "Stories" }).click();
      await expect(page.locator(".work-lists .card:visible")).toHaveCount(1);
      await expect(page.locator(".featured .card:visible h3")).toHaveText(["FRIENDS Fall Break"]);
      await expect(page.locator(".additional")).toBeHidden();

      await page.getByRole("tab", { name: "All" }).click();
      await expect(page.locator(".work-lists .card:visible")).toHaveCount(7);
      await expect(page.locator(".additional")).toBeVisible();

      await expect(page.locator('img[src="assets/cards/spiffy/ops.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/spiffy/tracker.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/demos/vinland/web/02-strength-progression.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/demos/vinland/web/03-run-truth.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/demos/vinland/web/01-home-hybrid.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/reel-2-meal/recipe.webp"]')).toHaveCount(0);
      await expect(page.locator('img[src="assets/cards/miso/forecast.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/miso/mape.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/know-ball/desktop.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/know-ball/mobile.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/sos-bio/screen-1.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/sos-bio/screen-2.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/noiseful/screen-1.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/noiseful/screen-2.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/friends/end-group-shot.webp"]')).toHaveCount(1);

      await expect(page.locator(".additional").getByText("Built in 48 hours at Grokathon: an Ann Arbor cleanup service with customer intake, a live tracker, an ops board, and Grok-powered dispatch. I designed the user flows for both customers and the business.")).toBeVisible();
      await expect(page.locator(".additional").getByText("A hybrid-athlete dashboard that unifies lifting and running in one place, logged in plain language instead of forms.")).toBeVisible();
      await expect(page.locator(".additional").getByText("One frame, name the anime. A free 10-round guessing game with search-as-you-type answers.")).toBeVisible();
      await expect(page.locator(".additional").getByText("Music GeoGuessr on the Every Noise at Once genre map.")).toBeVisible();
      await expect(page.getByText("Turns Instagram recipe reels into recipe cards, macros, protein portions, and priced store buy lists.")).toHaveCount(0);
      await expect(page.getByText("Nine street photographs from Metro Manila, shown in full color.")).toHaveCount(0);
      await expect(page.locator("#work")).not.toContainText("Example");
      expect(await page.content()).not.toContain("Example");
      await expect(page.getByText("Capture pending", { exact: true })).toHaveCount(0);
      await expect(page.getByText("Polish & capture pending", { exact: true })).toHaveCount(0);
      await expect(page.locator('.featured .card:has(h3:text("SOS:BIO (Data TA)")) .badge')).toHaveCount(0);
      await expect(page.locator('.additional .card:has(h3:text("Noiseful")) .badge')).toHaveCount(0);
      await expect(page.locator('.featured .card:has(h3:text("SOS:BIO (Data TA)")) .slot')).toHaveCount(0);
      await expect(page.locator('.additional .card:has(h3:text("Noiseful")) .slot')).toHaveCount(0);
      await expect(page.locator("#project-friends")).toContainText("VIDEO · making-of voiceover cut pending");
      await expect(page.locator("#project-sosbio")).toContainText("Research discovery knowledge graph. Instructors find datasets through the papers that cite them.");
      await expect(page.locator("#project-vinland")).toContainText("Private beta. Opening design later.");
      await expect(page.locator('.featured .card:has(h3:text("SOS:BIO (Data TA)")) img')).toHaveCount(2);
      await expect(page.locator('.additional .card:has(h3:text("Noiseful")) img')).toHaveCount(2);
      await expect(page.locator('.additional .card:has(h3:text("Vinland")) a')).toHaveCount(0);

      await expect(page.locator(".iphone-safe, .iphone-island, .iphone-home, .iphone-time, .iphone-status, .device-iphone")).toHaveCount(0);
      const vinland = await page.locator(".card.phone .stage-card").evaluate((stage) => {
        const screens = [...stage.querySelectorAll(".screen")].map((frame) => {
          const box = frame.getBoundingClientRect();
          const style = getComputedStyle(frame);
          const img = frame.querySelector("img");
          return {
            className: frame.className,
            src: img.getAttribute("src"),
            naturalWidth: img.naturalWidth,
            naturalHeight: img.naturalHeight,
            radius: parseFloat(style.borderTopLeftRadius),
            border: style.borderTopWidth,
            left: box.left,
            top: box.top,
            width: box.width,
            height: box.height,
          };
        });
        const lifts = screens.find((screen) => screen.className.includes("lifts"));
        const home = screens.find((screen) => screen.className.includes("home"));
        const recovery = screens.find((screen) => screen.className.includes("recovery"));
        return {
          count: screens.length,
          liftsSrc: lifts.src,
          homeSrc: home.src,
          recoverySrc: recovery.src,
          liftsLeftOfHome: lifts.left < home.left,
          homeLeftOfRecovery: home.left < recovery.left,
          homeTaller: home.height > lifts.height && home.height > recovery.height,
          radii: screens.map((screen) => screen.radius),
          borders: screens.map((screen) => screen.border),
          sizes: screens.map((screen) => [screen.naturalWidth, screen.naturalHeight]),
        };
      });
      expect(vinland.count).toBe(3);
      expect(vinland.liftsSrc).toBe("assets/demos/vinland/web/02-strength-progression.webp");
      expect(vinland.homeSrc).toBe("assets/demos/vinland/web/01-home-hybrid.webp");
      expect(vinland.recoverySrc).toBe("assets/demos/vinland/web/03-run-truth.webp");
      expect(vinland.liftsLeftOfHome).toBeTruthy();
      expect(vinland.homeLeftOfRecovery).toBeTruthy();
      expect(vinland.homeTaller).toBeTruthy();
      expect(vinland.radii.every((radius) => radius === 12)).toBeTruthy();
      expect(vinland.borders.every((border) => border === "1px")).toBeTruthy();
      expect(vinland.sizes.every(([width, height]) => width === 1170 && height === 2532)).toBeTruthy();

      const kbPhone = await page.locator(".kb-phone").evaluate((frame) => {
        const box = frame.getBoundingClientRect();
        const style = getComputedStyle(frame);
        const img = frame.querySelector("img");
        const imgStyle = getComputedStyle(img);
        const imgBox = img.getBoundingClientRect();
        return {
          ratio: box.width / box.height,
          overflow: style.overflow,
          padding: style.paddingTop,
          objectFit: imgStyle.objectFit,
          display: imgStyle.display,
          radius: parseFloat(style.borderTopLeftRadius),
          border: style.borderTopWidth,
          chrome: frame.querySelectorAll(".iphone-safe, .iphone-island, .iphone-home, .iphone-time").length,
          imgCount: frame.querySelectorAll("img").length,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          imgFillsFrame: Math.abs(imgBox.width - box.width) <= 2 && Math.abs(imgBox.height - box.height) <= 2,
        };
      });
      expect(kbPhone.ratio).toBeGreaterThan(0.3);
      expect(kbPhone.ratio).toBeLessThan(1);
      expect(kbPhone.overflow).toBe("hidden");
      expect(kbPhone.padding).toBe("0px");
      expect(kbPhone.objectFit).toBe("cover");
      expect(kbPhone.display).toBe("block");
      expect(kbPhone.radius).toBe(6);
      expect(kbPhone.border).toBe("1px");
      expect(kbPhone.chrome).toBe(0);
      expect(kbPhone.imgCount).toBe(1);
      expect(kbPhone.naturalWidth).toBe(786);
      expect(kbPhone.naturalHeight).toBe(1704);
      expect(kbPhone.imgFillsFrame).toBeTruthy();

      const knowBall = await page.locator(".stage-card.knowball").evaluate((stage) => {
        const desktop = stage.querySelector(".kb-desktop").getBoundingClientRect();
        const phone = stage.querySelector(".kb-phone").getBoundingClientRect();
        const overlap = !(desktop.right <= phone.left + 1 || phone.right <= desktop.left + 1);
        return {
          overlap,
          gap: phone.left - desktop.right,
          desktopRatio: desktop.width / desktop.height,
          chromeHidden: getComputedStyle(stage.querySelector(".kb-chrome")).display === "none",
        };
      });
      expect(knowBall.overlap).toBeFalsy();
      expect(knowBall.gap).toBeGreaterThan(4);
      expect(knowBall.desktopRatio).toBeGreaterThan(1.4);
      expect(knowBall.desktopRatio).toBeLessThan(1.8);
      expect(knowBall.chromeHidden).toBeTruthy();

      const transforms = await page.locator(".work-lists .card").evaluateAll((cards) =>
        cards.map((card) => getComputedStyle(card).transform)
      );
      expect(transforms.every((value) => value === "none")).toBeTruthy();

      await page.locator("#photography").scrollIntoViewIfNeeded();
      await expect(page.locator(".gallery img")).toHaveCount(9);
      await expect(page.locator(".gallery img").first()).toHaveAttribute("src", "assets/photos/web/02.jpg");
      await page.waitForFunction(() =>
        [...document.querySelectorAll(".gallery img")].every((img) => img.complete && img.naturalWidth > 0)
      );

      const broken = await page.evaluate(() =>
        [...document.images]
          .filter((img) => img.getAttribute("src") && (!img.complete || img.naturalWidth === 0))
          .map((img) => img.src)
      );
      expect(broken).toEqual([]);
      await expect(page.locator(".cat-label")).toHaveText("Metro Manila");

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      expect(overflow).toBeFalsy();
      expect(errors).toEqual([]);
    });
  });
}
