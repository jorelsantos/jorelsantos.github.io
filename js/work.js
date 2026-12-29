const tabs = document.querySelectorAll(".filters [data-filter]");
const cards = document.querySelectorAll(".grid .card");
const empty = document.querySelector(".empty");
const count = document.querySelector("[data-count]");

function setTabStop(target) {
  tabs.forEach((tab) => {
    tab.tabIndex = tab === target ? 0 : -1;
  });
}

function applyFilter(filter) {
  let visible = 0;
  cards.forEach((card) => {
    const category = card.getAttribute("data-category");
    const show = filter === "all" || category === filter;
    card.hidden = !show;
    if (show) visible += 1;
  });
  if (empty) empty.hidden = visible !== 0;
  if (count) {
    const label = visible === 1 ? "PROJECT" : "PROJECTS";
    count.textContent = String(visible).padStart(2, "0") + " " + label;
  }
  tabs.forEach((tab) => {
    const on = tab.getAttribute("data-filter") === filter;
    tab.setAttribute("aria-selected", on ? "true" : "false");
    tab.tabIndex = on ? 0 : -1;
  });
}

tabs.forEach((tab, index) => {
  tab.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const step = event.key === "ArrowRight" ? 1 : -1;
    const next = tabs[(index + step + tabs.length) % tabs.length];
    setTabStop(next);
    next.focus();
  });
  tab.addEventListener("click", () => {
    applyFilter(tab.getAttribute("data-filter") || "all");
  });
});

applyFilter("all");
