(() => {
  const menuButton = document.querySelector(".menu-toggle");
  const nav = document.querySelector("#site-nav");

  if (menuButton && nav) {
    menuButton.addEventListener("click", () => {
      const open = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!open));
      menuButton.setAttribute("aria-label", open ? "Open navigation" : "Close navigation");
      nav.classList.toggle("is-open", !open);
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        menuButton.setAttribute("aria-expanded", "false");
        menuButton.setAttribute("aria-label", "Open navigation");
        nav.classList.remove("is-open");
      });
    });
  }

  const year = document.querySelector("#year");
  if (year) year.textContent = String(new Date().getFullYear());

  const items = document.querySelectorAll(".reveal");
  const heroName = document.querySelector(".hero-name");
  if (heroName && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    heroName.querySelectorAll("span").forEach((letter) => { letter.style.opacity = "1"; });
  }
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion || !("IntersectionObserver" in window)) {
    items.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver((entries, activeObserver) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        activeObserver.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: "0px 0px -45px 0px"
  });

  items.forEach((item) => observer.observe(item));

  // Gentle 3D camera response on desktop; touch and reduced-motion users stay static.
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (canHover && !reduceMotion) {
    const heroVisual = document.querySelector(".hero-visual");
    const heroFrame = heroVisual?.querySelector(".visual-frame");
    if (heroVisual && heroFrame) {
      heroVisual.addEventListener("pointermove", (event) => {
        const bounds = heroVisual.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - 0.5;
        const y = (event.clientY - bounds.top) / bounds.height - 0.5;
        heroFrame.style.transform = `perspective(1000px) rotateX(${-y * 3}deg) rotateY(${x * 4}deg) rotate(1deg)`;
      });
      heroVisual.addEventListener("pointerleave", () => {
        heroFrame.style.removeProperty("transform");
      });
    }
  }

})();