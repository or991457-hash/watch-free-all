/* =========================================================
   Watch Free All app shell: boot, router, header, global events
   ========================================================= */
(function () {
  "use strict";

  const AK = window.AK;
  const $ = AK.$;
  const $$ = AK.$$;

  function safeDecode(value) {
    try { return decodeURIComponent(value); } catch { return value; }
  }

  function parseRoute() {
    const raw = location.hash || "#/";
    const hash = raw.replace(/^#/, "");
    const pieces = hash.split("?");
    const pathPart = pieces[0] || "/";
    const queryPart = pieces.slice(1).join("?");
    const segments = pathPart.split("/").filter(Boolean).map(safeDecode);
    const query = new URLSearchParams(queryPart);
    let name = "notFound";
    let param = "";

    if (segments.length === 0) name = "home";
    else if (segments.length === 1) {
      const simple = ["browse", "schedule", "mylist", "news", "quiz"];
      name = simple.includes(segments[0]) ? segments[0] : "notFound";
    } else if (segments.length === 2 && segments[0] === "anime") {
      name = "detail";
      param = segments[1];
    } else if (segments.length === 2 && segments[0] === "news") {
      name = "article";
      param = segments[1];
    }
    return { name, param, query, segments };
  }

  const NAV_FOR_ROUTE = {
    home: "home",
    browse: "browse",
    detail: "browse",
    schedule: "schedule",
    news: "news",
    article: "news",
    quiz: "quiz",
    mylist: "mylist"
  };

  /* ---------- Header ---------- */

  const menuBtn = $("#menu-toggle");
  const mobileNav = $("#mobile-nav");

  function setMenu(open) {
    if (!menuBtn || !mobileNav) return;
    mobileNav.hidden = !open;
    menuBtn.setAttribute("aria-expanded", String(open));
  }

  function closeMenu() {
    setMenu(false);
  }

  function updateHeader(route) {
    const active = NAV_FOR_ROUTE[route.name] || "";
    $$("[data-nav]").forEach((link) => {
      const on = link.dataset.nav === active;
      link.classList.toggle("active", on);
      if (on) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    const q = route.name === "browse" ? route.query.get("q") || "" : "";
    const desktopSearch = $("#search-input");
    const mobileSearch = $("#mobile-search-input");
    if (desktopSearch) desktopSearch.value = q;
    if (mobileSearch) mobileSearch.value = q;
    closeMenu();
  }

  function go(next) {
    if (location.hash === next) {
      renderRoute();
      return;
    }
    location.hash = next;
  }

  function bindSearch(formId, inputId) {
    const form = $(`#${formId}`);
    const input = $(`#${inputId}`);
    if (!form || !input) return;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const q = input.value.trim();
      closeMenu();
      input.blur();
      go(q ? `#/browse?q=${encodeURIComponent(q)}` : "#/browse");
    });
  }

  /* ---------- Router ---------- */

  function renderRoute() {
    if (!AK.state.ready) return;
    AK.runCleanups();
    AK.closeModal();

    const route = parseRoute();
    AK.state.route = route;
    updateHeader(route);

    const root = $("#app");
    if (!root) return;
    const view = AK.views[route.name] || AK.views.notFound;
    try {
      view(root, route);
    } catch (error) {
      console.error("View render failed:", error);
      root.innerHTML =
        `<div class="empty-state" style="margin-top:40px">` +
        `<div class="empty-icon">⚠️</div><h2>Kuch galat ho gaya</h2>` +
        `<p>Ye page render nahi ho paya. Home par wapas jao ya page reload karo.</p>` +
        `<a class="btn btn-primary" href="#/">Home →</a></div>`;
      return;
    }

    try { window.scrollTo(0, 0); } catch { /* ignore */ }
    try { root.focus({ preventScroll: true }); } catch { /* ignore */ }
  }

  /* ---------- Global events ---------- */

  function globalClick(event) {
    const target = event.target;
    if (!target || typeof target.closest !== "function") return;

    if (target.matches("[data-modal-backdrop]")) {
      AK.closeModal();
      return;
    }

    const closeBtn = target.closest("[data-close-modal]");
    if (closeBtn) {
      event.preventDefault();
      AK.closeModal();
      return;
    }

    const saveBtn = target.closest("[data-save]");
    if (saveBtn) {
      event.preventDefault();
      const id = saveBtn.dataset.save;
      const anime = AK.findAnime(id);
      AK.toggleSave(id, saveBtn.dataset.title || (anime && anime.title) || "Anime");
      return;
    }

    const watchBtn = target.closest("[data-watch-anime]");
    if (watchBtn) {
      event.preventDefault();
      AK.watchByIds(watchBtn.dataset.watchAnime, watchBtn.dataset.watchPlaylist || "");
      return;
    }

    const rowBtn = target.closest("[data-row-dir]");
    if (rowBtn) {
      const wrap = rowBtn.closest(".row-wrap");
      const row = wrap && wrap.querySelector(".row");
      if (row) {
        const amount = Math.max(260, Math.round(row.clientWidth * 0.8));
        row.scrollBy({ left: Number(rowBtn.dataset.rowDir) * amount, behavior: "smooth" });
      }
      return;
    }

    const shareBtn = target.closest("[data-share-path]");
    if (shareBtn) {
      event.preventDefault();
      AK.ui.share(shareBtn.dataset.shareTitle || document.title, shareBtn.dataset.sharePath);
      return;
    }

    const feedBtn = target.closest("[data-feed-refresh]");
    if (feedBtn) {
      if (AK.state.mode !== "server") {
        AK.toast("Live feed server mode me available hai");
        return;
      }
      if (AK.state.feed.promise) return;
      AK.toast("Feed refresh ho raha hai…");
      AK.loadFeed(true);
      return;
    }

    if (target.closest("#mobile-nav a")) closeMenu();
  }

  function globalKeydown(event) {
    if (event.key === "Escape") {
      if (AK.state.modalEl) {
        AK.closeModal();
        return;
      }
      if (mobileNav && !mobileNav.hidden) {
        closeMenu();
        if (menuBtn) menuBtn.focus();
      }
      return;
    }

    if (event.key === "Tab" && AK.state.modalEl) {
      const modal = AK.state.modalEl;
      const focusables = $$(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])',
        modal
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (!focusables.length) {
        event.preventDefault();
        modal.focus();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !modal.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  function bindGlobalEvents() {
    document.addEventListener("click", globalClick);
    document.addEventListener("keydown", globalKeydown);

    if (menuBtn && mobileNav) {
      menuBtn.addEventListener("click", () => setMenu(mobileNav.hidden));
    }

    bindSearch("search-form", "search-input");
    bindSearch("mobile-search-form", "mobile-search-input");
  }

  /* ---------- Data loading ---------- */

  function applyData(data) {
    const st = AK.state;
    const settings = data.settings || {};
    st.settings = settings;
    const catalog = data.catalog && Array.isArray(data.catalog.items)
      ? data.catalog.items
      : (Array.isArray(data.catalog) ? data.catalog : []);
    st.catalog = catalog;
    st.schedule = data.schedule && Array.isArray(data.schedule.slots)
      ? data.schedule
      : { note: "", slots: [] };
    st.news = data.news && Array.isArray(data.news.articles) ? data.news.articles : [];
    st.quiz = data.quiz && Array.isArray(data.quiz.questions)
      ? data.quiz
      : { title: "", subtitle: "", questions: [] };
    st.reviews = data.reviews && Array.isArray(data.reviews.reviews) ? data.reviews.reviews : [];

    /* Sync brand bits with settings */
    const brandName = String(settings.siteName || "Watch Free All");
    $$(".logo-text").forEach((el) => {
      el.textContent = "";
      if (brandName === "Watch Free All") {
        el.append("Watch ");
        const span = document.createElement("span");
        span.textContent = "Free All";
        el.append(span);
      } else {
        el.textContent = brandName;
      }
    });
    const tagline = $(".footer-tagline");
    if (tagline && settings.tagline) tagline.textContent = settings.tagline;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && settings.description) metaDesc.setAttribute("content", settings.description);
  }

  async function loadSite() {
    const st = AK.state;
    try {
      const data = await AK.api("/api/site");
      st.mode = "server";
      applyData(data);
    } catch (error) {
      if (window.AK_FALLBACK) {
        st.mode = "local";
        applyData(window.AK_FALLBACK);
      } else {
        throw error;
      }
    }

    /* Offline (preview mode) reviews live in localStorage — merge them in */
    const offline = AK.getOfflineReviews();
    if (offline.length) {
      const seen = new Set(st.reviews.map((r) => r.id));
      st.reviews = offline.filter((r) => r && r.id && !seen.has(r.id)).concat(st.reviews);
    }
    st.ready = true;
  }

  function showBootError() {
    const app = $("#app");
    if (!app) return;
    app.innerHTML =
      `<div class="boot">` +
        `<div class="boot-logo">Watch <span>Free All</span></div>` +
        `<p>Site data load nahi ho paya. Server chal raha hai kya?</p>` +
        `<button class="btn btn-primary" type="button" id="boot-retry">Dubara koshish karo</button>` +
      `</div>`;
    const btn = $("#boot-retry");
    if (btn) btn.addEventListener("click", () => location.reload());
  }

  async function boot() {
    const yearEl = $("#year");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
    bindGlobalEvents();

    try {
      await loadSite();
    } catch (error) {
      console.error("Boot failed:", error);
      showBootError();
      return;
    }

    AK.updateListCount();
    if (!location.hash) {
      try { history.replaceState(null, "", "#/"); } catch { /* ignore */ }
    }
    renderRoute();
    window.addEventListener("hashchange", renderRoute);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
