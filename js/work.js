import { prepareStory } from "./friends.js";

const tabs = document.querySelectorAll(".filters [data-filter]");
const cards = document.querySelectorAll(".work-lists .card");
const collections = document.querySelectorAll(".work-lists > section");

function setTabStop(target) {
  tabs.forEach((tab) => {
    tab.tabIndex = tab === target ? 0 : -1;
  });
}

function applyFilter(filter) {
  cards.forEach((card) => {
    const category = card.getAttribute("data-category");
    card.hidden = !(filter === "all" || category === filter);
  });
  collections.forEach((section) => {
    section.hidden = section.querySelectorAll(".card:not([hidden])").length === 0;
  });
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

document.querySelectorAll(".read[aria-controls]").forEach((button) => {
  const dialog = document.getElementById(button.getAttribute("aria-controls"));
  if (!dialog || typeof dialog.showModal !== "function") return;
  const close = dialog.querySelector("button");
  button.addEventListener("click", () => {
    dialog.showModal();
    dialog.scrollTop = 0;
  });
  close?.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    button.focus({ preventScroll: true });
  });
});

const friendsButton = document.querySelector('[aria-label="View project for FRIENDS Fall Break"]');
if (friendsButton) {
  const open = prepareStory(friendsButton);
  friendsButton.addEventListener("click", () => open());
}
