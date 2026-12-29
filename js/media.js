const dialog = document.querySelector(".lightbox");
const dialogImg = dialog && dialog.querySelector("img");

if (dialog && dialogImg && typeof dialog.showModal === "function") {
  let opener;
  const close = dialog.querySelector("button");
  document.querySelectorAll(".gallery .shot, button.screen").forEach((trigger) => {
    const img = trigger.querySelector("img");
    trigger.setAttribute("aria-haspopup", "dialog");
    if (trigger.matches("button")) trigger.setAttribute("aria-label", "Enlarge: " + img.alt);
    trigger.addEventListener("click", (event) => {
      event.preventDefault();
      opener = trigger;
      dialogImg.src = trigger.href || img.currentSrc || img.src;
      dialogImg.alt = img.alt;
      dialog.showModal();
    });
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog || event.target === dialogImg || event.target === close) dialog.close();
  });
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    dialogImg.removeAttribute("src");
    opener?.focus({ preventScroll: true });
    opener = null;
  });
}
