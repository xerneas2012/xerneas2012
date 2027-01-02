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

  // Keep the mobile menu state in sync when the viewport crosses the CSS breakpoint.
  const mobileNavQuery = window.matchMedia("(max-width: 620px)");
  subscribeToMedia(mobileNavQuery, () => {
    if (!mobileNavQuery.matches) closeMenu();
  });

  const year = document.querySelector("#year");
  if (year) year.textContent = String(new Date().getFullYear());

  // RAVAN wordmark: a one-shot Matrix-style character reveal, clipped to the real letters.
  const initRavanMatrix = () => {
    const wordmark = document.querySelector(".hero-name");
    if (!wordmark || reduceMotionQuery.matches || !("requestAnimationFrame" in window)) return;

    const letters = Array.from(wordmark.querySelectorAll(":scope > span"));
    if (!letters.length) return;

    const canvas = document.createElement("canvas");
    canvas.className = "ravan-matrix-canvas";
    canvas.setAttribute("aria-hidden", "true");
    wordmark.classList.add("matrix-loading");
    wordmark.appendChild(canvas);

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) {
      canvas.remove();
      wordmark.classList.remove("matrix-loading");
      return;
    }

    const glyphs = "アカサタナハマヤラワ012345789<>/{}[]";
    const streams = [];
    let width = 0;
    let height = 0;
    let dpr = 1;
    let raf = 0;
    let lastFrame = 0;
    let elapsed = 0;
    let settled = false;

    const resize = () => {
      const rect = wordmark.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, window.matchMedia("(pointer: coarse)").matches ? 1.25 : 1.6);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const step = window.matchMedia("(pointer: coarse)").matches ? 18 : 14;
      const count = Math.max(8, Math.ceil(width / step));
      streams.length = 0;
      for (let i = 0; i < count; i++) {
        streams.push({
          x: (i + 0.5) * width / count,
          y: -Math.random() * height * 1.8,
          speed: 42 + Math.random() * 76,
          trail: 3 + Math.floor(Math.random() * 4)
        });
      }
    };

    const drawLetterMask = () => {
      ctx.globalCompositeOperation = "destination-in";
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      const canvasRect = canvas.getBoundingClientRect();
      letters.forEach((letter) => {
        const rect = letter.getBoundingClientRect();
        const style = window.getComputedStyle(letter);
        ctx.font = style.font;
        ctx.fillText(
          letter.textContent,
          rect.left - canvasRect.left + rect.width / 2,
          rect.top - canvasRect.top + rect.height * 0.82
        );
      });
      ctx.globalCompositeOperation = "source-over";
    };

    const finish = () => {
      if (settled) return;
      settled = true;
      wordmark.classList.remove("matrix-loading");
      letters.forEach((letter) => {
        letter.style.animation = "none";
        letter.style.opacity = "1";
        letter.style.transform = "none";
      });
      canvas.classList.add("matrix-fade-out");
      window.setTimeout(() => canvas.remove(), 750);
    };

    const frame = (now) => {
      raf = 0;
      if (document.hidden) return;
      if (now - lastFrame < 1000 / 60) {
        raf = requestAnimationFrame(frame);
        return;
      }
      const delta = lastFrame ? Math.min((now - lastFrame) / 1000, 0.04) : 0.016;
      lastFrame = now;
      elapsed += delta * 1000;

      ctx.fillStyle = "rgba(4, 10, 7, 0.20)";
      ctx.fillRect(0, 0, width, height);
      ctx.font = "11px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      streams.forEach((stream, index) => {
        stream.y += stream.speed * delta;
        if (stream.y - stream.trail * 13 > height + 12) {
          stream.y = -Math.random() * height * 0.45;
          stream.speed = 42 + Math.random() * 76;
        }
        for (let trail = 0; trail < stream.trail; trail++) {
          const y = stream.y - trail * 13;
          if (y < -12 || y > height + 12) continue;
          const char = glyphs[Math.floor(Math.random() * glyphs.length)];
          const alpha = Math.max(0.12, 0.92 - trail * 0.19);
          ctx.fillStyle = index % 9 === 0 && trail === 0
            ? "rgba(197, 47, 59, " + alpha + ")"
            : "rgba(115, 196, 122, " + alpha + ")";
          ctx.fillText(char, stream.x, y);
        }
      });

      drawLetterMask();

      if (elapsed >= 2250) {
        finish();
        return;
      }
      raf = requestAnimationFrame(frame);
    };

    const syncAnimationVisibility = () => {
      if (document.hidden) {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        lastFrame = 0;
        return;
      }
      if (!settled && !raf) raf = requestAnimationFrame(frame);
    };

    document.addEventListener("visibilitychange", syncAnimationVisibility);
    resize();
    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(resize);
      observer.observe(wordmark);
    } else {
      window.addEventListener("resize", resize, { passive: true });
    }
    raf = requestAnimationFrame(frame);
  };

  if (document.readyState === "complete") {
    initRavanMatrix();
  } else {
    window.addEventListener("load", initRavanMatrix, { once: true });
  }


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