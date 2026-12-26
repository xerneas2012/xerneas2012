(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const menuButton = document.querySelector(".menu-toggle");
  const nav = document.querySelector("#site-nav");

  const closeMenu = () => {
    if (!menuButton || !nav) return;
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open navigation");
    nav.classList.remove("is-open");
  };

  if (menuButton && nav) {
    menuButton.addEventListener("click", () => {
      const open = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!open));
      menuButton.setAttribute("aria-label", open ? "Open navigation" : "Close navigation");
      nav.classList.toggle("is-open", !open);
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });

    document.addEventListener("click", (event) => {
      if (!nav.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
    });
  }

  const year = document.querySelector("#year");
  if (year) year.textContent = String(new Date().getFullYear());

  const revealItems = [...document.querySelectorAll(".reveal")];
  revealItems.forEach((item) => {
    const siblings = item.parentElement
      ? [...item.parentElement.querySelectorAll(":scope > .reveal")]
      : [];
    const index = siblings.indexOf(item);
    item.style.setProperty("--reveal-delay", `${Math.min(index, 4) * 90}ms`);
  });

  const showAll = () => revealItems.forEach((item) => item.classList.add("is-visible"));

  if (reduceMotion || !("IntersectionObserver" in window)) {
    showAll();
  } else {
    const observer = new IntersectionObserver((entries, activeObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        activeObserver.unobserve(entry.target);
      });
    }, {
      threshold: 0.08,
      rootMargin: "0px 0px -36px 0px"
    });

    revealItems.forEach((item) => observer.observe(item));
  }

  // Pointer depth is deliberately limited to mouse/trackpad devices.
  // Touchscreens, keyboard users and reduced-motion users get a stable layout.
  if (finePointer && !reduceMotion) {
    const heroVisual = document.querySelector(".hero-visual");
    const heroFrame = heroVisual?.querySelector(".visual-frame");
    let frameRequest = 0;

    if (heroVisual && heroFrame) {
      heroVisual.addEventListener("pointermove", (event) => {
        const bounds = heroVisual.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - 0.5;
        const y = (event.clientY - bounds.top) / bounds.height - 0.5;

        cancelAnimationFrame(frameRequest);
        frameRequest = requestAnimationFrame(() => {
          heroFrame.style.transform =
            `perspective(900px) rotateX(${-y * 2.5}deg) rotateY(${x * 3}deg) rotate(1deg)`;
        });
      });

      heroVisual.addEventListener("pointerleave", () => {
        cancelAnimationFrame(frameRequest);
        heroFrame.style.removeProperty("transform");
      });
    }
  }

  // Avoid leaving a mobile menu open after the page is restored from cache.
  window.addEventListener("pageshow", closeMenu);
})();