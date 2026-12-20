const tabs = document.querySelectorAll(".filters [data-filter]");
const cards = document.querySelectorAll(".grid .card");
const empty = document.querySelector(".empty");
const count = document.querySelector("[data-count]");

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
  });
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    applyFilter(tab.getAttribute("data-filter") || "all");
  });
});

applyFilter("all");
