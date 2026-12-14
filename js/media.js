var watched = [];

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function cardIsOpen(node) {
  var card = node.closest(".card");
  return !!(card && card.classList.contains("is-open"));
}

function playIfVisible(video) {
  var rect = video.getBoundingClientRect();
  var visible = rect.height > 8 && rect.bottom > 0 && rect.top < window.innerHeight;
  if (cardIsOpen(video) && visible && !reducedMotion()) {
    var pending = video.play();
    if (pending && typeof pending.catch === "function") pending.catch(function () {});
    return;
  }
  video.pause();
}

var videoObserver = null;

function observer() {
  if (videoObserver) return videoObserver;
  if (typeof IntersectionObserver !== "function") return null;
  videoObserver = new IntersectionObserver(function (entries) {
    var i = 0;
    while (i < entries.length) {
      playIfVisible(entries[i].target);
      i += 1;
    }
  }, { threshold: 0.35 });
  return videoObserver;
}

export function syncVideos(root) {
  var videos = root.querySelectorAll("video");
  var i = 0;
  while (i < videos.length) {
    playIfVisible(videos[i]);
    i += 1;
  }
}

function watch(video) {
  if (watched.indexOf(video) !== -1) return;
  watched.push(video);
  var eyes = observer();
  if (eyes) eyes.observe(video);
}

function addImage(item) {
  var figure = document.createElement("figure");
  figure.className = "demo demo--shot";
  if (item.frame === "phone") figure.className += " demo--phone";
  var button = document.createElement("button");
  button.type = "button";
  button.className = "demo-zoom";
  if (typeof item.zoomLabel === "string") button.setAttribute("aria-label", item.zoomLabel);
  var img = document.createElement("img");
  img.src = item.src;
  img.alt = typeof item.alt === "string" ? item.alt : "";
  if (item.width) img.width = item.width;
  if (item.height) img.height = item.height;
  img.loading = "lazy";
  img.decoding = "async";
  button.appendChild(img);
  figure.appendChild(button);
  if (typeof item.caption === "string" && item.caption) {
    var caption = document.createElement("figcaption");
    caption.textContent = item.caption;
    figure.appendChild(caption);
  }
  return figure;
}

function addVideo(item) {
  var figure = document.createElement("figure");
  figure.className = "demo demo--video";
  var video = document.createElement("video");
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.setAttribute("playsinline", "");
  video.preload = "none";
  if (typeof item.poster === "string") video.poster = item.poster;
  if (typeof item.alt === "string") video.setAttribute("aria-label", item.alt);
  var sources = Array.isArray(item.sources) ? item.sources : [];
  var i = 0;
  while (i < sources.length) {
    var source = document.createElement("source");
    source.src = sources[i].src;
    source.type = sources[i].type;
    video.appendChild(source);
    i += 1;
  }
  figure.appendChild(video);
  return figure;
}

export function buildStrip(entry) {
  var media = Array.isArray(entry.media) ? entry.media : [];
  if (!media.length) return null;
  var carousel = entry.carousel || {};
  var strip = document.createElement("div");
  strip.className = "demo-strip card-line";
  strip.setAttribute("role", "region");
  strip.setAttribute("aria-roledescription", "carousel");
  if (typeof carousel.label === "string") strip.setAttribute("aria-label", carousel.label);

  var track = document.createElement("div");
  track.className = "demo-stack";
  var i = 0;
  while (i < media.length) {
    var item = media[i];
    var figure = item && item.type === "video" ? addVideo(item) : addImage(item);
    track.appendChild(figure);
    i += 1;
  }
  strip.appendChild(track);

  var controls = document.createElement("div");
  controls.className = "demo-strip-controls";
  var prev = document.createElement("button");
  prev.type = "button";
  prev.className = "demo-strip-btn";
  prev.setAttribute("data-demo-dir", "-1");
  prev.setAttribute("aria-label", typeof carousel.prevLabel === "string" ? carousel.prevLabel : "Previous");
  prev.textContent = "\u2039";
  var dots = document.createElement("div");
  dots.className = "demo-strip-dots";
  dots.setAttribute("role", "tablist");
  if (typeof carousel.positionLabel === "string") dots.setAttribute("aria-label", carousel.positionLabel);
  i = 0;
  while (i < media.length) {
    var dot = document.createElement("button");
    dot.type = "button";
    dot.className = "demo-strip-dot" + (i === 0 ? " is-active" : "");
    dot.setAttribute("role", "tab");
    dot.setAttribute("aria-selected", i === 0 ? "true" : "false");
    dot.setAttribute("data-demo-i", String(i));
    if (media[i] && typeof media[i].dotLabel === "string") dot.setAttribute("aria-label", media[i].dotLabel);
    dots.appendChild(dot);
    i += 1;
  }
  var next = document.createElement("button");
  next.type = "button";
  next.className = "demo-strip-btn";
  next.setAttribute("data-demo-dir", "1");
  next.setAttribute("aria-label", typeof carousel.nextLabel === "string" ? carousel.nextLabel : "Next");
  next.textContent = "\u203A";
  controls.appendChild(prev);
  controls.appendChild(dots);
  controls.appendChild(next);
  strip.appendChild(controls);

  if (typeof entry.mediaHint === "string" && entry.mediaHint) {
    var hint = document.createElement("p");
    hint.className = "demo-strip-hint";
    hint.textContent = entry.mediaHint;
    strip.appendChild(hint);
  }
  return strip;
}

function slidesOf(strip) {
  var track = strip.querySelector(".demo-stack");
  if (!track) return { track: null, slides: [] };
  return { track: track, slides: track.querySelectorAll(".demo") };
}

function indexFromScroll(track, slides) {
  var mid = track.scrollLeft + track.clientWidth / 2;
  var best = 0;
  var bestDist = Infinity;
  var i = 0;
  while (i < slides.length) {
    var el = slides[i];
    var center = el.offsetLeft + el.offsetWidth / 2;
    var dist = Math.abs(center - mid);
    if (dist < bestDist) {
      bestDist = dist;
      best = i;
    }
    i += 1;
  }
  return best;
}

function setActive(strip, index) {
  var dots = strip.querySelectorAll(".demo-strip-dot");
  var i = 0;
  while (i < dots.length) {
    var on = i === index;
    dots[i].classList.toggle("is-active", on);
    dots[i].setAttribute("aria-selected", on ? "true" : "false");
    i += 1;
  }
}

function goTo(strip, index) {
  var parts = slidesOf(strip);
  if (!parts.track || !parts.slides.length) return;
  if (index < 0) index = 0;
  if (index > parts.slides.length - 1) index = parts.slides.length - 1;
  var el = parts.slides[index];
  var left = el.offsetLeft - (parts.track.clientWidth - el.offsetWidth) / 2;
  parts.track.scrollTo({ left: left, behavior: reducedMotion() ? "auto" : "smooth" });
  setActive(strip, index);
}

export function mountMedia(root) {
  var dialog = document.querySelector(".lightbox");
  var dialogImg = dialog ? dialog.querySelector("img") : null;
  if (dialog && !dialogImg) {
    dialogImg = document.createElement("img");
    dialogImg.alt = "";
    dialog.appendChild(dialogImg);
  }
  var videos = root.querySelectorAll("video");
  var i = 0;
  while (i < videos.length) {
    watch(videos[i]);
    i += 1;
  }

  root.addEventListener("click", function (event) {
    var zoom = event.target.closest(".demo-zoom");
    if (zoom) {
      var img = zoom.querySelector("img");
      if (img && dialog && dialogImg && typeof dialog.showModal === "function") {
        dialogImg.src = img.currentSrc || img.src;
        dialogImg.alt = img.alt || "";
        dialog.showModal();
      }
      return;
    }
    var arrow = event.target.closest(".demo-strip-btn");
    if (arrow) {
      var strip = arrow.closest(".demo-strip");
      var parts = slidesOf(strip);
      var dir = parseInt(arrow.getAttribute("data-demo-dir"), 10) || 0;
      goTo(strip, indexFromScroll(parts.track, parts.slides) + dir);
      return;
    }
    var dot = event.target.closest(".demo-strip-dot");
    if (dot) {
      goTo(dot.closest(".demo-strip"), parseInt(dot.getAttribute("data-demo-i"), 10) || 0);
    }
  });

  root.addEventListener("scroll", function (event) {
    var track = event.target;
    if (!track.classList || !track.classList.contains("demo-stack")) return;
    var strip = track.closest(".demo-strip");
    var parts = slidesOf(strip);
    setActive(strip, indexFromScroll(parts.track, parts.slides));
  }, true);

  if (dialog) {
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", function () {
      if (dialogImg) dialogImg.removeAttribute("src");
    });
  }
}
