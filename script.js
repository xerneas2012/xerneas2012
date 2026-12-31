(() => {
  "use strict";

  const root = document.documentElement;
  const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const deviceMemory = Number(navigator.deviceMemory || 0);
  const hardwareConcurrency = Number(navigator.hardwareConcurrency || 0);

  const isPerformanceConstrained = () => {
    return Boolean(connection && connection.saveData) ||
      (deviceMemory > 0 && deviceMemory <= 4) ||
      (hardwareConcurrency > 0 && hardwareConcurrency <= 4);
  };

  const subscribeToMedia = (query, callback) => {
    if (typeof query.addEventListener === "function") {
      query.addEventListener("change", callback);
    } else if (typeof query.addListener === "function") {
      query.addListener(callback);
    }
  };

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

  const revealItems = Array.from(document.querySelectorAll(".reveal"));
  revealItems.forEach((item) => {
    const siblings = item.parentElement
      ? Array.from(item.parentElement.querySelectorAll(":scope > .reveal"))
      : [];
    const index = siblings.indexOf(item);
    item.style.setProperty("--reveal-delay", Math.min(index, 4) * 60 + "ms");
  });

  const showAll = () => {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  };

  if (reduceMotionQuery.matches || !("IntersectionObserver" in window)) {
    showAll();
  } else {
    const revealObserver = new IntersectionObserver((entries, activeObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        activeObserver.unobserve(entry.target);
      });
    }, {
      threshold: 0.08,
      rootMargin: "0px 0px -36px 0px"
    });

    revealItems.forEach((item) => revealObserver.observe(item));
  }

  // Keep decorative animation paused outside the viewport to save battery and GPU time.
  if ("IntersectionObserver" in window) {
    const motionTargets = document.querySelectorAll(".hero-visual, .intro-band, .project-visual");
    const motionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle("motion-offscreen", !entry.isIntersecting);
      });
    }, {
      threshold: 0,
      rootMargin: "80px 0px"
    });

    motionTargets.forEach((item) => motionObserver.observe(item));
  }

  // Touch and lower-powered devices use gentler loops instead of losing animation entirely.
  const syncMotionPreference = () => {
    const reduced = reduceMotionQuery.matches;
    const useLiteMotion = !reduced &&
      (!finePointerQuery.matches || isPerformanceConstrained());

    root.classList.toggle("motion-reduced", reduced);
    root.classList.toggle("motion-lite", useLiteMotion);

    if (reduced) showAll();
    syncParallax();
  };

  let removeParallax = null;

  const syncParallax = () => {
    const shouldEnable = finePointerQuery.matches &&
      !reduceMotionQuery.matches &&
      !isPerformanceConstrained();

    if (!shouldEnable && removeParallax) {
      removeParallax();
      removeParallax = null;
      return;
    }
    if (!shouldEnable || removeParallax) return;

    const heroVisual = document.querySelector(".hero-visual");
    const heroFrame = heroVisual && heroVisual.querySelector(".visual-frame");
    if (!heroVisual || !heroFrame) return;

    let frameRequest = 0;
    let bounds = null;

    const measureBounds = () => {
      bounds = heroVisual.getBoundingClientRect();
    };

    const onPointerMove = (event) => {
      if (event.pointerType && event.pointerType !== "mouse") return;
      if (!bounds) measureBounds();
      if (!bounds || !bounds.width || !bounds.height) return;

      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;

      cancelAnimationFrame(frameRequest);
      frameRequest = requestAnimationFrame(() => {
        heroFrame.classList.add("is-pointer-active");
        heroFrame.style.transform =
          "perspective(900px) rotateX(" + (-y * 2.2) +
          "deg) rotateY(" + (x * 2.8) + "deg) rotate(1deg)";
      });
    };

    const resetPointer = () => {
      cancelAnimationFrame(frameRequest);
      heroFrame.style.removeProperty("transform");
      heroFrame.classList.remove("is-pointer-active");
      bounds = null;
    };

    heroVisual.addEventListener("pointerenter", measureBounds, { passive: true });
    heroVisual.addEventListener("pointermove", onPointerMove, { passive: true });
    heroVisual.addEventListener("pointerleave", resetPointer, { passive: true });
    heroVisual.addEventListener("pointercancel", resetPointer, { passive: true });
    window.addEventListener("resize", resetPointer, { passive: true });

    removeParallax = () => {
      resetPointer();
      heroVisual.removeEventListener("pointerenter", measureBounds);
      heroVisual.removeEventListener("pointermove", onPointerMove);
      heroVisual.removeEventListener("pointerleave", resetPointer);
      heroVisual.removeEventListener("pointercancel", resetPointer);
      window.removeEventListener("resize", resetPointer);
    };
  };

  subscribeToMedia(reduceMotionQuery, syncMotionPreference);
  subscribeToMedia(finePointerQuery, syncMotionPreference);
  if (connection && typeof connection.addEventListener === "function") {
    connection.addEventListener("change", syncMotionPreference);
  }
  syncMotionPreference();

  const syncPageVisibility = () => {
    root.classList.toggle("page-hidden", document.hidden);
  };
  document.addEventListener("visibilitychange", syncPageVisibility);
  syncPageVisibility();

  // Avoid leaving a mobile menu open after the page is restored from cache.
  window.addEventListener("pageshow", closeMenu);
})();