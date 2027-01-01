/* =========================================================
   Watch Free All views: Schedule, My List, News, Article, Quiz
   ========================================================= */
(function () {
  "use strict";

  const AK = window.AK;
  const esc = AK.esc;
  const ui = AK.ui;

  const DAYS = ["Daily", "Mon-Fri", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const NEWS_KANJI = { Guide: "案", Explainer: "解", List: "番", About: "私", News: "報" };

  /* =======================================================
     SCHEDULE
     ======================================================= */

  AK.views.schedule = function (root) {
    const st = AK.state;
    AK.setTitle("Release schedule");
    const slots = ((st.schedule && st.schedule.slots) || []).slice();
    const extraDays = Array.from(new Set(slots.map((s) => s.day).filter((d) => !DAYS.includes(d))));
    const days = DAYS.concat(extraDays);
    const groups = days
      .map((day) => ({ day, items: slots.filter((slot) => slot.day === day) }))
      .filter((group) => group.items.length);

    const slotGroups = groups.map((group) =>
      `<div class="slot-group">` +
        `<h3 class="slot-group-title">${esc(group.day)} <span style="color:var(--dim)">· ${group.items.length} slot${group.items.length === 1 ? "" : "s"}</span></h3>` +
        `<div class="slot-list">${group.items.map((slot) => ui.slotHtml(slot)).join("")}</div>` +
      `</div>`
    ).join("");

    root.innerHTML =
      `<div class="view">` +
        `<div class="page-head">` +
          `<div class="eyebrow">Release radar</div>` +
          `<h1>Official upload schedule</h1>` +
          `<p>${esc((st.schedule && st.schedule.note) || "All times IST. Official channels ke exact upload times kabhi bhi badal sakte hain.")}</p>` +
        `</div>` +
        `<div class="free-banner" role="note" style="margin-bottom:24px"><span aria-hidden="true">🕘</span><div><strong>Aaj: ${esc(ui.istToday())} (IST).</strong> Ye slots indicative hain — exact upload time ke liye official YouTube channel check karein. “Aaj” wale slots green highlight me hain.</div></div>` +
        (slots.length
          ? `<div class="slot-groups">${slotGroups}</div>`
          : `<div class="empty-state"><div class="empty-icon">🗓️</div><h2>Schedule abhi khaali hai</h2><p>Admin panel → Schedule tab se official upload slots add karo.</p><a class="btn btn-primary" href="#/browse?free=1">Free anime browse karo →</a></div>`) +
        ui.adSlot("schedule-bottom") +
        `<section class="cta-banner" aria-labelledby="sched-cta">` +
          `<div><div class="eyebrow">Aaj kya dekhein?</div><h2 id="sched-cta">Jo show pasand aaye, turant official channel par dekho</h2><p>Watch Free All par har free title ka official YouTube playlist linked hai — zero piracy, zero login.</p></div>` +
          `<a class="btn btn-primary" href="#/browse?free=1">Free official anime →</a>` +
        `</section>` +
      `</div>`;

    ui.mountAds(root);
  };

  /* =======================================================
     MY LIST
     ======================================================= */

  AK.views.mylist = function (root) {
    const st = AK.state;
    AK.setTitle("My List");
    const ids = AK.getList();
    const items = ids.map((id) => AK.findAnime(id)).filter(Boolean);
    const freeCount = items.filter((item) => item.free && AK.playlistsCount(item) > 0).length;
    const recent = AK.getRecent().map((id) => AK.findAnime(id)).filter(Boolean).slice(0, 10);

    let body;
    if (!items.length) {
      body =
        `<div class="empty-state">` +
          `<div class="empty-icon">📌</div>` +
          `<h2>Abhi list khaali hai</h2>` +
          `<p>Kisi bhi anime card par <strong>＋</strong> dabao ya detail page se “＋ My List” — yahan save ho jayega. List sirf isi browser me rehti hai, koi login nahi chahiye.</p>` +
          `<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">` +
            `<a class="btn btn-primary" href="#/browse?free=1">Free official anime dekho →</a>` +
            `<a class="btn btn-ghost" href="#/browse">Sab browse karo</a>` +
          `</div>` +
        `</div>`;
    } else {
      body =
        `<div class="mylist-head" style="margin-bottom:16px">` +
          `<p class="browse-count" style="margin:0"><strong>${items.length}</strong> anime saved${freeCount ? ` · ${freeCount} free official` : ""}</p>` +
          `<button class="btn btn-ghost btn-sm" type="button" id="clear-list-btn">Clear list</button>` +
        `</div>` +
        `<div class="grid">${items.map((item) => ui.card(item)).join("")}</div>`;
    }

    root.innerHTML =
      `<div class="view">` +
        `<div class="page-head">` +
          `<div class="eyebrow">Your library</div>` +
          `<h1>My List</h1>` +
          `<p>Aapke saved anime — isi browser me safe (localStorage). Koi account ya login ki zaroorat nahi.</p>` +
        `</div>` +
        body +
        (recent.length
          ? ui.rowSection({ eyebrow: "Continue exploring", title: "Recently viewed", items: recent, link: "#/browse", linkText: "Browse all →" })
          : "") +
        ui.adSlot("mylist-bottom") +
      `</div>`;

    const clearBtn = AK.$("#clear-list-btn", root);
    if (clearBtn) {
      let revertTimer = null;
      AK.onCleanup(() => { if (revertTimer) clearTimeout(revertTimer); });
      clearBtn.addEventListener("click", () => {
        if (clearBtn.dataset.armed !== "1") {
          clearBtn.dataset.armed = "1";
          clearBtn.textContent = "Dubara dabao — pakka clear?";
          revertTimer = setTimeout(() => {
            if (clearBtn.isConnected) {
              clearBtn.dataset.armed = "0";
              clearBtn.textContent = "Clear list";
            }
          }, 4000);
          return;
        }
        if (revertTimer) clearTimeout(revertTimer);
        AK.clearList();
        AK.toast("My List clear ho gayi");
        AK.views.mylist(root);
      });
    }

    ui.wireRows(root);
    ui.mountAds(root);
  };

  /* =======================================================
     NEWS LIST
     ======================================================= */

  AK.views.news = function (root) {
    const st = AK.state;
    AK.setTitle("News & guides");
    const articles = st.news.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    root.innerHTML =
      `<div class="view">` +
        `<div class="page-head">` +
          `<div class="eyebrow">News &amp; guides</div>` +
          `<h1>Watch Free All Journal</h1>` +
          `<p>Official anime updates, legal streaming guides aur Hindi dub explainers — sab original Watch Free All content, simple Hinglish me.</p>` +
        `</div>` +
        (articles.length
          ? `<div class="news-grid">${articles.map((article) => ui.newsCard(article)).join("")}</div>`
          : `<div class="empty-state"><div class="empty-icon">📰</div><h2>Abhi koi article nahi</h2><p>Admin panel → News tab se pehla article publish karo.</p></div>`) +
        ui.adSlot("news-bottom") +
      `</div>`;
    ui.mountAds(root);
  };

  /* =======================================================
     NEWS ARTICLE
     ======================================================= */

  AK.views.article = function (root, ctx) {
    const st = AK.state;
    const article = st.news.find((entry) => entry.slug === ctx.param);
    if (!article) {
      AK.setTitle("Article not found");
      root.innerHTML =
        `<div class="view"><div class="empty-state" style="margin-top:34px">` +
        `<div class="empty-icon">📰</div><h2>Article nahi mila</h2>` +
        `<p>Shayad link badal gaya hai. Saare articles news page par dekho.</p>` +
        `<a class="btn btn-primary" href="#/news">News par jao →</a></div></div>`;
      return;
    }

    AK.setTitle(article.title);
    const theme = Array.isArray(article.theme) ? article.theme : [];
    const style = `--c1:${AK.toHex(theme[0], "#7c5cff")};--c2:${AK.toHex(theme[1], "#ff4d8d")};--c3:${AK.toHex(theme[2], "#120b2e")}`;
    const kanji = NEWS_KANJI[article.category] || "報";
    const sharePath = `#/news/${encodeURIComponent(article.slug)}`;
    const blocks = Array.isArray(article.body) ? article.body : [];

    const bodyHtml = blocks.map((block) => {
      if (!block || typeof block !== "object") return "";
      if (block.type === "h2") return `<h2>${esc(block.text || "")}</h2>`;
      if (block.type === "list") {
        const items = Array.isArray(block.items) ? block.items : [];
        return items.length ? `<ul>${items.map((entry) => `<li>${esc(entry)}</li>`).join("")}</ul>` : "";
      }
      return block.text ? `<p>${esc(block.text)}</p>` : "";
    }).join("") || `<p>${esc(article.excerpt || "")}</p>`;

    const related = st.news
      .filter((entry) => entry.slug !== article.slug)
      .sort((a, b) => (a.category === article.category ? -1 : 0) - (b.category === article.category ? -1 : 0) || String(b.date).localeCompare(String(a.date)))
      .slice(0, 2);

    root.innerHTML =
      `<div class="view">` +
        `<article class="article">` +
          `<div class="article-head">` +
            `<a class="back-link" href="#/news">← News &amp; guides</a>` +
            `<div style="margin-top:6px"><span class="tag accent">${esc(article.category || "News")}</span></div>` +
            `<h1>${esc(article.title)}</h1>` +
            `<div class="article-meta">` +
              `<span>${esc(AK.fmtDate(article.date))}</span><span>·</span>` +
              `<span>${esc(article.readTime || "4 min")} read</span><span>·</span>` +
              `<span>By Watch Free All Team</span>` +
              `<button class="btn btn-ghost btn-sm" type="button" style="margin-left:auto" data-share-title="${esc(article.title)}" data-share-path="${esc(sharePath)}">Share</button>` +
            `</div>` +
          `</div>` +
          `<div class="article-banner" style="${style}" aria-hidden="true"><span>${esc(kanji)}</span></div>` +
          `<div class="article-body">${bodyHtml}</div>` +
          `<div class="article-footer">` +
            `<div style="display:flex;gap:8px;flex-wrap:wrap">` +
              `<button class="btn btn-ghost btn-sm" type="button" data-share-title="${esc(article.title)}" data-share-path="${esc(sharePath)}">Share article</button>` +
              `<a class="btn btn-ghost btn-sm" href="#/news">← All news</a>` +
            `</div>` +
            `<a class="btn btn-primary btn-sm" href="#/browse?free=1">Free official anime dekho →</a>` +
          `</div>` +
        `</article>` +
        ui.adSlot("article-bottom") +
        (related.length
          ? `<section class="section">` +
              `<div class="section-head"><div><div class="eyebrow">Aur padho</div><h2 class="section-title">Related reads</h2></div><a class="section-link" href="#/news">Sab news →</a></div>` +
              `<div class="news-grid">${related.map((entry) => ui.newsCard(entry)).join("")}</div>` +
            `</section>`
          : "") +
      `</div>`;

    ui.mountAds(root);
  };

  /* =======================================================
     QUIZ
     ======================================================= */

  AK.views.quiz = function (root) {
    const st = AK.state;
    AK.setTitle("Anime quiz");
    const quiz = st.quiz || {};
    const questions = (Array.isArray(quiz.questions) ? quiz.questions : [])
      .filter((q) => q && q.q && Array.isArray(q.options) && q.options.length >= 2);
    const qstate = { stage: "intro", index: 0, tags: {} };

    root.innerHTML =
      `<div class="view">` +
        `<div class="quiz-shell" id="quiz-root"></div>` +
        ui.adSlot("quiz-bottom") +
      `</div>`;

    const quizRoot = AK.$("#quiz-root", root);

    function topTags() {
      return Object.entries(qstate.tags).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    }

    function pickAnime(tags) {
      const cat = st.catalog.slice();
      const scored = cat.map((item) => {
        let score = 0;
        tags.slice(0, 8).forEach(([tag, count]) => {
          if ((item.genres || []).includes(tag)) score += count;
        });
        if (score > 0) {
          score += (item.free ? 0.6 : 0) + (item.trending ? 0.2 : 0) + (Number(item.rating) || 0) / 20;
        }
        return { item, score };
      }).filter((entry) => entry.score > 0).sort((a, b) => b.score - a.score);

      const picks = scored.map((entry) => entry.item).slice(0, 6);
      if (picks.length < 3) {
        const extras = cat
          .filter((item) => !picks.includes(item))
          .sort((a, b) => (b.free ? 1 : 0) - (a.free ? 1 : 0) || (b.rating || 0) - (a.rating || 0));
        for (const item of extras) {
          if (picks.length >= 4) break;
          picks.push(item);
        }
      }
      return picks;
    }

    function introHtml() {
      return (
        `<div class="quiz-card quiz-intro">` +
          `<div class="eyebrow">Quiz · 30 seconds</div>` +
          `<h1>${esc(quiz.title || "Kaunsa anime aapke liye hai?")}</h1>` +
          `<p>${esc(quiz.subtitle || "5 sawaal, 30 second — apna next binge paao.")}</p>` +
          `<button class="btn btn-primary" type="button" data-quiz-start>Shuru karo →</button>` +
          `<p class="legal-note">Koi right ya wrong nahi — ye quiz aapke taste ke hisaab se official anime suggest karta hai.</p>` +
        `</div>`
      );
    }

    function questionHtml() {
      const q = questions[qstate.index];
      const progress = Math.round((qstate.index / questions.length) * 100);
      return (
        `<div class="quiz-card">` +
          `<div class="quiz-progress" aria-hidden="true"><span style="width:${progress}%"></span></div>` +
          `<div class="quiz-step">Sawaal ${qstate.index + 1} / ${questions.length}</div>` +
          `<h2 class="quiz-q">${esc(q.q)}</h2>` +
          `<div class="quiz-options" role="group" aria-label="Options">` +
            q.options.map((opt, i) =>
              `<button class="quiz-opt" type="button" data-quiz-opt="${i}">${esc(opt.text || "")}</button>`
            ).join("") +
          `</div>` +
        `</div>`
      );
    }

    function resultHtml() {
      const tags = topTags();
      const picks = pickAnime(tags);
      const vibe = tags.slice(0, 2).map(([tag]) => tag).join(" + ") || "True anime fan";
      return (
        `<div class="quiz-card">` +
          `<div class="eyebrow">Aapka result</div>` +
          `<h2 class="quiz-q">Aapka vibe: ${esc(vibe)}</h2>` +
          `<p class="panel-sub" style="margin-top:10px">Aapke answers ke hisaab se ye official anime aapko pasand aayenge. Jo “Free · Official” hain unhe yahin ad-gate ke saath dekh sakte ho.</p>` +
          `<div class="quiz-result-tags">${tags.slice(0, 5).map(([tag]) => `<span class="tag accent">${esc(tag)}</span>`).join("")}</div>` +
          `<div style="display:flex;gap:10px;flex-wrap:wrap">` +
            `<button class="btn btn-ghost btn-sm" type="button" data-quiz-restart>↻ Dobara khelo</button>` +
            `<a class="btn btn-primary btn-sm" href="#/browse">Sab anime browse karo →</a>` +
          `</div>` +
        `</div>` +
        (picks.length
          ? `<section class="section" aria-labelledby="picks-title">` +
              `<div class="section-head"><div><div class="eyebrow">Aapke liye picks</div><h2 class="section-title" id="picks-title">Ye try karo</h2></div><a class="section-link" href="#/browse">Sab dekho →</a></div>` +
              `<div class="grid">${picks.map((item) => ui.card(item)).join("")}</div>` +
            `</section>`
          : `<p class="panel-sub" style="margin-top:16px">Catalog khaali hai — admin panel se anime add karo.</p>`)
      );
    }

    function renderQuiz() {
      if (!questions.length) {
        quizRoot.innerHTML =
          `<div class="empty-state"><div class="empty-icon">🧩</div><h2>Quiz abhi taiyaar nahi</h2>` +
          `<p>Admin panel → Quiz tab se sawaal add karo, phir yahan quiz khelo.</p>` +
          `<a class="btn btn-primary" href="#/browse">Tab tak anime browse karo →</a></div>`;
        return;
      }
      if (qstate.stage === "question") quizRoot.innerHTML = questionHtml();
      else if (qstate.stage === "result") quizRoot.innerHTML = resultHtml();
      else quizRoot.innerHTML = introHtml();
    }

    quizRoot.addEventListener("click", (event) => {
      if (event.target.closest("[data-quiz-start]")) {
        qstate.stage = "question";
        qstate.index = 0;
        qstate.tags = {};
        renderQuiz();
        return;
      }
      const optBtn = event.target.closest("[data-quiz-opt]");
      if (optBtn && qstate.stage === "question") {
        const question = questions[qstate.index];
        const choice = question && question.options[Number(optBtn.dataset.quizOpt)];
        if (!choice) return;
        (choice.tags || []).forEach((tag) => {
          qstate.tags[tag] = (qstate.tags[tag] || 0) + 1;
        });
        if (qstate.index >= questions.length - 1) qstate.stage = "result";
        else qstate.index += 1;
        renderQuiz();
        return;
      }
      if (event.target.closest("[data-quiz-restart]")) {
        qstate.stage = "intro";
        qstate.index = 0;
        qstate.tags = {};
        renderQuiz();
      }
    });

    renderQuiz();
    ui.mountAds(root);
  };

  /* =======================================================
     NOT FOUND
     ======================================================= */

  AK.views.notFound = function (root) {
    AK.setTitle("Page not found");
    root.innerHTML =
      `<div class="view"><div class="empty-state" style="margin-top:40px">` +
        `<div class="empty-icon">🧭</div>` +
        `<h2>Ye page exist nahi karta</h2>` +
        `<p>Link galat ho sakta hai. Wapas home chalo ya anime browse karo.</p>` +
        `<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">` +
          `<a class="btn btn-primary" href="#/">Home →</a>` +
          `<a class="btn btn-ghost" href="#/browse">Browse anime</a>` +
        `</div>` +
      `</div></div>`;
  };
})();
