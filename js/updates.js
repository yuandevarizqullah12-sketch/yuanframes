(() => {
  "use strict";

  /* =========================================================
     CONFIG — paste your deployed Apps Script Web App URL
     here. Leave empty to use the local fallback dataset below.
     ========================================================= */
  const UPDATES_CONFIG = {
    feedUrl: "https://script.google.com/macros/s/AKfycbx8I8-cpEV9km6398iAXqG-hQZNfl3ZA1mfIgPPurFrEvbeX7qOCWsP4FTaV0YgFhozzQ/exec", // e.g. "https://script.google.com/macros/s/AKfy.../exec"
    maxEntries: 30,
  };

  /* =========================================================
     Local fallback (only used when feedUrl is empty).
     Not live content — just so the page renders during setup.
     ========================================================= */
  const FALLBACK_UPDATES = [
    {
      date: "2026-11-27",
      title: "Example update",
      info: "This is a placeholder entry shown while the live feed is not configured. Set feedUrl in js/updates.js to load real content.",
      image: "",
      link: "",
    },
  ];

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
     Lenis
     ========================================================= */
  function initSmoothScroll() {
    if (reducedMotion || typeof window.Lenis !== "function") return;
    try {
      new window.Lenis({ duration: 1.05, smoothWheel: true, wheelMultiplier: 1 });
    } catch (err) {}
  }
  initSmoothScroll();

  /* =========================================================
     Feed loading
     ========================================================= */
  async function fetchUpdates() {
    if (!UPDATES_CONFIG.feedUrl) {
      return { source: "local", data: FALLBACK_UPDATES };
    }

    const res = await fetch(UPDATES_CONFIG.feedUrl, {
      method: "GET",
      cache: "no-store",
      redirect: "follow",
    });

    if (!res.ok) throw new Error(`Feed responded with HTTP ${res.status}`);
    const data = await res.json();
    return { source: "remote", data };
  }

  /* =========================================================
     Sanitisation
     ========================================================= */
  function isHttps(url) {
    return typeof url === "string" && /^https:\/\//i.test(url.trim());
  }

  function sanitizeUpdates(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];

    for (const item of raw) {
      if (!item || typeof item !== "object") continue;

      const dateStr = String(item.date || "").trim();
      const title = String(item.title || "").trim();
      const info = String(item.info || "").trim();
      const image = String(item.image || "").trim();
      const link = String(item.link || "").trim();

      if (!title || !dateStr) continue;

      const parsed = new Date(dateStr);
      if (Number.isNaN(parsed.getTime())) continue;

      out.push({
        dateObj: parsed,
        dateStr,
        title,
        info,
        image: isHttps(image) ? image : "",
        link: isHttps(link) ? link : "",
      });
    }

    out.sort((a, b) => b.dateObj.getTime() - a.dateObj.getTime());
    return out.slice(0, UPDATES_CONFIG.maxEntries);
  }

  /* =========================================================
     Rendering
     ========================================================= */
  function formatDate(d) {
    try {
      return new Intl.DateTimeFormat(undefined, {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
        .format(d)
        .toUpperCase();
    } catch (err) {
      return d.toISOString().slice(0, 10);
    }
  }

  function buildEntry(item, index) {
    const article = document.createElement("article");
    article.className = "update-entry";
    article.style.animationDelay = `${Math.min(index, 8) * 60}ms`;

    const time = document.createElement("time");
    time.className = "update-date";
    time.setAttribute("datetime", item.dateStr);
    time.textContent = formatDate(item.dateObj);
    article.appendChild(time);

    if (item.image) {
      const wrap = document.createElement("div");
      wrap.className = "update-image-wrap";
      const img = document.createElement("img");
      img.className = "update-image";
      img.src = item.image;
      img.alt = item.title;
      img.loading = "lazy";
      img.decoding = "async";
      img.addEventListener("error", () => {
        wrap.remove();
        article.classList.add("update-entry--no-image");
      });
      wrap.appendChild(img);
      article.appendChild(wrap);
    } else {
      article.classList.add("update-entry--no-image");
    }

    const text = document.createElement("div");
    text.className = "update-text";

    const h2 = document.createElement("h2");
    h2.className = "update-title";
    h2.textContent = item.title;
    text.appendChild(h2);

    if (item.info) {
      const p = document.createElement("p");
      p.className = "update-info";
      p.textContent = item.info;
      text.appendChild(p);
    }

    if (item.link) {
      const a = document.createElement("a");
      a.className = "update-link";
      a.href = item.link;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = "View";
      const arrow = document.createElement("span");
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "↗";
      a.appendChild(arrow);
      text.appendChild(a);
    }

    article.appendChild(text);
    return article;
  }

  function renderStatus(container, message, extraClass) {
    container.innerHTML = "";
    const p = document.createElement("p");
    p.className = extraClass || "updates-status";
    p.textContent = message;
    container.appendChild(p);
  }

  function renderUpdates(container, items) {
    container.innerHTML = "";

    if (!items.length) {
      renderStatus(container, "No updates yet — check back soon.", "updates-empty");
      return;
    }

    const frag = document.createDocumentFragment();
    items.forEach((item, i) => frag.appendChild(buildEntry(item, i)));
    container.appendChild(frag);
  }

  /* =========================================================
     Init
     ========================================================= */
  async function init() {
    const container = document.getElementById("updates-list");
    if (!container) return;

    try {
      const { data, source } = await fetchUpdates();
      const items = sanitizeUpdates(data);
      renderUpdates(container, items);

      if (source === "local") {
        const note = document.createElement("p");
        note.className = "updates-status";
        note.style.marginTop = "1.5rem";
        note.style.fontSize = "0.8rem";
        note.style.opacity = "0.7";
        note.textContent = "Showing local fallback data — configure feedUrl in js/updates.js to load live updates.";
        container.appendChild(note);
      }
    } catch (err) {
      console.error("Updates feed failed:", err);
      renderStatus(
        container,
        "Updates are temporarily unavailable. Please try again soon.",
        "updates-unavailable"
      );
    } finally {
      container.setAttribute("aria-busy", "false");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();