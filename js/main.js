(() => {
  "use strict";

  /* =========================================================
     CONFIG — replace all external URLs here
     ========================================================= */
  const CONFIG = {
    pexels: "https://www.pexels.com/@yuanframes/",
    social: {
      x: "https://x.com/Yuan58871045326",
      instagram: "https://www.instagram.com/yuan_sf24983",
      youtube: "https://www.youtube.com/@Yuan-m2r",
    },
  };

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGSAP = Boolean(window.gsap && window.ScrollTrigger);

  if (hasGSAP) {
    window.gsap.registerPlugin(window.ScrollTrigger);
  }

  /* =========================================================
     Theme
     ========================================================= */
  const themeToggle = document.querySelector(".theme-toggle");

  function getTheme() {
    return document.documentElement.dataset.theme || "dark";
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;

    try {
      localStorage.setItem("yuanframes-theme", theme);
    } catch (e) {}

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "light" ? "#f4f1ea" : "#0a0a0a");

    if (themeToggle) {
      const next = theme === "dark" ? "light" : "dark";
      themeToggle.setAttribute("aria-label", `Switch to ${next} theme`);
      themeToggle.setAttribute("aria-pressed", String(theme === "light"));
    }
  }

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      applyTheme(getTheme() === "dark" ? "light" : "dark");
    });
  }

  applyTheme(getTheme());

  /* =========================================================
     Apply config
     ========================================================= */
  const pexelsLink = document.querySelector(".pexels-link");
  if (pexelsLink && CONFIG.pexels) pexelsLink.href = CONFIG.pexels;

  document.querySelectorAll(".social-link").forEach((el) => {
    const key = el.dataset.social;
    if (key && CONFIG.social[key]) el.href = CONFIG.social[key];
  });

  /* =========================================================
     Navbar scroll state
     ========================================================= */
  const header = document.getElementById("site-header");
  let lastScrollState = false;

  function updateHeader() {
    if (!header) return;
    const scrolled = window.scrollY > 20;
    if (scrolled !== lastScrollState) {
      lastScrollState = scrolled;
      header.classList.toggle("is-scrolled", scrolled);
    }
  }

  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();

  /* =========================================================
     Lenis smooth scroll + GSAP sync
     ========================================================= */
  let lenis = null;

  function initSmoothScroll() {
    if (reducedMotion || typeof window.Lenis !== "function") return;

    try {
      lenis = new window.Lenis({
        duration: 1.05,
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 1.15,
      });

      if (hasGSAP) {
        lenis.on("scroll", window.ScrollTrigger.update);
        window.gsap.ticker.add((time) => lenis.raf(time * 1000));
        window.gsap.ticker.lagSmoothing(0);
      } else {
        const raf = (time) => {
          lenis.raf(time);
          requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);
      }
    } catch (err) {
      lenis = null;
    }
  }

  initSmoothScroll();

  /* =========================================================
     Anchor links
     ========================================================= */
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const href = link.getAttribute("href");
      if (!href || href === "#") return;

      const target = document.querySelector(href);
      if (!target) return;

      event.preventDefault();

      if (lenis) {
        lenis.scrollTo(target, { offset: -70 });
      } else {
        target.scrollIntoView({
          behavior: reducedMotion ? "auto" : "smooth",
          block: "start",
        });
      }
    });
  });

  /* =========================================================
     Headline word reveal (GSAP ScrollTrigger)
     ========================================================= */
  function initHeadline() {
    const visual = document.querySelector(".headline-visual");
    if (!visual || !hasGSAP || reducedMotion) return;

    const words = visual.textContent.trim().split(/\s+/);
    visual.innerHTML = words
      .map(
        (w, i) =>
          `<span class="word"><span class="word-inner" style="display:inline-block">${w}</span></span>${
            i < words.length - 1 ? " " : ""
          }`
      )
      .join("");

    const inners = visual.querySelectorAll(".word-inner");

    window.gsap.fromTo(
      inners,
      { opacity: 0.12, y: 14 },
      {
        opacity: 1,
        y: 0,
        stagger: 0.08,
        ease: "none",
        scrollTrigger: {
          trigger: ".headline-section",
          start: "top 80%",
          end: "bottom 55%",
          scrub: 0.6,
        },
      }
    );
  }

  initHeadline();

  /* =========================================================
     Gallery entrance — Motion for JS, IO trigger,
     CSS + inline fallback for graceful degradation.
     ========================================================= */
  function initGalleryReveal() {
    const gallery = document.getElementById("gallery");
    if (!gallery) return;

    // Only animate if the <head> script pre-hid the items
    if (!document.documentElement.classList.contains("js-ready")) return;

    const items = Array.from(gallery.querySelectorAll(".gallery-item"));
    if (!items.length) return;

    const motionOK = !!(window.Motion && typeof window.Motion.animate === "function");
    let revealedCount = 0;

    function reveal(el, index) {
      const delay = Math.min(index, 5) * 0.06;

      if (motionOK) {
        try {
          window.Motion.animate(
            el,
            { opacity: [0, 1], y: [16, 0] },
            { duration: 0.8, delay, easing: [0.22, 1, 0.36, 1] }
          );
          // Safety: if Motion silently no-ops, force visible after a beat.
          setTimeout(() => {
            const op = parseFloat(getComputedStyle(el).opacity);
            if (op < 0.99) {
              el.style.opacity = "1";
              el.style.transform = "none";
            }
          }, 1200 + delay * 1000);
          return;
        } catch (err) {
          /* fall through */
        }
      }

      setTimeout(() => {
        el.style.opacity = "1";
        el.style.transform = "none";
      }, delay * 1000);
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          io.unobserve(entry.target);
          reveal(entry.target, revealedCount++);
        });
      },
      { threshold: 0.04, rootMargin: "0px 0px -4% 0px" }
    );

    items.forEach((el) => io.observe(el));
  }

  initGalleryReveal();

  /* =========================================================
     Year stamp
     ========================================================= */
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* =========================================================
     Refresh ScrollTrigger after fonts load
     ========================================================= */
  if (hasGSAP) {
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => window.ScrollTrigger.refresh());
    }
    window.addEventListener("load", () => window.ScrollTrigger.refresh());
  }
})();