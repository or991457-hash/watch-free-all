/* =========================================================
   Watch Free All view: Home
   ========================================================= */
(function () {
  "use strict";

  const AK = window.AK;
  const esc = AK.esc;
  const ui = AK.ui;

  function featuredItems() {
    const cat = AK.state.catalog;
    let list = cat.filter((item) => item.featured);
    if (list.length < 2) list = cat.filter((item) => item.trending);
    if (!list.length) list = cat.slice(0, 5);
    return list.sort((a, b) => (b.trending ? 1 : 0) - (a.trending ? 1 : 0) || (b.rating || 0) - (a.rating || 0)).slice(0, 6);
  }

  function heroHtml(item, index, list) {
    const t = Array.isArray(item.theme) ? item.theme : [];
    const c1 = AK.toHex(t[0], "#7c5cff");
    const c2 = AK.toHex(t[1], "#ff4d8d");
    const c3 = AK.toHex(t[2], "#120b2e");
    const hasFree = AK.playlistsCount(item) > 0;
    const tags = [];
    if (item.badge) tags.push(`<span class="tag">${esc(item.badge)}</span>`);
    tags.push(`<span class="tag">★ ${AK.fmtScore(item.rating)}</span>`);
    if (item.year) tags.push(`<span class="tag">${esc(String(item.year))}</span>`);
    if (item.episodes) tags.push(`<span class="tag">${esc(String(item.episodes))} eps</span>`);
    (item.languages || []).slice(0, 3).forEach((lang) => tags.push(`<span class="tag">${esc(lang)}</span>`));

    const actions = hasFree
      ? `<button class="btn btn-primary" type="button" data-watch-anime="${esc(item.id)}">▶ Free me dekho</button>` +
        `<a class="btn btn-ghost" href="#/anime/${encodeURIComponent(item.id)}">Details &amp; reviews →</a>`
      : `<a class="btn btn-primary" href="#/anime/${encodeURIComponent(item.id)}">Where to watch →</a>`;

    const dots = list.map((entry, i) =>
      `<button class="hero-dot${i === index ? " active" : ""}" type="button" data-hero-dot="${i}" aria-label="Featured ${i + 1}: ${esc(entry.title)}"${i === index ? ' aria-current="true"' : ""}></button>`
    ).join("");

    return (
      `<section class="hero" style="--h1:${c1};--h2:${c2};--h3:${c3}" aria-label="Featured anime">` +
        `<div class="hero-art" aria-hidden="true"><span class="hero-kanji">${esc(item.kanji || item.native || "アニメ")}</span><span class="hero-ring"></span></div>` +
        `<div class="hero-inner">` +
          `<div class="hero-content">` +
            `<div class="hero-kicker"><span class="dot"></span>Featured · Official${hasFree ? " &amp; free" : " streaming"}</div>` +
            `<h1 class="hero-title">${esc(item.title)}</h1>` +
            (item.native ? `<div class="hero-native">${esc(item.native)}</div>` : "") +
            `<div class="hero-tags">${tags.join("")}</div>` +
            `<p class="hero-synopsis">${esc(item.synopsis || "")}</p>` +
            `<div class="hero-actions">${actions}</div>` +
            `<p class="hero-trust">${hasFree ? "✓ Official YouTube playlist — views aur ad revenue seedhe rights holders ko." : "✓ Legal streaming links — official platforms par availability check karein."}</p>` +
          `</div>` +
          `<div class="hero-poster" aria-hidden="true">` +
            `<span class="hero-poster-kanji">${esc(item.kanji || "あ")}</span>` +
            `<span class="hero-poster-title">${esc(item.title)}</span>` +
          `</div>` +
        `</div>` +
        `<div class="hero-dots" role="group" aria-label="Featured slides">${dots}</div>` +
      `</section>`
    );
  }

  AK.views.home = function (root) {
    const st = AK.state;
    const cat = st.catalog;
    const featured = featuredItems();

    AK.setTitle("");

    const trending = cat.filter((item) => item.trending)
      .sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.year || 0) - (a.year || 0))
      .slice(0, 12);

    const freeOfficial = cat.filter((item) => item.free && AK.playlistsCount(item) > 0)
      .sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (b.rating || 0) - (a.rating || 0));

    const hindi = freeOfficial.filter((item) => /hindi/i.test(item.badge || "") || (item.languages || []).includes("Hindi")).slice(0, 12);

    const latestNews = st.news.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const slots = ((st.schedule && st.schedule.slots) || []).slice(0, 4);
    const genres = AK.allGenres().slice(0, 14);

    const trust = [
      ["✓", "Official embeds only", "No re-uploads, no piracy"],
      ["▶", "Free &amp; legal", "Muse &amp; Ani-One YouTube"],
      ["あ", "Hindi · Tamil · Telugu", "Official dubs &amp; subs"],
      ["♥", "Views = support", "Revenue rights holders ko"]
    ].map(([icon, title, sub]) =>
      `<div class="trust-item"><span class="trust-icon" aria-hidden="true">${icon}</span><div><strong>${title}</strong><span>${sub}</span></div></div>`
    ).join("");

    const schedulePreview = slots.length
      ? `<div class="panel">` +
          `<div class="panel-head">` +
            `<div><h2 class="panel-title">Aaj aur is hafte ke official slots</h2><p class="panel-sub">${esc(st.schedule.note || "")}</p></div>` +
            `<a class="section-link" href="#/schedule">Poora schedule →</a>` +
          `</div>` +
          `<div class="slot-list">${slots.map((slot) => ui.slotHtml(slot)).join("")}</div>` +
        `</div>`
      : "";

    const html =
      `<div class="view">` +
        `<div id="hero-root">${featured.length ? heroHtml(featured[0], 0, featured) : ""}</div>` +

        `<div class="trust-strip" aria-label="Watch Free All promises">${trust}</div>` +

        (!cat.length
          ? `<div class="empty-state section"><div class="empty-icon">📚</div><h2>Catalog abhi khaali hai</h2><p>Admin panel se pehla anime add karo ya <code>data/catalog.json</code> seed karo.</p></div>`
          : "") +

        ui.rowSection({ eyebrow: "Trending now", title: "Aaj kya chal raha hai", items: trending, link: "#/browse", linkText: "Sab dekho →" }) +

        ui.rowSection({ eyebrow: "100% free · official", title: "YouTube par legally free", items: freeOfficial, link: "#/browse?free=1", linkText: "Saare free titles →" }) +

        ui.adSlot("home-mid") +

        ui.rowSection({ eyebrow: "Hindi me dekho", title: "Hindi dubbed · official", items: hindi, link: "#/browse?lang=Hindi", linkText: "Sab Hindi titles →" }) +

        `<section class="section" aria-labelledby="feed-title">` +
          `<div class="section-head">` +
            `<div><div class="eyebrow">Live · official channels</div><h2 class="section-title" id="feed-title">Latest official uploads</h2></div>` +
            `<button class="section-link" type="button" data-feed-refresh>↻ Refresh feed</button>` +
          `</div>` +
          `<div id="feed-area">${ui.feedArea()}</div>` +
        `</section>` +

        (schedulePreview
          ? `<section class="section" aria-labelledby="schedule-title"><div class="section-head"><div><div class="eyebrow">Release radar</div><h2 class="section-title" id="schedule-title">Official upload schedule</h2></div><a class="section-link" href="#/schedule">Full schedule →</a></div>${schedulePreview}</section>`
          : "") +

        `<section class="cta-banner" aria-labelledby="quiz-cta-title">` +
          `<div><div class="eyebrow">Confused kya dekhein?</div><h2 id="quiz-cta-title">5 sawaal, 30 second — apna next anime paao</h2><p>Quiz aapke taste ke hisaab se official free anime suggest karta hai. Koi login nahi, sirf mazaa.</p></div>` +
          `<a class="btn btn-primary" href="#/quiz">Quiz shuru karo →</a>` +
        `</section>` +

        (latestNews.length
          ? `<section class="section" aria-labelledby="news-title">` +
              `<div class="section-head"><div><div class="eyebrow">News &amp; guides</div><h2 class="section-title" id="news-title">Latest from Watch Free All</h2></div><a class="section-link" href="#/news">Sab news →</a></div>` +
              `<div class="news-grid">${latestNews.slice(0, 3).map((a) => ui.newsCard(a)).join("")}</div>` +
            `</section>`
          : "") +

        (genres.length
          ? `<section class="section" aria-labelledby="genres-title">` +
              `<div class="section-head"><div><div class="eyebrow">Explore</div><h2 class="section-title" id="genres-title">Genres ke hisaab se browse karo</h2></div></div>` +
              `<div class="genre-list">${genres.map((g) => `<a class="genre-chip" href="#/browse?genre=${encodeURIComponent(g.genre)}">${esc(g.genre)} <span style="opacity:.55">${g.count}</span></a>`).join("")}</div>` +
            `</section>`
          : "") +

        ui.adSlot("home-bottom") +
      `</div>`;

    root.innerHTML = html;

    /* Hero slider */
    const heroRoot = AK.$("#hero-root", root);
    let timer = null;
    const total = featured.length;

    const stop = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      st.heroTimer = null;
    };
    const start = () => {
      stop();
      if (total > 1) {
        timer = setInterval(() => renderHero(st.heroIndex + 1), 7000);
        st.heroTimer = timer;
      }
    };
    const renderHero = (index) => {
      if (!heroRoot || !total) return;
      st.heroIndex = ((index % total) + total) % total;
      heroRoot.innerHTML = heroHtml(featured[st.heroIndex], st.heroIndex, featured);
    };

    if (heroRoot && total) {
      renderHero(st.heroIndex >= total ? 0 : st.heroIndex);
      start();
      AK.onCleanup(stop);
      heroRoot.addEventListener("click", (event) => {
        const dot = event.target.closest("[data-hero-dot]");
        if (!dot) return;
        renderHero(Number(dot.dataset.heroDot));
        start();
      });
      heroRoot.addEventListener("mouseenter", stop);
      heroRoot.addEventListener("mouseleave", start);
      heroRoot.addEventListener("focusin", stop);
      heroRoot.addEventListener("focusout", (event) => {
        if (!event.relatedTarget || !heroRoot.contains(event.relatedTarget)) start();
      });
    }

    /* Live feed */
    if (st.mode === "server") {
      if (st.feed.status === "idle" || st.feed.status === "error") AK.loadFeed();
      else AK.refreshFeedUI();
    } else {
      AK.refreshFeedUI();
    }

    ui.wireRows(root);
    ui.mountAds(root);
  };
})();
