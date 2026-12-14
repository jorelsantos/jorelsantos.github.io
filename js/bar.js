var HIDDEN = "hidden";
var SHOWN = "shown";

var ui = { bar: HIDDEN };

function render(els) {
  var shown = ui.bar === SHOWN;
  els.root.classList.toggle("is-in", shown);
  if (shown) {
    els.root.removeAttribute("inert");
    els.root.removeAttribute("aria-hidden");
  } else {
    els.root.setAttribute("inert", "");
    els.root.setAttribute("aria-hidden", "true");
    els.menu.open = false;
    if (els.root.contains(document.activeElement)) {
      document.activeElement.blur();
    }
  }
}

function sync(els) {
  var hero = document.querySelector(".hero");
  var limit = hero ? hero.offsetHeight * 0.14 : 80;
  var next = window.scrollY > limit ? SHOWN : HIDDEN;
  if (next === ui.bar) return;
  ui.bar = next;
  render(els);
}

var root = document.querySelector("[data-bar]");
var menu = document.querySelector("[data-menu]");

if (root && menu) {
  var els = { root: root, menu: menu };
  var ticking = false;
  render(els);
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      sync(els);
    });
  }, { passive: true });
  window.addEventListener("resize", function () {
    sync(els);
  });
  sync(els);
}
