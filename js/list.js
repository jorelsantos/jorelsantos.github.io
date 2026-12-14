import { dateLabel, sortEntries } from "./works-model.js";
import { buildStrip, mountMedia, syncVideos } from "./media.js";

var DATA_HREF = "https://github.com/jorelsantos/jorelsantos.github.io/blob/redesign/data/works.json";

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function finePointer() {
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

function line(kicker, text) {
  var block = document.createElement("div");
  block.className = "card-line";
  var label = document.createElement("p");
  label.className = "card-kicker";
  label.textContent = kicker;
  var body = document.createElement("p");
  body.className = "card-prose";
  body.textContent = text;
  block.appendChild(label);
  block.appendChild(body);
  return block;
}

function renderPreview(entry) {
  var box = document.createElement("span");
  box.className = "card-preview";
  var preview = entry.preview || {};
  if (typeof preview.src === "string" && preview.src) {
    var img = document.createElement("img");
    img.className = "preview-img";
    img.src = preview.src;
    img.alt = typeof preview.alt === "string" ? preview.alt : "";
    if (preview.width) img.width = preview.width;
    if (preview.height) img.height = preview.height;
    img.loading = "lazy";
    img.decoding = "async";
    box.appendChild(img);
    return box;
  }
  var tile = document.createElement("span");
  tile.className = "preview-tile";
  var mark = document.createElement("span");
  mark.className = "preview-mark";
  mark.textContent = "Example";
  tile.appendChild(mark);
  box.appendChild(tile);
  return box;
}

function renderCard(entry) {
  var card = document.createElement("article");
  card.className = "card";
  card.setAttribute("data-id", entry.id);

  var heading = document.createElement("h3");
  heading.className = "card-heading";
  var button = document.createElement("button");
  button.type = "button";
  button.className = "card-toggle";
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", "detail-" + entry.id);

  var top = document.createElement("span");
  top.className = "card-top";

  var date = document.createElement("span");
  date.className = "card-date";
  date.textContent = dateLabel(entry.start, entry.end);

  var copy = document.createElement("span");
  copy.className = "card-copy";
  var title = document.createElement("span");
  title.className = "card-title";
  title.textContent = entry.title;
  var org = document.createElement("span");
  org.className = "card-org";
  org.textContent = typeof entry.org === "string" ? entry.org : "";
  var tags = document.createElement("span");
  tags.className = "card-tags";
  var tagList = Array.isArray(entry.tags) ? entry.tags : [];
  var t = 0;
  while (t < tagList.length) {
    var chip = document.createElement("span");
    chip.className = "chip";
    chip.textContent = String(tagList[t]);
    tags.appendChild(chip);
    t += 1;
  }
  var teaser = document.createElement("span");
  teaser.className = "card-teaser";
  teaser.textContent = typeof entry.teaser === "string" ? entry.teaser : "";
  var affordance = document.createElement("span");
  affordance.className = "card-affordance";
  affordance.textContent = "Open details";
  copy.appendChild(title);
  copy.appendChild(org);
  copy.appendChild(tags);
  copy.appendChild(teaser);
  copy.appendChild(affordance);

  top.appendChild(date);
  top.appendChild(copy);
  top.appendChild(renderPreview(entry));
  button.appendChild(top);
  heading.appendChild(button);

  var panel = document.createElement("div");
  panel.className = "card-panel";
  panel.id = "detail-" + entry.id;
  panel.setAttribute("inert", "");
  panel.setAttribute("aria-hidden", "true");
  var inner = document.createElement("div");
  inner.className = "card-panel-inner";
  var body = document.createElement("div");
  body.className = "card-panel-body";
  var detail = entry.detail || {};
  body.appendChild(line("Context", typeof detail.context === "string" ? detail.context : ""));
  body.appendChild(line("What I did", typeof detail.did === "string" ? detail.did : ""));
  body.appendChild(line("Results", typeof detail.results === "string" ? detail.results : ""));
  if (Array.isArray(entry.stack) && entry.stack.length) {
    var stack = document.createElement("p");
    stack.className = "card-line card-stack";
    stack.textContent = entry.stack.join(" \u00B7 ");
    body.appendChild(stack);
  }
  var strip = buildStrip(entry);
  if (strip) body.appendChild(strip);
  inner.appendChild(body);
  panel.appendChild(inner);

  card.appendChild(heading);
  card.appendChild(panel);

  button.addEventListener("click", function () {
    var open = button.getAttribute("aria-expanded") !== "true";
    setExpanded(card, open);
  });
  return card;
}

var OPEN_EASE = "cubic-bezier(0.45, 0.05, 0.55, 1)";

function animatePanel(panel, from, to, duration, easing) {
  if (panel._anim) {
    panel._anim.cancel();
    panel._anim = null;
  }
  if (reducedMotion() || typeof panel.animate !== "function") {
    panel.style.height = "";
    return;
  }
  panel.style.height = from + "px";
  var anim = panel.animate(
    [{ height: from + "px" }, { height: to + "px" }],
    { duration: duration, easing: easing, fill: "forwards" }
  );
  panel._anim = anim;
  anim.onfinish = function () {
    if (panel._anim !== anim) return;
    panel._anim = null;
    panel.style.height = "";
    anim.cancel();
  };
}

function setExpanded(card, open) {
  var button = card.querySelector(".card-toggle");
  var panel = card.querySelector(".card-panel");
  var label = card.querySelector(".card-affordance");
  button.setAttribute("aria-expanded", open ? "true" : "false");
  label.textContent = open ? "Close details" : "Open details";
  card._openToken = (card._openToken || 0) + 1;
  var token = card._openToken;
  var from = panel.getBoundingClientRect().height;
  if (open) {
    card.classList.remove("is-shut");
    card.classList.add("is-open");
    if (reducedMotion()) card.classList.remove("is-opening");
    else card.classList.add("is-opening");
    panel.removeAttribute("inert");
    panel.removeAttribute("aria-hidden");
    animatePanel(panel, from, panel.querySelector(".card-panel-inner").scrollHeight, 280, OPEN_EASE);
    if (!reducedMotion()) {
      window.setTimeout(function () {
        if (card._openToken === token && card.classList.contains("is-open")) {
          card.classList.remove("is-opening");
        }
      }, 640);
    }
  } else {
    card.classList.remove("is-open");
    card.classList.remove("is-opening");
    card.classList.add("is-shut");
    animatePanel(panel, from, 0, 240, "cubic-bezier(0.4, 0, 0.2, 1)");
    panel.setAttribute("inert", "");
    panel.setAttribute("aria-hidden", "true");
  }
  syncVideos(card);
}

function showLoadError(mount) {
  var note = document.createElement("p");
  note.className = "list-error";
  note.appendChild(document.createTextNode("The work list did not load. "));
  var link = document.createElement("a");
  link.href = DATA_HREF;
  link.textContent = "Read the data file on GitHub";
  note.appendChild(link);
  note.appendChild(document.createTextNode("."));
  mount.appendChild(note);
}

function renderList(mount, entries) {
  var visible = sortEntries(entries.filter(function (entry) {
    return entry && entry.hidden !== true && typeof entry.id === "string" && typeof entry.title === "string";
  }));
  var i = 0;
  while (i < visible.length) {
    mount.appendChild(renderCard(visible[i]));
    i += 1;
  }
}

var hovered = null;

function publishHover() {
  var host = document.getElementById("work");
  if (!host) return;
  if (!hovered) {
    host.style.setProperty("--h1-strength", "0");
    host.style.removeProperty("--h1-x");
    host.style.removeProperty("--h1-y");
    host.style.removeProperty("--h1-w");
    host.style.removeProperty("--h1-h");
    return;
  }
  var rect = hovered.getBoundingClientRect();
  host.style.setProperty("--h1-x", rect.left + "px");
  host.style.setProperty("--h1-y", rect.top + "px");
  host.style.setProperty("--h1-w", rect.width + "px");
  host.style.setProperty("--h1-h", rect.height + "px");
  host.style.setProperty("--h1-strength", "1");
}

function elementFrom(node) {
  if (!node || node.nodeType !== 1) return null;
  return node;
}

function cardFrom(node) {
  var el = elementFrom(node);
  if (!el || !el.closest) return null;
  return el.closest(".card");
}

function setHover(card) {
  if (hovered === card) {
    publishHover();
    return;
  }
  if (hovered) hovered.removeAttribute("data-hover");
  hovered = card;
  if (card) card.setAttribute("data-hover", "1");
  publishHover();
}

var mount = document.querySelector("[data-mount=work-list]");
if (mount) {
  mount.addEventListener("pointerover", function (event) {
    if (!finePointer()) return;
    var card = cardFrom(event.target);
    if (!card || !mount.contains(card)) return;
    setHover(card);
  });
  mount.addEventListener("pointerout", function (event) {
    var card = cardFrom(event.target);
    if (!card || card !== hovered) return;
    var next = cardFrom(event.relatedTarget);
    if (next === card) return;
    if (next && mount.contains(next)) {
      setHover(next);
      return;
    }
    setHover(null);
  });
  window.addEventListener("scroll", publishHover, { passive: true });
  window.addEventListener("resize", publishHover);

  fetch("data/works.json")
    .then(function (res) {
      if (!res.ok) throw new Error("status " + res.status);
      return res.json();
    })
    .then(function (data) {
      var entries = data && Array.isArray(data.entries) ? data.entries : [];
      renderList(mount, entries);
      mountMedia(mount);
    })
    .catch(function () {
      showLoadError(mount);
    });
}
