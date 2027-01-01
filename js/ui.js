/* =========================================================
   Watch Free All UI: cards, rows, ads, ad-gate & official player
   ========================================================= */
(function () {
  "use strict";

  const AK = window.AK;
  const esc = AK.esc;
  const ui = AK.ui;

  function themeVars(item) {
    const t = Array.isArray(item.theme) ? item.theme : [];
    const c1 = AK.toHex(t[0], "#7c5cff");
    const c2 = AK.toHex(t[1], "#ff4d8d");
    const c3 = AK.toHex(t[2], "#120b2e");
    return `--c1:${c1};--c2:${c2};--c3:${c3}`;
  }
  ui.themeVars = themeVars;

  ui.poster = function (item) {
    const free = Boolean(item.free);
    return (
      `<div class="poster" style="${themeVars(item)}">` +
      (item.kanji ? `<span class="poster-kanji" aria-hidden="true">${esc(item.kanji)}</span>` : "") +
      `<span class="poster-pill ${free ? "free" : "stream"}">${free ? "Free · Official" : "Streaming"}</span>` +
      `<span class="poster-scrim"></span>` +
      `<div class="poster-bottom">` +
      (item.badge ? `<span class="poster-badge">${esc(item.badge)}</span>` : "") +
      `<div class="poster-title">${esc(item.title)}</div>` +
      `</div>` +
      `</div>`
    );
  };

  ui.card = function (item) {
    const saved = AK.isSaved(item.id);
    const href = `#/anime/${encodeURIComponent(item.id)}`;
    const metaBits = [
      `<span class="star">★ ${AK.fmtScore(item.rating)}</span>`,
      `<span>${esc(String(item.year || ""))}</span>`,
      `<span>${esc(item.episodes ? `${item.episodes} eps` : item.badge || "")}</span>`
    ].join("");
    return (
      `<article class="card" data-anime-card="${esc(item.id)}">` +
      `<a class="card-link" href="${href}" aria-label="${esc(item.title)} — details dekho">${ui.poster(item)}</a>` +
      `<button class="card-save ${saved ? "saved" : ""}" type="button" data-save="${esc(item.id)}" data-title="${esc(item.title)}" aria-pressed="${saved}" aria-label="${saved ? "Remove" : "Add"} ${esc(item.title)} ${saved ? "from" : "to"} My List">${saved ? "✓" : "＋"}</button>` +
      `<div class="card-meta">${metaBits}</div>` +
      `</article>`
    );
  };

  ui.rowSection = function ({ title, eyebrow, items, link, linkText, id }) {
    if (!items || !items.length) return "";
    return (
      `<section class="section"${id ? ` id="${esc(id)}"` : ""}>` +
      `<div class="section-head">` +
      `<div><div class="eyebrow">${esc(eyebrow || "")}</div><h2 class="section-title">${esc(title)}</h2></div>` +
      (link ? `<a class="section-link" href="${esc(link)}">${esc(linkText || "Sab dekho →")}</a>` : "") +
      `</div>` +
      `<div class="row-wrap">` +
      `<button class="row-arrow prev" type="button" data-row-dir="-1" aria-label="Pichhle anime" hidden>‹</button>` +
      `<div class="row">${items.map((item) => ui.card(item)).join("")}</div>` +
      `<button class="row-arrow next" type="button" data-row-dir="1" aria-label="Aage ke anime">›</button>` +
      `</div>` +
      `</section>`
    );
  };

  ui.wireRows = function (root = document) {
    AK.$$(".row-wrap", root).forEach((wrap) => {
      const row = wrap.querySelector(".row");
      const prev = wrap.querySelector(".prev");
      const next = wrap.querySelector(".next");
      if (!row || !prev || !next) return;
      const update = () => {
        const max = row.scrollWidth - row.clientWidth;
        prev.hidden = row.scrollLeft <= 4;
        next.hidden = max <= 4 || row.scrollLeft >= max - 4;
      };
      row.addEventListener("scroll", update, { passive: true });
      update();
    });
  };

  /* ---------- Ad slots ---------- */

  const HOUSE_ADS = [
    {
      title: "Quiz khelo, apna next anime paao",
      text: "5 sawaal, 30 second — aapke taste ke hisaab se official free anime suggestions.",
      cta: "Quiz shuru karo →",
      href: "#/quiz"
    },
    {
      title: "Aapki watchlist, ek jagah",
      text: "Jo dekhna hai ya dekh rahe ho, My List me save karo — sab isi browser me, bina login.",
      cta: "My List kholo →",
      href: "#/mylist"
    },
    {
      title: "Anime legally free kahan dekhein?",
      text: "Muse India, Muse Hindi Dub aur Ani-One India ka poora guide — sirf official sources ke saath.",
      cta: "Guide padho →",
      href: "#/news/anime-legally-free-india-guide"
    }
  ];

  function houseIndex(slotId) {
    let sum = 0;
    for (let i = 0; i < slotId.length; i += 1) sum += slotId.charCodeAt(i);
    return sum % HOUSE_ADS.length;
  }

  ui.adSlot = function (slotId, opts = {}) {
    const s = AK.state.settings || {};
    if (s.adSlots === false) return "";
    const label = opts.label || "Advertisement";
    if (s.adsenseClient) {
      return (
        `<aside class="ad-slot" aria-label="Advertisement">` +
        `<span class="ad-label">${esc(label)}</span>` +
        `<ins class="adsbygoogle" style="display:block;min-height:90px" data-ad-client="${esc(s.adsenseClient)}" data-ad-format="auto" data-full-width-responsive="true"></ins>` +
        `</aside>`
      );
    }
    const ad = HOUSE_ADS[houseIndex(slotId)];
    return (
      `<aside class="ad-slot" aria-label="Advertisement">` +
      `<span class="ad-label">${esc(label)}</span>` +
      `<div class="ad-house">` +
      `<div><strong>${esc(ad.title)}</strong><span>${esc(ad.text)}</span></div>` +
      `<a class="btn btn-soft btn-sm" href="${esc(ad.href)}">${esc(ad.cta)}</a>` +
      `</div>` +
      `</aside>`
    );
  };

  function loadAdsenseScript(client) {
    /* Avoid a duplicate loader when the AdSense script is already embedded in HTML. */
    if (!client || document.querySelector('script[data-adsense], script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]')) return;
    const script = document.createElement("script");
    script.async = true;
    script.crossOrigin = "anonymous";
    script.dataset.adsense = "1";
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
    document.head.appendChild(script);
  }

  ui.mountAds = function (root = document) {
    const s = AK.state.settings || {};
    if (!s.adsenseClient) return;
    loadAdsenseScript(s.adsenseClient);
    AK.$$("ins.adsbygoogle", root).forEach(() => {
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch { /* ignore */ }
    });
  };

  /* ---------- Live feed cards ---------- */

  function feedCard(item) {
    const url = AK.safeUrl(item.url);
    const thumb = AK.safeUrl(item.thumbnail);
    return (
      `<a class="feed-card" href="${esc(url || "#")}"${url ? ' target="_blank" rel="noopener noreferrer"' : ""}>` +
      `<span class="feed-thumb">` +
      (thumb ? `<img src="${esc(thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : "") +
      `<span class="feed-play" aria-hidden="true">▶</span>` +
      `</span>` +
      `<span class="feed-body">` +
      `<span class="feed-channel">${esc(item.channel || "Official channel")}</span>` +
      `<span class="feed-title">${esc(item.title || "Official upload")}</span>` +
      `<span class="feed-time">${esc(AK.timeAgo(item.published))} · YouTube ↗</span>` +
      `</span>` +
      `</a>`
    );
  }

  ui.feedArea = function () {
    const st = AK.state;
    const f = st.feed;
    if (st.mode === "local" || f.status === "offline") {
      return (
        `<div class="panel"><p class="panel-sub">Live feed server mode me chalta hai — <code>node server.js</code> chalane ke baad yahan Muse India, Muse Hindi Dub aur Ani-One India ke latest official uploads automatically dikhenge.</p></div>`
      );
    }
    if (f.status === "loading" || f.status === "idle") {
      return (
        `<div class="feed-grid" aria-hidden="true">` +
        `<div class="feed-skel"></div><div class="feed-skel"></div><div class="feed-skel"></div><div class="feed-skel"></div>` +
        `</div>`
      );
    }
    if (f.items.length) {
      return `<div class="feed-grid">${f.items.slice(0, 8).map(feedCard).join("")}</div>`;
    }
    return (
      `<div class="panel"><p class="panel-sub">${f.status === "error" ? "Live feed abhi load nahi ho paya. Thodi der baad try karein ya official channels seedhe dekhein." : "Official channels par abhi koi naya video nahi mila — seedhe channel page par check karein."}</p></div>`
    );
  };

  /* ---------- News cards ---------- */

  const NEWS_KANJI = { Guide: "案", Explainer: "解", List: "番", About: "私", News: "報" };

  ui.newsCard = function (article) {
    const t = Array.isArray(article.theme) ? article.theme : [];
    const style = `--c1:${AK.toHex(t[0], "#7c5cff")};--c2:${AK.toHex(t[1], "#ff4d8d")};--c3:${AK.toHex(t[2], "#120b2e")}`;
    const href = `#/news/${encodeURIComponent(article.slug)}`;
    const kanji = NEWS_KANJI[article.category] || "報";
    return (
      `<article class="news-card">` +
      `<a class="news-cover" href="${href}" style="${style}" aria-label="${esc(article.title)}">` +
      `<span class="news-cat">${esc(article.category || "News")}</span>` +
      `<span class="news-cover-kanji" aria-hidden="true">${esc(kanji)}</span>` +
      `</a>` +
      `<div class="news-body">` +
      `<div class="news-meta">${esc(AK.fmtDate(article.date))} · ${esc(article.readTime || "4 min")}</div>` +
      `<h3><a href="${href}">${esc(article.title)}</a></h3>` +
      `<p>${esc(article.excerpt || "")}</p>` +
      `<a class="section-link" href="${href}">Padho →</a>` +
      `</div>` +
      `</article>`
    );
  };

  /* ---------- Schedule helpers ---------- */

  ui.istToday = function () {
    try {
      return new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "Asia/Kolkata" }).format(new Date());
    } catch {
      return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date().getDay()];
    }
  };

  ui.isSlotToday = function (slot) {
    const today = ui.istToday();
    if (slot.day === "Daily") return true;
    if (slot.day === "Mon-Fri") return ["Mon", "Tue", "Wed", "Thu", "Fri"].includes(today);
    return slot.day === today;
  };

  ui.slotHtml = function (slot, opts = {}) {
    const isToday = ui.isSlotToday(slot);
    let animeTag = "";
    if (slot.animeId) {
      const anime = AK.findAnime(slot.animeId);
      if (anime) animeTag = `<a class="tag accent" href="#/anime/${encodeURIComponent(anime.id)}">${esc(anime.title)} →</a>`;
    }
    return (
      `<div class="slot${isToday ? " today" : ""}">` +
      `<div class="slot-time"><strong>${esc(slot.time || "--:--")}</strong><span>IST</span></div>` +
      `<div class="slot-info">` +
      `<h4>${esc(slot.title || "Official upload")}</h4>` +
      (slot.note ? `<p>${esc(slot.note)}</p>` : "") +
      `<div class="slot-meta">` +
      (isToday ? `<span class="tag green">Aaj</span>` : "") +
      `<span class="tag">${esc(slot.day || "Daily")}</span>` +
      (slot.channel ? `<span class="tag accent">${esc(slot.channel)}</span>` : "") +
      animeTag +
      `</div>` +
      `</div>` +
      `</div>`
    );
  };

  /* ---------- Share ---------- */

  ui.copyText = async function (text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch { /* fall through */ }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  };

  ui.share = async function (title, path) {
    let url = path || location.href;
    try { url = new URL(url, location.href).href; } catch { /* keep raw */ }
    if (navigator.share) {
      try {
        await navigator.share({ title, text: `${title} — Watch Free All`, url });
        return;
      } catch (error) {
        if (error && error.name === "AbortError") return;
      }
    }
    const ok = await ui.copyText(url);
    AK.toast(ok ? "Link copy ho gaya!" : "Link copy nahi ho paya — address bar se copy karein.");
  };

  /* ---------- Ad gate + official YouTube player ---------- */

  AK.watch = function (anime, playlist) {
    if (!anime || !playlist) {
      AK.toast("Is title ke liye official free playlist abhi available nahi hai.");
      return;
    }
    const gate = (AK.state.settings && AK.state.settings.adGate) || {};
    if (!gate.enabled || Number(gate.duration) <= 0 || AK.hasAdPass()) {
      AK.openPlayer(anime, playlist);
      return;
    }
    AK.openAdGate(anime, playlist);
  };

  AK.watchByIds = function (animeId, playlistId) {
    const anime = AK.findAnime(animeId);
    if (!anime) return;
    const lists = Array.isArray(anime.playlists) ? anime.playlists : [];
    const playlist = lists.find((p) => p.id === playlistId) || lists[0];
    if (!playlist) {
      AK.toast("Is anime ke liye official free playlist abhi available nahi hai.");
      return;
    }
    AK.watch(anime, playlist);
  };

  AK.openAdGate = function (anime, playlist) {
    const settings = AK.state.settings || {};
    const gate = settings.adGate || {};
    const duration = Math.max(1, Math.min(30, Math.round(Number(gate.duration) || 5)));
    const accent = AK.toHex(gate.accent, "#7c5cff");
    const brand = settings.siteName || "Watch Free All";
    const tagline = settings.tagline || "Official anime. Free. Legal.";
    const ctaUrl = AK.safeUrl(gate.ctaUrl) || "/about.html";
    const external = /^https?:\/\//i.test(ctaUrl);

    AK.openModal(
      `<div class="ad-modal-top">` +
        `<span class="ad-label">${esc(gate.label || "Sponsored")} · ${esc(brand)}</span>` +
        `<button class="modal-x" type="button" data-close-modal aria-label="Ad band karo" data-autofocus>✕</button>` +
      `</div>` +
      `<div class="ad-visual" style="--ad-accent:${accent}">` +
        `<span class="ad-mark" aria-hidden="true">あ</span>` +
        `<div><strong>${esc(brand)}</strong><small>${esc(tagline)}</small></div>` +
      `</div>` +
      `<h2 class="ad-headline">${esc(gate.headline || "Ek chhota break, phir anime!")}</h2>` +
      `<p class="ad-body">${esc(gate.body || "")}</p>` +
      `<a class="btn btn-ghost btn-sm" href="${esc(ctaUrl)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${esc(gate.ctaText || "Learn more")} →</a>` +
      `<div class="ad-progress" aria-hidden="true"><span data-ad-bar></span></div>` +
      `<div class="ad-footer">` +
        `<span class="ad-timer" data-ad-timer role="timer">Ad ke baad player khulega · ${duration}s</span>` +
        `<button class="btn btn-primary btn-sm" type="button" data-ad-go disabled>Player kholo ▶</button>` +
      `</div>` +
      `<p class="ad-note">Sponsored slot — ${esc(brand)} ko free rakhne ke liye. Is session ke liye ek hi ad, phir agli baar player seedha khulega. Player official YouTube channel se embed hota hai.</p>`,
      { className: "ad-modal", label: "Advertisement — player khulne wala hai" }
    );

    const bar = AK.$("[data-ad-bar]");
    const timer = AK.$("[data-ad-timer]");
    const go = AK.$("[data-ad-go]");
    const totalMs = duration * 1000;
    const start = performance.now();
    let finished = false;

    const finish = () => {
      if (finished) return;
      finished = true;
      AK.clearModalTimers();
      AK.grantAdPass();
      AK.closeModal();
      AK.openPlayer(anime, playlist);
    };

    if (go) {
      go.addEventListener("click", () => {
        if (!go.disabled) finish();
      });
    }

    const tick = () => {
      const elapsed = Math.min(totalMs, performance.now() - start);
      const remain = Math.max(0, totalMs - elapsed);
      if (bar) bar.style.width = `${(elapsed / totalMs) * 100}%`;
      if (remain > 0) {
        if (timer) timer.textContent = `Ad ke baad player khulega · ${Math.ceil(remain / 1000)}s`;
        return;
      }
      if (timer) timer.textContent = "Ad poora hua — player khul raha hai…";
      if (go) {
        go.disabled = false;
        go.textContent = "Player khulega…";
      }
      AK.clearModalTimers();
      if (!finished) {
        AK.state.modalTimer = setTimeout(() => {
          AK.state.modalTimer = null;
          finish();
        }, 300);
      }
    };

    tick();
    if (!finished && !AK.state.modalTimer) {
      AK.state.adInterval = setInterval(tick, 100);
    }
  };

  AK.openPlayer = function (anime, playlist) {
    const listId = String(playlist.id || "");
    const embed = `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(listId)}&rel=0&modestbranding=1`;
    const ytUrl = `https://www.youtube.com/playlist?list=${encodeURIComponent(listId)}`;
    const channelUrl = AK.safeUrl(anime.channelUrl);
    const channelName = playlist.channel || anime.channel || "";
    const title = `${anime.title} — ${playlist.label || "Official Playlist"}`;

    AK.openModal(
      `<div class="player-head">` +
        `<div>` +
          `<span class="ad-label">Official YouTube player · ${esc(playlist.lang || "Official")}</span>` +
          `<h2>${esc(title)}</h2>` +
          `<p class="player-sub">${esc(channelName)}${playlist.note ? ` · ${esc(playlist.note)}` : ""}</p>` +
        `</div>` +
        `<button class="modal-x" type="button" data-close-modal aria-label="Player band karo" data-autofocus>✕</button>` +
      `</div>` +
      `<div class="player-frame">` +
        `<iframe src="${esc(embed)}" title="${esc(title)} (official YouTube playlist)" loading="lazy" ` +
        `allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" ` +
        `referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>` +
      `</div>` +
      `<div class="player-foot">` +
        `<p class="player-note">Embed official channel se hai — views aur ad revenue rights holders ko jaate hain. Agar player na chale ya playlist aapke region me available na ho, YouTube par kholein.</p>` +
        `<div class="player-links">` +
          (channelUrl ? `<a class="btn btn-ghost btn-sm" href="${esc(channelUrl)}" target="_blank" rel="noopener noreferrer">Channel ↗</a>` : "") +
          `<a class="btn btn-primary btn-sm" href="${ytUrl}" target="_blank" rel="noopener noreferrer">YouTube par kholo ↗</a>` +
        `</div>` +
      `</div>`,
      { className: "player-modal", label: `${anime.title} official player` }
    );
  };
})();
