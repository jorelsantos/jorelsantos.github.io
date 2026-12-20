const dialog = document.querySelector(".lightbox");
const dialogImg = dialog && dialog.querySelector("img");

if (dialog && dialogImg && typeof dialog.showModal === "function") {
  document.querySelectorAll(".gallery .shot").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const img = link.querySelector("img");
      dialogImg.src = link.getAttribute("href") || "";
      dialogImg.alt = img ? img.alt : "";
      dialog.showModal();
    });
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog || event.target === dialogImg) dialog.close();
  });
  dialog.addEventListener("close", () => {
    dialogImg.removeAttribute("src");
  });
}
