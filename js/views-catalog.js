/* =========================================================
   Watch Free All views: Browse + Anime detail (reviews, playlists)
   ========================================================= */
(function () {
  "use strict";

  const AK = window.AK;
  const esc = AK.esc;
  const ui = AK.ui;

  const PLATFORM_COLORS = {
    "Crunchyroll": "#f47521",
    "Netflix": "#e50914",
    "Prime Video": "#00a8e1",
    "JioHotstar": "#7c5cff",
    "Anime Times": "#334155",
    "YouTube": "#ff0033"
  };

  /* =======================================================
     BROWSE
     ======================================================= */

  AK.views.browse = function (root, ctx) {
    const st = AK.state;
    const b = st.browse;
    const qp = ctx.query;
    const genres = AK.allGenres();
    const genreNames = genres.map((g) => g.genre);
    const langs = ["All"].concat(AK.allLanguages());

    b.q = qp.get("q") || "";
    b.genre = genreNames.includes(qp.get("genre")) ? qp.get("genre") : "All";
    b.lang = langs.includes(qp.get("lang")) ? qp.get("lang") : "All";
    b.free = qp.get("free") === "1";
    b.sort = ["trending", "rating", "year", "az"].includes(qp.get("sort")) ? qp.get("sort") : "trending";

    AK.setTitle("Browse anime");

    const chip = (attr, value, current, label) =>
      `<button class="filter-chip${current === value ? " active" : ""}" type="button" data-${attr}="${esc(value)}" aria-pressed="${current === value}">${esc(label)}</button>`;

    root.innerHTML =
      `<div class="view">` +
        `<div class="page-head">` +
          `<div class="eyebrow">Browse library</div>` +
          `<h1>Anime dhundo — sirf legal sources</h1>` +
          `<p>${st.catalog.length} titles — official YouTube playlists aur legal streaming links ke saath. Search karo, filter lagao, aur apna next anime paao.</p>` +
        `</div>` +
        `<div class="browse-controls">` +
          `<div class="browse-search-row">` +
            `<label class="browse-search">` +
              `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>` +
              `<input id="browse-q" type="search" placeholder="Naam, genre ya studio se dhundo…" value="${esc(b.q)}" aria-label="Anime search" autocomplete="off">` +
            `</label>` +
            `<select id="browse-sort" class="browse-select" aria-label="Sort results">` +
              `<option value="trending"${b.sort === "trending" ? " selected" : ""}>Trending pehle</option>` +
              `<option value="rating"${b.sort === "rating" ? " selected" : ""}>Top rated</option>` +
              `<option value="year"${b.sort === "year" ? " selected" : ""}>Newest first</option>` +
              `<option value="az"${b.sort === "az" ? " selected" : ""}>A → Z</option>` +
            `</select>` +
          `</div>` +
          `<div class="filter-row" id="lang-filters" role="group" aria-label="Language filter">` +
            `<span class="filter-label">Language</span>` +
            langs.map((l) => chip("lang", l, b.lang, l)).join("") +
          `</div>` +
          `<div class="filter-row" id="genre-filters" role="group" aria-label="Genre filter">` +
            `<span class="filter-label">Genre</span>` +
            chip("genre", "All", b.genre, "All") +
            genreNames.map((g) => chip("genre", g, b.genre, g)).join("") +
          `</div>` +
          `<div class="filter-row">` +
            `<label class="toggle-chip"><input type="checkbox" id="browse-free"${b.free ? " checked" : ""}> Sirf free official</label>` +
            `<button class="filter-chip" type="button" id="browse-reset" hidden>✕ Filters clear karo</button>` +
          `</div>` +
        `</div>` +
        `<p class="browse-count" id="browse-count" role="status" aria-live="polite"></p>` +
        `<div id="browse-results"></div>` +
        ui.adSlot("browse-bottom") +
      `</div>`;

    const qInput = AK.$("#browse-q", root);
    const sortSelect = AK.$("#browse-sort", root);
    const freeToggle = AK.$("#browse-free", root);
    const resetBtn = AK.$("#browse-reset", root);
    const countEl = AK.$("#browse-count", root);
    const resultsEl = AK.$("#browse-results", root);

    function syncUrl() {
      const params = new URLSearchParams();
      if (b.q.trim()) params.set("q", b.q.trim());
      if (b.genre !== "All") params.set("genre", b.genre);
      if (b.lang !== "All") params.set("lang", b.lang);
      if (b.free) params.set("free", "1");
      if (b.sort !== "trending") params.set("sort", b.sort);
      const qs = params.toString();
      const next = `#/browse${qs ? `?${qs}` : ""}`;
      if (location.hash !== next) {
        try { history.replaceState(null, "", next); } catch { location.hash = next; }
      }
    }

    function computeResults() {
      const q = b.q.trim().toLowerCase();
      let list = st.catalog.slice();
      if (q) {
        const tokens = q.split(/\s+/).filter(Boolean);
        list = list.filter((item) => {
          const hay = [
            item.title, item.native, item.studio, item.badge,
            ...(item.genres || []), ...(item.languages || []), item.synopsis || ""
          ].join(" ").toLowerCase();
          return tokens.every((token) => hay.includes(token));
        });
      }
      if (b.genre !== "All") list = list.filter((item) => (item.genres || []).includes(b.genre));
      if (b.lang !== "All") list = list.filter((item) => (item.languages || []).includes(b.lang));
      if (b.free) list = list.filter((item) => item.free && AK.playlistsCount(item) > 0);
      const sorters = {
        trending: (x, y) => (y.trending ? 1 : 0) - (x.trending ? 1 : 0) || (y.featured ? 1 : 0) - (x.featured ? 1 : 0) || (y.rating || 0) - (x.rating || 0),
        rating: (x, y) => (y.rating || 0) - (x.rating || 0) || (y.year || 0) - (x.year || 0),
        year: (x, y) => (y.year || 0) - (x.year || 0) || (y.rating || 0) - (x.rating || 0),
        az: (x, y) => String(x.title).localeCompare(String(y.title))
      };
      list.sort(sorters[b.sort] || sorters.trending);
      return list;
    }

    function chipStates() {
      AK.$$("#lang-filters [data-lang]", root).forEach((btn) => {
        const on = btn.dataset.lang === b.lang;
        btn.classList.toggle("active", on);
        btn.setAttribute("aria-pressed", String(on));
      });
      AK.$$("#genre-filters [data-genre]", root).forEach((btn) => {
        const on = btn.dataset.genre === b.genre;
        btn.classList.toggle("active", on);
        btn.setAttribute("aria-pressed", String(on));
      });
    }

    function updateResetVisibility() {
      const active = Boolean(b.q.trim()) || b.genre !== "All" || b.lang !== "All" || b.free || b.sort !== "trending";
      if (resetBtn) resetBtn.hidden = !active;
    }

    function renderResults() {
      const list = computeResults();
      const bits = [];
      if (b.genre !== "All") bits.push(b.genre);
      if (b.lang !== "All") bits.push(b.lang);
      if (b.free) bits.push("free official only");
      if (countEl) {
        countEl.innerHTML = `<strong>${list.length}</strong> anime mile${bits.length ? ` · ${esc(bits.join(" · "))}` : ""}${b.q.trim() ? ` · “${esc(b.q.trim())}”` : ""}`;
      }
      if (!list.length) {
        resultsEl.innerHTML =
          `<div class="empty-state"><div class="empty-icon">🔍</div><h3>Kuch nahi mila</h3>` +
          `<p>Filters thode kam karo ya doosra search try karo — jaise “Hindi”, “Action” ya “Isekai”.</p>` +
          `<button class="btn btn-primary" type="button" data-browse-reset>Filters reset karo</button></div>`;
        return;
      }
      resultsEl.innerHTML = `<div class="grid">${list.map((item) => ui.card(item)).join("")}</div>`;
    }

    function resetAll() {
      b.q = "";
      b.genre = "All";
      b.lang = "All";
      b.free = false;
      b.sort = "trending";
      if (qInput) qInput.value = "";
      if (sortSelect) sortSelect.value = "trending";
      if (freeToggle) freeToggle.checked = false;
      chipStates();
      updateResetVisibility();
      syncUrl();
      renderResults();
    }

    qInput.addEventListener("input", () => {
      b.q = qInput.value;
      updateResetVisibility();
      syncUrl();
      renderResults();
    });
    sortSelect.addEventListener("change", () => {
      b.sort = sortSelect.value;
      updateResetVisibility();
      syncUrl();
      renderResults();
    });
    freeToggle.addEventListener("change", () => {
      b.free = freeToggle.checked;
      updateResetVisibility();
      syncUrl();
      renderResults();
    });
    AK.$("#lang-filters", root).addEventListener("click", (event) => {
      const btn = event.target.closest("[data-lang]");
      if (!btn) return;
      b.lang = btn.dataset.lang;
      chipStates();
      updateResetVisibility();
      syncUrl();
      renderResults();
    });
    AK.$("#genre-filters", root).addEventListener("click", (event) => {
      const btn = event.target.closest("[data-genre]");
      if (!btn) return;
      b.genre = btn.dataset.genre;
      chipStates();
      updateResetVisibility();
      syncUrl();
      renderResults();
    });
    resetBtn.addEventListener("click", resetAll);
    root.addEventListener("click", (event) => {
      if (event.target.closest("[data-browse-reset]")) resetAll();
    });

    updateResetVisibility();
    renderResults();
    ui.mountAds(root);
  };

  /* =======================================================
     DETAIL
     ======================================================= */

  AK.views.detail = function (root, ctx) {
    const st = AK.state;
    const item = AK.findAnime(ctx.param || "");
    if (!item) {
      AK.setTitle("Anime not found");
      root.innerHTML =
        `<div class="view"><div class="empty-state" style="margin-top:34px">` +
        `<div class="empty-icon">👻</div><h2>Anime nahi mila</h2>` +
        `<p>Shayad link galat hai ya ye title hata diya gaya hai.</p>` +
        `<a class="btn btn-primary" href="#/browse">Browse anime →</a></div></div>`;
      return;
    }

    AK.setTitle(item.title);
    AK.pushRecent(item.id);

    const playlists = Array.isArray(item.playlists) ? item.playlists : [];
    const wheres = Array.isArray(item.where) ? item.where : [];
    const t = Array.isArray(item.theme) ? item.theme : [];
    const c1 = AK.toHex(t[0], "#7c5cff");
    const c2 = AK.toHex(t[1], "#ff4d8d");
    const c3 = AK.toHex(t[2], "#120b2e");
    const channelUrl = AK.safeUrl(item.channelUrl);
    const saved = AK.isSaved(item.id);

    const playlistCard = (p) =>
      `<div class="pl-card">` +
        `<div class="pl-top"><span class="pl-lang">${esc(p.lang || "Official")}</span><span class="pl-channel">${esc(p.channel || item.channel || "")}</span></div>` +
        `<div class="pl-label">${esc(p.label || "Official Playlist")}</div>` +
        (p.note ? `<div class="pl-note">${esc(p.note)}</div>` : "") +
        `<div class="pl-actions">` +
          `<button class="btn btn-primary btn-sm" type="button" data-watch-anime="${esc(item.id)}" data-watch-playlist="${esc(p.id)}">▶ Watch free</button>` +
          `<a class="btn btn-ghost btn-sm" href="https://www.youtube.com/playlist?list=${encodeURIComponent(p.id)}" target="_blank" rel="noopener noreferrer">YouTube ↗</a>` +
        `</div>` +
      `</div>`;

    const playlistPanel = playlists.length
      ? `<section class="panel" aria-labelledby="pl-title">` +
          `<div class="panel-head">` +
            `<div><h2 class="panel-title" id="pl-title">Official playlists · free &amp; legal</h2>` +
            `<p class="panel-sub">Har player seedhe rights-holder channel se embed hota hai — ads aur views unhi ko jaate hain.</p></div>` +
          `</div>` +
          `<div class="pl-grid">${playlists.map(playlistCard).join("")}</div>` +
          `<p class="legal-note">Playlist availability aur episode count region ke hisaab se badal sakte hain. Agar embed na chale to “YouTube ↗” se official playlist kholein.</p>` +
        `</section>`
      : `<div class="free-banner" role="note"><span aria-hidden="true">ℹ️</span><div><strong>Official free playlist abhi available nahi.</strong><br>Is title ke liye free YouTube upload abhi list nahi hua — neeche “Where to watch legally” me official streaming options dekho. Watch Free All sirf legal platforms par le jaata hai.</div></div>`;

    const whereCards = wheres.map((w) => {
      const url = AK.safeUrl(w.url);
      if (!url) return "";
      const color = PLATFORM_COLORS[w.platform] || "#8b5cf6";
      return (
        `<a class="where-card" href="${esc(url)}" target="_blank" rel="noopener noreferrer">` +
          `<span class="where-logo" style="--wl:${color}" aria-hidden="true">${esc(String(w.platform || "?").slice(0, 1))}</span>` +
          `<span class="where-info"><strong>${esc(w.platform)}</strong><small>${esc(w.type || "Official platform")}</small></span>` +
          `<span class="where-arrow" aria-hidden="true">↗</span>` +
        `</a>`
      );
    }).join("");

    const facts = [
      ["Studio", item.studio],
      ["Year", item.year],
      ["Episodes", item.episodes],
      ["Age rating", item.age],
      ["Genres", (item.genres || []).join(", ")],
      ["Languages", (item.languages || []).join(", ")],
      ["Original title", item.native]
    ].filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== "" && String(value) !== "0");

    const factsHtml =
      facts.map(([label, value]) => `<div class="fact"><span>${esc(label)}</span><strong>${esc(String(value))}</strong></div>`).join("") +
      (channelUrl
        ? `<div class="fact"><span>Official channel</span><strong><a href="${esc(channelUrl)}" target="_blank" rel="noopener noreferrer" style="color:#c4b5fd">${esc(item.channel || "YouTube")} ↗</a></strong></div>`
        : "");

    const related = st.catalog
      .filter((other) => other.id !== item.id)
      .map((other) => {
        const overlap = (other.genres || []).filter((g) => (item.genres || []).includes(g)).length;
        return { other, score: overlap * 10 + (other.free ? 3 : 0) + (other.rating || 0) / 10 };
      })
      .filter((entry) => entry.score >= 10)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
      .map((entry) => entry.other);

    root.innerHTML =
      `<div class="view">` +
        `<div class="detail-hero" style="--c1:${c1};--c2:${c2};--c3:${c3}">` +
          `<div class="detail-art" aria-hidden="true"><span>${esc(item.kanji || item.native || "アニメ")}</span></div>` +
          `<div class="detail-inner">` +
            `<a class="back-link" href="#/browse">← Browse par wapas</a>` +
            `<div class="detail-head">` +
              `<div class="detail-poster">` +
                (item.kanji ? `<span class="poster-kanji" aria-hidden="true">${esc(item.kanji)}</span>` : "") +
              `</div>` +
              `<div class="detail-copy">` +
                `<div class="detail-pills">` +
                  (item.free ? `<span class="tag green">✓ Official &amp; free</span>` : `<span class="tag amber">Streaming only</span>`) +
                  (item.badge ? `<span class="tag accent">${esc(item.badge)}</span>` : "") +
                `</div>` +
                `<h1>${esc(item.title)}</h1>` +
                (item.native ? `<div class="detail-native">${esc(item.native)}</div>` : "") +
                `<div class="detail-meta-row">` +
                  `<span class="tag star">★ ${AK.fmtScore(item.rating)}/10</span>` +
                  `<span class="tag">${esc(String(item.year || ""))}</span>` +
                  `<span class="tag">${esc(String(item.episodes || 0))} episodes</span>` +
                  (item.age ? `<span class="tag">${esc(item.age)}</span>` : "") +
                  (item.studio ? `<span class="tag">${esc(item.studio)}</span>` : "") +
                `</div>` +
                `<p class="detail-synopsis">${esc(item.synopsis || "")}</p>` +
                `<div class="detail-langs">` +
                  (playlists.length ? `<span class="tag green">✓ ${playlists.length} official playlist${playlists.length === 1 ? "" : "s"}</span>` : "") +
                  (item.languages || []).map((l) => `<span class="tag">${esc(l)}</span>`).join("") +
                `</div>` +
                `<div class="detail-actions">` +
                  (playlists.length ? `<button class="btn btn-primary" type="button" data-watch-anime="${esc(item.id)}">▶ Play official</button>` : "") +
                  `<button class="btn btn-ghost" type="button" data-save="${esc(item.id)}" data-save-text data-title="${esc(item.title)}" aria-pressed="${saved}">${saved ? "✓ In My List" : "＋ My List"}</button>` +
                  `<button class="btn btn-ghost" type="button" data-share-title="${esc(item.title)}" data-share-path="#/anime/${encodeURIComponent(item.id)}">Share</button>` +
                  (channelUrl ? `<a class="btn btn-ghost" href="${esc(channelUrl)}" target="_blank" rel="noopener noreferrer">Official channel ↗</a>` : "") +
                `</div>` +
              `</div>` +
            `</div>` +
          `</div>` +
        `</div>` +

        `<div class="detail-body">` +
          `<div class="detail-grid">` +
            `<div class="detail-main">` +
              playlistPanel +
              ui.adSlot("detail-inline") +
              `<section class="panel" aria-labelledby="reviews-title">` +
                `<div class="panel-head">` +
                  `<div><h2 class="panel-title" id="reviews-title">Reviews &amp; ratings</h2>` +
                  `<p class="panel-sub">Reader reviews aur Watch Free All Team ke editorial notes. Apna experience share karo!</p></div>` +
                `</div>` +
                `<div id="review-summary"></div>` +
                `<form class="review-form" id="review-form" novalidate>` +
                  `<div class="form-row">` +
                    `<label>Aapka naam (optional)<input type="text" id="rv-name" maxlength="40" placeholder="Anonymous" autocomplete="nickname"></label>` +
                    `<label class="rating-field">Rating <span><output id="rv-rating-out" for="rv-rating">8.0</output>/10</span>` +
                      `<input type="range" id="rv-rating" min="1" max="10" step="0.5" value="8" aria-label="Rating out of 10"></label>` +
                  `</div>` +
                  `<label>Review likho<textarea id="rv-text" maxlength="1000" placeholder="Kya achha laga? Kaunse episodes? (min 5 characters)" required></textarea></label>` +
                  `<button class="btn btn-primary btn-sm" type="submit" id="rv-submit">Review post karo</button>` +
                  `<p class="contact-status" id="rv-status" role="status" aria-live="polite"></p>` +
                  `<p class="legal-note">Reviews public hain. Spam, abuse ya spoilers admin remove kar sakta hai. Zyada reviews bhejne par rate limit lagti hai.</p>` +
                `</form>` +
                `<div id="review-list" class="review-list"></div>` +
              `</section>` +
            `</div>` +
            `<aside class="detail-side">` +
              `<section class="panel" id="where-panel" aria-labelledby="where-title">` +
                `<div class="panel-head"><div><h2 class="panel-title" id="where-title">Where to watch legally</h2>` +
                `<p class="panel-sub">Official platforms aur channels — koi piracy nahi.</p></div></div>` +
                (whereCards
                  ? `<div class="where-list">${whereCards}</div>`
                  : `<p class="panel-sub">Is title ke liye official streaming link abhi list nahi hua.${playlists.length ? " Upar diye official YouTube playlists free hain." : " Official channel page check karein."}</p>`) +
                `<p class="legal-note">Watch Free All koi video host nahi karta. Sabhi links official platforms ya rights-holder channels par le jaate hain. Availability region ke hisaab se badal sakti hai.</p>` +
              `</section>` +
              `<section class="panel" aria-labelledby="facts-title">` +
                `<div class="panel-head"><h2 class="panel-title" id="facts-title">Details</h2></div>` +
                `<div class="facts">${factsHtml}</div>` +
              `</section>` +
            `</aside>` +
          `</div>` +
        `</div>` +

        (related.length
          ? ui.rowSection({ eyebrow: "More like this", title: "Agar ye pasand aaya to ye bhi try karo", items: related, link: "#/browse", linkText: "Browse all →" })
          : "") +
      `</div>`;

    /* Reviews (render + submit) */
    const summaryEl = AK.$("#review-summary", root);
    const listEl = AK.$("#review-list", root);

    const reviewListHtml = () => {
      const reviews = AK.reviewsFor(item.id);
      if (!reviews.length) return `<p class="panel-sub">Abhi tak koi review nahi — pehla review aap hi likho!</p>`;
      return reviews.map((r) => {
        const team = String(r.name || "").toLowerCase() === "watch free all team";
        return (
          `<article class="review">` +
            `<div class="review-top">` +
              `<span class="review-name">${esc(r.name || "Anonymous")}</span>` +
              (team ? `<span class="review-team">Editorial</span>` : "") +
              `<span class="review-rating">★ ${AK.fmtScore(r.rating)}/10</span>` +
            `</div>` +
            `<div class="review-date">${esc(AK.fmtDate(r.createdAt))}${r.local ? " · preview mode" : ""}</div>` +
            `<p class="review-text">${esc(r.text || "")}</p>` +
          `</article>`
        );
      }).join("");
    };

    const summaryHtml = () => {
      const reviews = AK.reviewsFor(item.id);
      if (!reviews.length) return "";
      const avg = reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / reviews.length;
      return (
        `<div class="review-summary">` +
          `<div class="review-score"><strong>${avg.toFixed(1)}</strong><span>/10</span></div>` +
          `<div><div class="review-count">${reviews.length} review${reviews.length === 1 ? "" : "s"}</div>` +
          `<div class="review-note">Watch Free All readers + editorial notes</div></div>` +
        `</div>`
      );
    };

    const refreshReviews = () => {
      if (summaryEl) summaryEl.innerHTML = summaryHtml();
      if (listEl) listEl.innerHTML = reviewListHtml();
    };
    refreshReviews();

    const form = AK.$("#review-form", root);
    const ratingInput = AK.$("#rv-rating", root);
    const ratingOut = AK.$("#rv-rating-out", root);
    if (ratingInput && ratingOut) {
      ratingInput.addEventListener("input", () => {
        ratingOut.textContent = Number(ratingInput.value).toFixed(1);
      });
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (form.dataset.busy === "1") return;
      const status = AK.$("#rv-status", root);
      const nameInput = AK.$("#rv-name", root);
      const textInput = AK.$("#rv-text", root);
      const submitBtn = AK.$("#rv-submit", root);
      const setStatus = (message, isError) => {
        if (!status) return;
        status.textContent = message;
        status.classList.toggle("err", Boolean(isError));
      };
      const name = (nameInput.value || "").trim().slice(0, 40);
      const text = (textInput.value || "").trim();
      const rating = Math.round((Number(ratingInput.value) || 8) * 2) / 2;
      if (text.length < 5) {
        setStatus("Review kam se kam 5 characters ka hona chahiye.", true);
        textInput.focus();
        return;
      }
      form.dataset.busy = "1";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Post ho raha hai…";
      }
      setStatus("", false);
      try {
        const res = await AK.api("/api/reviews", {
          method: "POST",
          body: { animeId: item.id, name, rating, text }
        });
        st.reviews.unshift(res.review);
        textInput.value = "";
        setStatus("Shukriya! Aapka review post ho gaya.", false);
        AK.toast("Review post ho gaya — thanks!");
      } catch (error) {
        if (error.offline) {
          const local = {
            id: AK.uid("local"),
            animeId: item.id,
            name: name || "Anonymous",
            rating,
            text,
            createdAt: new Date().toISOString(),
            local: true
          };
          st.reviews.unshift(local);
          AK.addOfflineReview(local);
          textInput.value = "";
          setStatus("Preview mode: review is browser me locally save ho gaya. Server mode me sab users ko dikhega.", false);
          AK.toast("Review locally save ho gaya (preview mode)");
        } else {
          setStatus(error.message || "Review save nahi ho paya. Thodi der baad try karein.", true);
        }
      } finally {
        form.dataset.busy = "0";
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = "Review post karo";
        }
        refreshReviews();
      }
    });

    ui.wireRows(root);
    ui.mountAds(root);
  };
})();
