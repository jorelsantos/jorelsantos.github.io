import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { dateLabel } from "../js/works-model.js";

var DATA_HREF = "https://github.com/jorelsantos/jorelsantos.github.io/blob/redesign/data/works.json";
var works = JSON.parse(readFileSync("data/works.json", "utf8"));

function shown(entries) {
  return entries.filter(function (entry) {
    return entry.hidden !== true;
  });
}

async function settle(page) {
  await page.evaluate(function () {
    return document.fonts.ready;
  });
  await page.waitForSelector("#work-list .card");
}

function card(page, id) {
  return page.locator('.card[data-id="' + id + '"]');
}

test("four cards render in file order with date labels", async function ({ page }) {
  var errors = [];
  page.on("pageerror", function (err) {
    errors.push(String(err));
  });
  page.on("console", function (msg) {
    if (msg.type() === "error") errors.push(msg.text());
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await settle(page);

  var ids = await page.locator("#work-list .card").evaluateAll(function (nodes) {
    return nodes.map(function (node) {
      return node.getAttribute("data-id");
    });
  });
  expect(ids).toEqual(shown(works.entries).map(function (entry) {
    return entry.id;
  }));

  var dates = await page.locator(".card-date").allTextContents();
  expect(dates).toEqual(shown(works.entries).map(function (entry) {
    return dateLabel(entry.start, entry.end);
  }));
  expect(errors).toEqual([]);
});

test("rendered copy matches works.json", async function ({ page }) {
  await page.goto("/");
  await settle(page);
  var i = 0;
  var entries = shown(works.entries);
  while (i < entries.length) {
    var entry = entries[i];
    var root = card(page, entry.id);
    await expect(root.locator(".card-title")).toHaveText(entry.title);
    await expect(root.locator(".card-teaser")).toHaveText(entry.teaser);
    await expect(root.locator(".card-org")).toHaveText(entry.org);
    await expect(root.locator(".card-prose").nth(0)).toHaveText(entry.detail.context);
    await expect(root.locator(".card-prose").nth(1)).toHaveText(entry.detail.did);
    await expect(root.locator(".card-prose").nth(2)).toHaveText(entry.detail.results);
    if (entry.preview && entry.preview.src) {
      await expect(root.locator(".preview-img")).toHaveAttribute("alt", entry.preview.alt);
    }
    var media = entry.media || [];
    var m = 0;
    while (m < media.length) {
      var item = media[m];
      if (item.alt) {
        var alt = await root.locator("[alt]").evaluateAll(function (nodes, expected) {
          return nodes.some(function (node) {
            return node.getAttribute("alt") === expected || node.getAttribute("aria-label") === expected;
          });
        }, item.alt);
        expect(alt).toBe(true);
      }
      if (item.caption) {
        await expect(root.locator("figcaption").filter({ hasText: item.caption })).toHaveCount(1);
      }
      m += 1;
    }
    i += 1;
  }
});

test("a 2027 entry renders first and a hidden entry does not", async function ({ page }) {
  await page.route("**/data/works.json", async function (route) {
    var body = JSON.parse(JSON.stringify(works));
    body.entries.push({
      id: "future-role",
      title: "Future Role",
      tags: ["work"],
      org: "Example org",
      start: "2027-01",
      startMonth: "01",
      end: null,
      teaser: "Future teaser",
      stack: ["Python"],
      detail: { context: "Future context", did: "Future did", results: "Future results" },
      media: [],
      preview: { placeholder: "Example" },
      hidden: false,
    });
    body.entries.push({
      id: "secret-role",
      title: "Secret Role",
      tags: ["work"],
      org: "Hidden org",
      start: "2026",
      end: null,
      teaser: "Secret teaser",
      stack: ["Python"],
      detail: { context: "Secret context", did: "Secret did", results: "Secret results" },
      media: [],
      preview: { placeholder: "Example" },
      hidden: true,
    });
    await route.fulfill({ json: body });
  });
  await page.goto("/");
  await settle(page);
  var ids = await page.locator("#work-list .card").evaluateAll(function (nodes) {
    return nodes.map(function (node) {
      return node.getAttribute("data-id");
    });
  });
  expect(ids[0]).toBe("future-role");
  expect(ids).not.toContain("secret-role");
  await expect(page.getByText("Secret Role")).toHaveCount(0);
  await expect(page.locator(".card-date").first()).toHaveText("Jan 2027\u2013Present");
});

test("click, tap, Enter, and Space toggle the detail", async function ({ browser }) {
  var context = await browser.newContext({
    hasTouch: true,
    viewport: { width: 1280, height: 900 },
    baseURL: "http://127.0.0.1:4173",
  });
  var page = await context.newPage();
  await page.goto("/");
  await settle(page);
  var toggle = card(page, "vinland").locator(".card-toggle");
  var prose = card(page, "vinland").locator(".card-prose");

  var detail = works.entries.filter(function (entry) {
    return entry.id === "vinland";
  })[0].detail;

  async function panelHeight() {
    return card(page, "vinland").locator(".card-panel").evaluate(function (el) {
      return el.getBoundingClientRect().height;
    });
  }

  async function expectOpen(open) {
    await expect(toggle).toHaveAttribute("aria-expanded", open ? "true" : "false");
    await expect(prose.nth(0)).toHaveText(detail.context);
    await expect(prose.nth(1)).toHaveText(detail.did);
    await expect(prose.nth(2)).toHaveText(detail.results);
    if (open) {
      await expect.poll(panelHeight).toBeGreaterThan(40);
      await expect(toggle).toContainText("Close details");
    } else {
      await expect.poll(panelHeight).toBeLessThan(2);
      await expect(toggle).toContainText("Open details");
    }
  }

  await toggle.click();
  await expectOpen(true);
  await toggle.click();
  await expectOpen(false);
  await toggle.tap();
  await expectOpen(true);
  await toggle.tap();
  await expectOpen(false);
  await toggle.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(toggle).toBeFocused();
  var ring = await toggle.evaluate(function (el) {
    var style = getComputedStyle(el);
    return { style: style.outlineStyle, width: parseFloat(style.outlineWidth) };
  });
  expect(ring.style).not.toBe("none");
  expect(ring.width).toBeGreaterThanOrEqual(2);
  await page.keyboard.press("Enter");
  await expectOpen(true);
  await page.keyboard.press("Space");
  await expectOpen(false);
  await context.close();
});

test("detail height is mid-way at 140ms and done by 300ms", async function ({ page }) {
  await page.goto("/");
  await settle(page);
  var sought = await page.evaluate(function () {
    var card = document.querySelector('.card[data-id="research-discovery-knowledge-graph"]');
    var panel = card.querySelector(".card-panel");
    var button = card.querySelector(".card-toggle");
    button.click();
    var anim = panel.getAnimations()[0];
    anim.pause();
    function read(time) {
      anim.currentTime = time;
      return new Promise(function (resolve) {
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            resolve(panel.getBoundingClientRect().height);
          });
        });
      });
    }
    return read(140).then(function (mid) {
      return read(280).then(function (full) {
        anim.cancel();
        return { mid: mid, full: full };
      });
    });
  });
  expect(sought.full).toBeGreaterThan(80);
  expect(sought.mid / sought.full).toBeGreaterThan(0.45);
  expect(sought.mid / sought.full).toBeLessThan(0.65);
  var live = await page.evaluate(function () {
    var card = document.querySelector('.card[data-id="research-discovery-knowledge-graph"]');
    var panel = card.querySelector(".card-panel");
    var button = card.querySelector(".card-toggle");
    if (button.getAttribute("aria-expanded") === "true") button.click();
    var start = performance.now();
    button.click();
    return new Promise(function (resolve) {
      setTimeout(function () {
        requestAnimationFrame(function () {
          resolve({
            wall: performance.now() - start,
            h: panel.getBoundingClientRect().height
          });
        });
      }, 300);
    });
  });
  expect(live.h / sought.full).toBeGreaterThan(0.95);
  expect(live.wall).toBeGreaterThan(280);
  expect(live.wall).toBeLessThan(1500);
});

test("reduced motion opens the detail at once", async function ({ page }) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await settle(page);
  var result = await page.evaluate(function () {
    var card = document.querySelector('.card[data-id="vinland"]');
    var panel = card.querySelector(".card-panel");
    var button = card.querySelector(".card-toggle");
    button.click();
    var open = panel.getBoundingClientRect().height;
    var duration = getComputedStyle(panel).transitionDuration;
    var spring = getComputedStyle(card).transitionDuration;
    return { open: open, duration: duration, spring: spring };
  });
  expect(result.open).toBeGreaterThan(80);
  expect(result.duration === "0s" || result.duration === "0ms").toBe(true);
  expect(result.spring === "0s" || result.spring === "0ms").toBe(true);
});

test("previews sit beside the text", async function ({ page }) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await settle(page);

  await expect(card(page, "vinland").locator(".preview-img")).toHaveAttribute("src", /01-home-hybrid\.webp/);
  await expect(card(page, "rabbit-hole").locator(".preview-img")).toHaveAttribute("src", /demo-poster\.webp/);
  await expect(card(page, "research-discovery-knowledge-graph").locator(".preview-mark")).toHaveText("Example");
  await expect(card(page, "michigan-online").locator(".preview-mark")).toHaveText("Example");

  var overlap = await page.locator(".card").evaluateAll(function (cards) {
    function box(node) {
      var r = node.getBoundingClientRect();
      return { x: r.x, y: r.y, r: r.right, b: r.bottom, w: r.width, h: r.height };
    }
    return cards.map(function (el) {
      var preview = box(el.querySelector(".card-preview"));
      var nodes = el.querySelectorAll(".card-title, .card-org, .card-teaser, .card-tags, .card-date");
      var hit = false;
      var i = 0;
      while (i < nodes.length) {
        var text = box(nodes[i]);
        var w = Math.min(preview.r, text.r) - Math.max(preview.x, text.x);
        var h = Math.min(preview.b, text.b) - Math.max(preview.y, text.y);
        if (w > 1 && h > 1) hit = true;
        i += 1;
      }
      return { id: el.getAttribute("data-id"), hit: hit, w: preview.w, h: preview.h };
    });
  });
  overlap.forEach(function (item) {
    expect(item.hit).toBe(false);
    expect(item.w).toBe(190);
    expect(item.h).toBe(124);
  });

  await page.setViewportSize({ width: 390, height: 844 });
  var phone = await page.locator(".card-preview").first().evaluate(function (el) {
    var r = el.getBoundingClientRect();
    return { w: r.width, h: r.height };
  });
  expect(phone.w).toBe(96);
  expect(phone.h).toBe(72);
});

test("the bar is 96 percent navy with a 10px blur", async function ({ page }) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#work");
  await settle(page);
  var bar = await page.locator("[data-bar]").evaluate(function (el) {
    var style = getComputedStyle(el);
    return { background: style.backgroundColor, blur: style.backdropFilter || style.webkitBackdropFilter };
  });
  expect(bar.background.replace(/\s/g, "")).toContain("0.96");
  expect(bar.blur).toContain("blur(10px)");
  var top = await page.locator("#work .section-head").evaluate(function (el) {
    return el.getBoundingClientRect().top;
  });
  expect(top).toBeGreaterThanOrEqual(72);
});

test("Vinland carousel moves slides and the lightbox closes on Escape", async function ({ page }) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await settle(page);
  var root = card(page, "vinland");
  await root.locator(".card-toggle").click();
  var dots = root.locator(".demo-strip-dot");
  await expect(dots).toHaveCount(3);
  await expect(dots.nth(0)).toHaveAttribute("aria-selected", "true");
  await root.locator(".demo-strip-btn").nth(1).click();
  await expect(dots.nth(1)).toHaveAttribute("aria-selected", "true");
  await dots.nth(2).click();
  await expect(dots.nth(2)).toHaveAttribute("aria-selected", "true");
  await root.locator(".demo-zoom").first().click();
  var dialog = page.locator(".lightbox");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("img")).toHaveAttribute("alt", /Vinland phone Home/);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("a failed works.json fetch shows the GitHub link and does not throw", async function ({ page }) {
  var errors = [];
  page.on("pageerror", function (err) {
    errors.push(String(err));
  });
  page.on("console", function (msg) {
    if (msg.type() !== "error") return;
    var text = msg.text();
    if (text.indexOf("works.json") !== -1 || text.indexOf("Failed to load resource") !== -1) return;
    errors.push(text);
  });
  await page.route("**/data/works.json", function (route) {
    route.abort();
  });
  await page.goto("/");
  var note = page.locator(".list-error");
  await expect(note).toBeVisible();
  await expect(note).toContainText("The work list did not load.");
  await expect(note.locator("a")).toHaveAttribute("href", DATA_HREF);
  expect(errors).toEqual([]);
});

test("a script string in a title renders as text", async function ({ page }) {
  await page.route("**/data/works.json", async function (route) {
    var body = JSON.parse(JSON.stringify(works));
    body.entries[0].title = "<script>alert(1)</script>";
    await route.fulfill({ json: body });
  });
  await page.goto("/");
  await settle(page);
  var title = card(page, works.entries[0].id).locator(".card-title");
  await expect(title).toHaveText("<script>alert(1)</script>");
  var injected = await page.locator("#work-list script").count();
  expect(injected).toBe(0);
});

test("reduced motion skips the hover spring and the Rabbit Hole autoplay", async function ({ page }) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await settle(page);
  var rabbit = card(page, "rabbit-hole");
  await rabbit.locator(".card-toggle").hover();
  var motion = await rabbit.evaluate(function (el) {
    var style = getComputedStyle(el);
    return { transform: style.transform, duration: style.transitionDuration };
  });
  expect(motion.transform === "none" || motion.transform === "matrix(1, 0, 0, 1, 0, 0)").toBe(true);
  expect(motion.duration === "0s" || motion.duration === "0ms").toBe(true);
  await rabbit.locator(".card-toggle").click();
  var video = rabbit.locator("video");
  await expect(video).toHaveCount(1);
  await page.waitForTimeout(400);
  var paused = await video.evaluate(function (el) {
    return { paused: el.paused, autoplay: el.autoplay };
  });
  expect(paused.paused).toBe(true);
  expect(paused.autoplay).toBe(false);
});

test("no horizontal scroll at 360 and the first tab stop is the skip link", async function ({ page }) {
  var errors = [];
  page.on("pageerror", function (err) {
    errors.push(String(err));
  });
  page.on("console", function (msg) {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await settle(page);
  await page.keyboard.press("Tab");
  await expect(page.locator(".skip")).toBeFocused();
  var overflow = await page.evaluate(function () {
    return document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1;
  });
  expect(overflow).toBe(true);
  expect(errors).toEqual([]);
});

test("wide desktop uses the rail and the phone stays one column", async function ({ page }) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await settle(page);
  var desk = await page.evaluate(function () {
    var inner = document.querySelector("#work .panel-inner");
    var head = document.querySelector("#work .section-head");
    var list = document.querySelector("#work-list");
    var card = document.querySelector(".card");
    var name = document.querySelector(".hero-name");
    var ir = inner.getBoundingClientRect();
    var hr = head.getBoundingClientRect();
    var lr = list.getBoundingClientRect();
    var cr = card.getBoundingClientRect();
    var nr = name.getBoundingClientRect();
    return {
      container: Math.round(ir.width),
      containerLeft: Math.round(ir.left),
      headLeft: Math.round(hr.left),
      listLeft: Math.round(lr.left),
      cardLeft: Math.round(cr.left),
      cardWidth: Math.round(cr.width),
      nameLeft: Math.round(nr.left),
    };
  });
  console.log("LAYOUT 1440x900 " + JSON.stringify(desk));
  expect(desk.container).toBeLessThanOrEqual(1240);
  expect(desk.container).toBeGreaterThan(1200);
  expect(Math.abs(desk.containerLeft - (1440 - desk.container) / 2)).toBeLessThan(2);
  expect(Math.abs(desk.headLeft - desk.containerLeft)).toBeLessThan(2);
  expect(desk.listLeft).toBeGreaterThanOrEqual(desk.headLeft + 280);
  expect(desk.cardLeft).toBeGreaterThan(desk.headLeft);
  expect(Math.abs(desk.nameLeft - desk.containerLeft)).toBeLessThan(2);

  await page.setViewportSize({ width: 390, height: 844 });
  var phone = await page.evaluate(function () {
    var inner = document.querySelector("#work .panel-inner");
    var head = document.querySelector("#work .section-head");
    var card = document.querySelector(".card");
    var ir = inner.getBoundingClientRect();
    var hr = head.getBoundingClientRect();
    var cr = card.getBoundingClientRect();
    return {
      container: Math.round(ir.width),
      headLeft: Math.round(hr.left),
      cardLeft: Math.round(cr.left),
      cardWidth: Math.round(cr.width),
    };
  });
  console.log("LAYOUT 390x844 " + JSON.stringify(phone));
  expect(Math.abs(phone.cardLeft - phone.headLeft)).toBeLessThan(2);
  expect(phone.cardWidth).toBeLessThanOrEqual(phone.container + 1);
});
