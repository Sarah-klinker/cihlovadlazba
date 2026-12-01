(function () {
  const lightbox = document.getElementById("gallery-lightbox");
  if (!lightbox) return;

  const images = Array.from(
    document.querySelectorAll(".gallery-stack .gallery-item img")
  );
  if (!images.length) return;

  const imageEl = lightbox.querySelector(".lightbox__image");
  const captionEl = lightbox.querySelector(".lightbox__caption");
  const counterEl = lightbox.querySelector(".lightbox__counter");
  const prevBtn = lightbox.querySelector(".lightbox__nav--prev");
  const nextBtn = lightbox.querySelector(".lightbox__nav--next");
  const closeBtn = lightbox.querySelector(".lightbox__close");

  let currentIndex = 0;

  function getCaption(index) {
    const group = images[index].closest(".gallery-group");
    return group?.querySelector(".gallery-group-title")?.textContent?.trim() ?? "";
  }

  function fullSrc(img) {
    return img.getAttribute("data-full") || img.currentSrc || img.src;
  }

  function updateView() {
    const source = images[currentIndex];
    imageEl.src = fullSrc(source);
    imageEl.alt = source.alt;
    captionEl.textContent = getCaption(currentIndex);
    counterEl.textContent = `${currentIndex + 1} / ${images.length}`;
    prevBtn.disabled = currentIndex === 0;
    nextBtn.disabled = currentIndex === images.length - 1;
  }

  function open(index) {
    currentIndex = index;
    updateView();
    if (!lightbox.open) lightbox.showModal();
    closeBtn.focus();
  }

  function close() {
    if (lightbox.open) lightbox.close();
  }

  function showPrev() {
    if (currentIndex > 0) {
      currentIndex -= 1;
      updateView();
    }
  }

  function showNext() {
    if (currentIndex < images.length - 1) {
      currentIndex += 1;
      updateView();
    }
  }

  images.forEach((img, index) => {
    const item = img.closest(".gallery-item");
    if (!item) return;

    item.addEventListener("click", () => open(index));
    item.setAttribute("role", "button");
    item.setAttribute("tabindex", "0");
    item.setAttribute(
      "aria-label",
      `Zvětšit fotografii ${index + 1} z ${images.length}`
    );

    item.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open(index);
      }
    });
  });

  prevBtn.addEventListener("click", showPrev);
  nextBtn.addEventListener("click", showNext);
  closeBtn.addEventListener("click", close);

  lightbox.addEventListener("close", () => {
    imageEl.removeAttribute("src");
  });

  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) close();
  });

  lightbox.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showPrev();
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      showNext();
    }
  });
})();
