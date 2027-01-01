/* =========================================================
   Watch Free All core: shared state, helpers, API & storage
   ========================================================= */
(function () {
  "use strict";

  const AK = (window.AK = window.AK || {});

  AK.$ = (sel, root = document) => root.querySelector(sel);
  AK.$$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  AK.KEYS = {
    list: "watchfreeall:list",
    recent: "watchfreeall:recent",
    offlineReviews: "watchfreeall:offlineReviews",
    adPass: "watchfreeall:adPass"
  };

  AK.state = {
    mode: "server", // "server" | "local" (static preview fallback)
    ready: false,
    settings: null,
    catalog: [],
    schedule: { note: "", slots: [] },
    news: [],
    quiz: { title: "", subtitle: "", questions: [] },
    reviews: [],
    feed: { status: "idle", items: [], fetchedAt: null, error: false, promise: null },
    heroIndex: 0,
    heroTimer: null,
    adInterval: null,
    modalTimer: null,
    modalEl: null,
    modalCloser: null,
    lastFocus: null,
    cleanups: [],
    browse: { q: "", genre: "All", lang: "All", free: false, sort: "trending" }
  };

  AK.views = {};
  AK.ui = {};

  /* ---------- Text & format helpers ---------- */

  AK.esc = function (value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  AK.safeUrl = function (value) {
    const raw = String(value || "").trim();
    if (!raw) return "";
    if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
    if (raw.startsWith("#/")) return raw;
    if (/^https?:\/\//i.test(raw)) return raw;
    return "";
  };

  AK.toHex = function (value, fallback = "#7c5cff") {
    let raw = String(value || "").trim();
    if (/^#[0-9a-f]{3}$/i.test(raw)) {
      raw = "#" + raw.slice(1).split("").map((c) => c + c).join("");
    }
    return /^#[0-9a-f]{6}$/i.test(raw) ? raw.toLowerCase() : fallback;
  };

  AK.uid = function (prefix) {
    return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  };

  AK.fmtDate = function (value, opts) {
    if (!value) return "";
    let date;
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) date = new Date(`${value}T00:00:00`);
    else date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleDateString("en-IN", opts || { day: "numeric", month: "short", year: "numeric" });
  };

  AK.timeAgo = function (value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const diff = Math.max(0, Date.now() - date.getTime());
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "abhi abhi";
    if (mins < 60) return `${mins} min pehle`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} ghante pehle`;
    const days = Math.floor(hours / 24);
    if (days < 8) return `${days} din pehle`;
    return AK.fmtDate(value);
  };

  AK.fmtScore = function (value) {
    const n = Number(value);
    return Number.isFinite(n) ? n.toFixed(1) : "—";
  };

  AK.setTitle = function (text) {
    const s = AK.state.settings || {};
    const name = s.siteName || "Watch Free All";
    document.title = text ? `${text} — ${name}` : `${name} — ${s.tagline || "Official anime. Free. Legal."}`;
  };

  /* ---------- Storage (safe in sandboxed previews) ---------- */

  function readStored(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeStored(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  AK.readStored = readStored;
  AK.writeStored = writeStored;

  /* ---------- Watchlist & recents ---------- */

  AK.getList = function () {
    const list = readStored(AK.KEYS.list, []);
    return Array.isArray(list) ? list.filter((id) => typeof id === "string") : [];
  };

  AK.isSaved = function (id) {
    return AK.getList().includes(id);
  };

  AK.updateSaveUI = function (id) {
    const saved = AK.isSaved(id);
    AK.$$(`[data-save="${id}"]`).forEach((btn) => {
      btn.classList.toggle("saved", saved);
      btn.setAttribute("aria-pressed", String(saved));
      const title = btn.dataset.title || "anime";
      btn.setAttribute("aria-label", `${saved ? "Remove" : "Add"} ${title} ${saved ? "from" : "to"} My List`);
      if (btn.hasAttribute("data-save-text")) btn.textContent = saved ? "✓ In My List" : "＋ My List";
      else btn.textContent = saved ? "✓" : "＋";
    });
    AK.updateListCount();
  };

  AK.updateListCount = function () {
    const badge = AK.$("#list-count");
    if (!badge) return;
    const count = AK.getList().length;
    badge.textContent = String(count);
    badge.hidden = count === 0;
  };

  AK.toggleSave = function (id, title) {
    if (!id) return false;
    const list = AK.getList();
    const index = list.indexOf(id);
    let saved;
    if (index >= 0) {
      list.splice(index, 1);
      saved = false;
    } else {
      list.push(id);
      saved = true;
    }
    writeStored(AK.KEYS.list, list);
    AK.updateSaveUI(id);
    AK.toast(saved ? `${title || "Anime"} My List me add ho gaya` : `${title || "Anime"} My List se hata diya`);
    return saved;
  };

  AK.clearList = function () {
    writeStored(AK.KEYS.list, []);
    AK.updateListCount();
    AK.$$("[data-save]").forEach((btn) => AK.updateSaveUI(btn.dataset.save));
  };

  AK.getRecent = function () {
    const ids = readStored(AK.KEYS.recent, []);
    return Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : [];
  };

  AK.pushRecent = function (id) {
    if (!id) return;
    const list = AK.getRecent().filter((x) => x !== id);
    list.unshift(id);
    writeStored(AK.KEYS.recent, list.slice(0, 10));
  };

  /* ---------- Reviews stored locally (preview mode only) ---------- */

  AK.getOfflineReviews = function () {
    const list = readStored(AK.KEYS.offlineReviews, []);
    return Array.isArray(list) ? list : [];
  };

  AK.addOfflineReview = function (review) {
    const list = AK.getOfflineReviews();
    list.unshift(review);
    writeStored(AK.KEYS.offlineReviews, list.slice(0, 200));
  };

  AK.reviewsFor = function (animeId) {
    return AK.state.reviews
      .filter((r) => r.animeId === animeId)
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  };

  /* ---------- Catalog helpers ---------- */

  AK.findAnime = function (id) {
    return AK.state.catalog.find((item) => item.id === id) || null;
  };

  AK.allGenres = function () {
    const counts = new Map();
    AK.state.catalog.forEach((item) => {
      (item.genres || []).forEach((g) => counts.set(g, (counts.get(g) || 0) + 1));
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([genre, count]) => ({ genre, count }));
  };

  AK.allLanguages = function () {
    const set = new Set();
    AK.state.catalog.forEach((item) => (item.languages || []).forEach((l) => set.add(l)));
    return ["Hindi", "Tamil", "Telugu", "English Sub", "Japanese"].filter((l) => set.has(l))
      .concat(Array.from(set).filter((l) => !["Hindi", "Tamil", "Telugu", "English Sub", "Japanese"].includes(l)));
  };

  AK.playlistsCount = function (item) {
    return Array.isArray(item && item.playlists) ? item.playlists.length : 0;
  };

  /* ---------- API ---------- */

  AK.api = async function (path, options = {}) {
    const init = {
      method: options.method || "GET",
      credentials: "same-origin",
      headers: { Accept: "application/json" }
    };
    if (options.body !== undefined) {
      init.headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(options.body);
    }
    let res;
    try {
      res = await fetch(path, init);
    } catch {
      const err = new Error("Server se connection nahi ho paya.");
      err.offline = true;
      throw err;
    }
    let payload = null;
    const type = res.headers.get("content-type") || "";
    if (type.includes("application/json")) {
      try { payload = await res.json(); } catch { payload = null; }
    }
    if (!res.ok) {
      const err = new Error((payload && payload.error) || `Request failed (${res.status}).`);
      err.status = res.status;
      if (!payload) err.offline = true;
      throw err;
    }
    if (!payload || typeof payload !== "object") {
      const err = new Error("Server ne invalid response diya.");
      err.offline = true;
      throw err;
    }
    return payload;
  };

  /* ---------- Toast ---------- */

  let toastTimer = null;
  AK.toast = function (message) {
    const el = AK.$("#toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2800);
  };

  /* ---------- Modal core ---------- */

  AK.hasAdPass = function () {
    try {
      return Number(sessionStorage.getItem(AK.KEYS.adPass) || 0) > Date.now();
    } catch {
      return false;
    }
  };

  AK.grantAdPass = function () {
    try {
      sessionStorage.setItem(AK.KEYS.adPass, String(Date.now() + 30 * 60 * 1000));
    } catch { /* storage blocked — ad will simply show again */ }
  };

  AK.clearModalTimers = function () {
    if (AK.state.adInterval) {
      clearInterval(AK.state.adInterval);
      AK.state.adInterval = null;
    }
    if (AK.state.modalTimer) {
      clearTimeout(AK.state.modalTimer);
      AK.state.modalTimer = null;
    }
  };

  AK.openModal = function (inner, opts = {}) {
    const root = AK.$("#modal-root");
    if (!root) return null;
    AK.closeModal();
    AK.state.lastFocus = document.activeElement;
    root.innerHTML =
      `<div class="modal-backdrop" data-modal-backdrop>` +
      `<div class="modal ${opts.className || ""}" role="dialog" aria-modal="true" aria-label="${AK.esc(opts.label || "Dialog")}" tabindex="-1">${inner}</div>` +
      `</div>`;
    document.body.classList.add("modal-open");
    const dialog = root.querySelector(".modal");
    AK.state.modalEl = dialog;
    AK.state.modalCloser = opts.onClose || null;
    requestAnimationFrame(() => {
      if (!dialog.isConnected) return;
      const target = dialog.querySelector("[data-autofocus]") || dialog.querySelector("button, a, input, select, textarea") || dialog;
      try { target.focus({ preventScroll: true }); } catch { /* ignore */ }
    });
    return dialog;
  };

  AK.closeModal = function () {
    AK.clearModalTimers();
    const root = AK.$("#modal-root");
    const hadModal = Boolean(AK.state.modalEl || (root && root.firstChild));
    if (!hadModal) return;
    const closer = AK.state.modalCloser;
    AK.state.modalEl = null;
    AK.state.modalCloser = null;
    if (root) root.innerHTML = "";
    document.body.classList.remove("modal-open");
    if (closer) { try { closer(); } catch { /* ignore */ } }
    const last = AK.state.lastFocus;
    AK.state.lastFocus = null;
    if (last && typeof last.focus === "function" && document.contains(last)) {
      try { last.focus({ preventScroll: true }); } catch { /* ignore */ }
    }
  };

  /* ---------- View lifecycle ---------- */

  AK.onCleanup = function (fn) {
    if (typeof fn === "function") AK.state.cleanups.push(fn);
  };

  AK.runCleanups = function () {
    const list = AK.state.cleanups.splice(0);
    list.forEach((fn) => { try { fn(); } catch { /* ignore */ } });
  };

  /* ---------- Live feed (server-side RSS proxy) ---------- */

  AK.loadFeed = function (force = false) {
    const st = AK.state;
    if (st.mode === "local") {
      st.feed.status = "offline";
      AK.refreshFeedUI();
      return Promise.resolve();
    }
    if (st.feed.promise && !force) return st.feed.promise;
    st.feed.status = "loading";
    AK.refreshFeedUI();
    st.feed.promise = AK.api(`/api/feed${force ? "?refresh=1" : ""}`)
      .then((data) => {
        st.feed.items = Array.isArray(data.items) ? data.items : [];
        st.feed.fetchedAt = data.fetchedAt || null;
        st.feed.error = Boolean(data.error);
        st.feed.status = st.feed.items.length ? "ready" : "empty";
      })
      .catch(() => {
        st.feed.status = "error";
      })
      .finally(() => {
        st.feed.promise = null;
        AK.refreshFeedUI();
      });
    return st.feed.promise;
  };

  AK.refreshFeedUI = function () {
    const el = AK.$("#feed-area");
    if (el && typeof AK.ui.feedArea === "function") el.innerHTML = AK.ui.feedArea();
  };
})();
