import { test, expect } from "@playwright/test";

const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];

const products = ["Spiffy (Grokathon)", "Vinland", "Reel 2 Meal", "SOS:BIO"];
const experiments = ["MISO ML Forecast", "Know Ball", "Noiseful"];
const stories = ["FRIENDS Fall Break", "Metro Manila Photography"];

for (const viewport of viewports) {
  test.describe(viewport.name, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test("hero, filters, cards, and photography render cleanly", async ({ page }) => {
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
      await expect(page.locator(".pill")).toContainText("View my work");

      const skyline = page.locator(".stage img");
      await expect(skyline).toHaveAttribute("src", "assets/hero/v16-skyline.png");
      expect(await skyline.evaluate((img) => img.naturalWidth)).toBe(1920);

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
      await expect(page.locator(".grid .card")).toHaveCount(9);
      await expect(page.locator("[data-count]")).toHaveText("09 PROJECTS");

      await page.getByRole("tab", { name: "Products" }).click();
      await expect(page.locator(".grid .card:visible")).toHaveCount(4);
      await expect(page.locator("[data-count]")).toHaveText("04 PROJECTS");
      for (const title of products) {
        await expect(page.locator(".grid .card:visible h3", { hasText: title })).toHaveCount(1);
      }

      await page.getByRole("tab", { name: "Experiments" }).click();
      await expect(page.locator(".grid .card:visible")).toHaveCount(3);
      await expect(page.locator("[data-count]")).toHaveText("03 PROJECTS");
      for (const title of experiments) {
        await expect(page.locator(".grid .card:visible h3", { hasText: title })).toHaveCount(1);
      }

      await page.getByRole("tab", { name: "Stories" }).click();
      await expect(page.locator(".grid .card:visible")).toHaveCount(2);
      await expect(page.locator("[data-count]")).toHaveText("02 PROJECTS");
      for (const title of stories) {
        await expect(page.locator(".grid .card:visible h3", { hasText: title })).toHaveCount(1);
      }

      await page.getByRole("tab", { name: "All" }).click();
      await expect(page.locator(".grid .card:visible")).toHaveCount(9);
      await expect(page.locator("[data-count]")).toHaveText("09 PROJECTS");

      await expect(page.locator('img[src="assets/cards/spiffy/ops.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/spiffy/tracker.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/vinland/trends.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/vinland/home.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/vinland/recovery.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/reel-2-meal/recipe.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/reel-2-meal/totals.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/reel-2-meal/buylist.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/miso/forecast.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/miso/mape.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/know-ball/desktop.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/know-ball/mobile.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/sos-bio/screen-1.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/sos-bio/screen-2.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/noiseful/screen-1.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/noiseful/screen-2.webp"]')).toHaveCount(1);
      await expect(page.locator('img[src="assets/cards/friends/end-group-shot.webp"]')).toHaveCount(1);

      await expect(page.getByText("Ann Arbor cleanup service with customer intake, live tracker, ops board, and Grok webhook dispatch. Built in 48 hours.")).toBeVisible();
      await expect(page.getByText("A hybrid-athlete dashboard that unifies lifting and running in one place, logged in plain language instead of forms.")).toBeVisible();
      await expect(page.getByText("Next-day electricity demand model using 7 airport weather stations. 2.64% MAPE vs. MISO's 2.38%.")).toBeVisible();
      await expect(page.getByText("Music GeoGuessr on the Every Noise at Once genre map.")).toBeVisible();
      await expect(page.getByText("Turns Instagram recipe reels into recipe cards, macros, protein portions, and priced store buy lists.")).toBeVisible();
      await expect(page.getByText("One frame, name the anime. A free 10-round guessing game with search-as-you-type answers.")).toBeVisible();
      await expect(page.getByText("Narrated making-of video and workflow write-up from a 1,648-file Fall Break edit.")).toBeVisible();
      await expect(page.getByText("Nine street photographs from Metro Manila, shown in full color.")).toBeVisible();
      await expect(page.locator("#work")).not.toContainText("Example");
      expect(await page.content()).not.toContain("Example");
      await expect(page.getByText("Capture pending", { exact: true })).toHaveCount(0);
      await expect(page.getByText("Polish & capture pending", { exact: true })).toHaveCount(0);
      await expect(page.locator('.grid .card:has(h3:text("SOS:BIO")) .badge')).toHaveCount(0);
      await expect(page.locator('.grid .card:has(h3:text("Noiseful")) .badge')).toHaveCount(0);
      await expect(page.locator('.grid .card:has(h3:text("SOS:BIO")) .slot')).toHaveCount(0);
      await expect(page.locator('.grid .card:has(h3:text("Noiseful")) .slot')).toHaveCount(0);
      await expect(page.getByText("VIDEO · making-of voiceover cut pending")).toBeVisible();
      await expect(page.getByText("Research discovery knowledge graph. Instructors find datasets through the papers that cite them.")).toBeVisible();
      await expect(page.getByText("Private beta. Opening design later.")).toBeVisible();
      await expect(page.locator('.grid .card:has(h3:text("SOS:BIO")) img')).toHaveCount(2);
      await expect(page.locator('.grid .card:has(h3:text("Noiseful")) img')).toHaveCount(2);
      await expect(page.locator('.grid .card:has(h3:text("Vinland")) a')).toHaveCount(0);

      const phones = await page.locator(".iphone").evaluateAll((frames) =>
        frames.map((frame) => {
          const box = frame.getBoundingClientRect();
          const style = getComputedStyle(frame);
          const safe = frame.querySelector(".iphone-safe");
          const island = frame.querySelector(".iphone-island");
          const time = frame.querySelector(".iphone-time");
          const status = frame.querySelector(".iphone-status");
          const home = frame.querySelector(".iphone-home");
          const img = frame.querySelector("img");
          const imgStyle = getComputedStyle(img);
          const safeStyle = getComputedStyle(safe);
          const homeStyle = getComputedStyle(home);
          const safeBox = safe.getBoundingClientRect();
          const islandBox = island.getBoundingClientRect();
          const timeBox = time.getBoundingClientRect();
          const statusBox = status.getBoundingClientRect();
          const imgBox = img.getBoundingClientRect();
          const homeBox = home.getBoundingClientRect();
          const innerLeft = box.left + parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth);
          const innerRight = box.right - parseFloat(style.paddingRight) - parseFloat(style.borderRightWidth);
          return {
            ratio: box.width / box.height,
            overflow: style.overflow,
            objectFit: imgStyle.objectFit,
            objectPosition: imgStyle.objectPosition,
            time: time.textContent.trim(),
            icons: status.querySelectorAll("svg").length,
            imgBelowSafe: imgBox.top >= safeBox.bottom - 0.5,
            islandInSafe: islandBox.top >= safeBox.top - 0.5 && islandBox.bottom <= safeBox.bottom + 0.5,
            timeInSafe: timeBox.top >= safeBox.top - 0.5 && timeBox.bottom <= safeBox.bottom + 0.5,
            iconsInSafe: statusBox.top >= safeBox.top - 0.5 && statusBox.bottom <= safeBox.bottom + 0.5,
            safeBeforeImg: Boolean(safe.compareDocumentPosition(img) & Node.DOCUMENT_POSITION_FOLLOWING),
            homeAfterImg: Boolean(img.compareDocumentPosition(home) & Node.DOCUMENT_POSITION_FOLLOWING),
            homeBelowImg: homeBox.top >= imgBox.bottom - 0.5,
            imgFillsWidth: imgBox.left <= innerLeft + 1 && imgBox.right >= innerRight - 1,
            safeBg: safeStyle.backgroundColor,
            homeBg: homeStyle.backgroundColor,
            isKnowBall: frame.classList.contains("kb-phone"),
          };
        })
      );
      expect(phones).toHaveLength(4);
      for (const phone of phones) {
        expect(phone.ratio).toBeGreaterThan(0.45);
        expect(phone.ratio).toBeLessThan(0.475);
        expect(phone.overflow).toBe("hidden");
        expect(phone.objectFit).toBe("cover");
        expect(phone.objectPosition.startsWith("50%") || phone.objectPosition.includes("top")).toBeTruthy();
        expect(phone.time).toBe("9:41");
        expect(phone.icons).toBe(3);
        expect(phone.imgBelowSafe).toBeTruthy();
        expect(phone.islandInSafe).toBeTruthy();
        expect(phone.timeInSafe).toBeTruthy();
        expect(phone.iconsInSafe).toBeTruthy();
        expect(phone.safeBeforeImg).toBeTruthy();
        expect(phone.homeAfterImg).toBeTruthy();
        expect(phone.homeBelowImg).toBeTruthy();
        expect(phone.imgFillsWidth).toBeTruthy();
        if (phone.isKnowBall) {
          expect(phone.safeBg).toBe("rgb(15, 23, 29)");
          expect(phone.homeBg).toBe("rgb(12, 11, 14)");
        } else {
          expect(phone.safeBg).toBe("rgb(27, 27, 27)");
          expect(phone.homeBg).toBe("rgb(27, 27, 27)");
        }
      }

      const knowBall = await page.locator(".stage-card.knowball").evaluate((stage) => {
        const desktop = stage.querySelector(".kb-desktop").getBoundingClientRect();
        const phone = stage.querySelector(".kb-phone").getBoundingClientRect();
        const chrome = stage.querySelector(".kb-chrome").getBoundingClientRect();
        const dots = stage.querySelector(".kb-dots").getBoundingClientRect();
        const pill = stage.querySelector(".kb-pill").getBoundingClientRect();
        const overlap = !(desktop.right <= phone.left + 1 || phone.right <= desktop.left + 1);
        return {
          overlap,
          gap: phone.left - desktop.right,
          desktopRatio: desktop.width / desktop.height,
          pillAfterDots: pill.left >= dots.right - 1,
          pillOnLeft: pill.left < chrome.left + chrome.width * 0.45,
        };
      });
      expect(knowBall.overlap).toBeFalsy();
      expect(knowBall.gap).toBeGreaterThan(12);
      expect(knowBall.desktopRatio).toBeGreaterThan(1.55);
      expect(knowBall.desktopRatio).toBeLessThan(1.65);
      expect(knowBall.pillAfterDots).toBeTruthy();
      expect(knowBall.pillOnLeft).toBeTruthy();

      const reel = await page.locator(".stage-card.reel").evaluate((stage) => {
        const recipe = stage.querySelector(".reel-recipe").getBoundingClientRect();
        const totals = stage.querySelector(".reel-totals").getBoundingClientRect();
        const buylist = stage.querySelector(".reel-buylist").getBoundingClientRect();
        return {
          recipeLeftOfTotals: recipe.left < totals.left,
          totalsAboveBuylist: totals.bottom <= buylist.top + 2,
        };
      });
      expect(reel.recipeLeftOfTotals).toBeTruthy();
      expect(reel.totalsAboveBuylist).toBeTruthy();

      const friendsBadge = await page.locator(".friends").evaluate((frame) => {
        const badge = frame.querySelector(".badge-photo").getBoundingClientRect();
        const box = frame.getBoundingClientRect();
        return {
          top: badge.top - box.top,
          left: badge.left - box.left,
          bottom: badge.bottom - box.top,
        };
      });
      expect(friendsBadge.top).toBeGreaterThanOrEqual(0);
      expect(friendsBadge.left).toBeGreaterThanOrEqual(0);
      expect(friendsBadge.bottom).toBeLessThan(80);

      const transforms = await page.locator(".grid .card").evaluateAll((cards) =>
        cards.map((card) => getComputedStyle(card).transform)
      );
      expect(transforms.every((value) => value === "none")).toBeTruthy();

      await page.locator("#photography").scrollIntoViewIfNeeded();
      await expect(page.locator(".gallery img")).toHaveCount(9);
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
