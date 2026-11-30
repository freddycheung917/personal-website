/* ==========================================================================
   Personal Hub — Shared Script (Theme Toggle, Scroll Reveal, Dynamic Content)
   ========================================================================== */
(function () {
  "use strict";

  function escapeHTML(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function loadJSON(path) {
    return fetch(path).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    });
  }

  /* ---------------- Theme Toggle (Light / Dark) ---------------- */
  var THEME_KEY = "personal-hub-theme";
  var root = document.documentElement;
  var themeBtn = document.getElementById("themeToggle");

  function applyTheme(theme) {
    if (theme === "dark") {
      root.setAttribute("data-theme", "dark");
    } else {
      root.removeAttribute("data-theme");
    }
    if (themeBtn) {
      var isDark = theme === "dark";
      themeBtn.setAttribute("aria-label", isDark ? "切換淺色模式" : "切換深色模式");
      themeBtn.setAttribute("title", isDark ? "切換淺色模式" : "切換深色模式");
      themeBtn.innerHTML = isDark
        ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>'
        : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    }
  }

  var savedTheme = null;
  try { savedTheme = localStorage.getItem(THEME_KEY); } catch (e) {}
  var initialTheme = savedTheme || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  applyTheme(initialTheme);

  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    });
  }

  /* ---------------- Homepage (/) Logic ---------------- */
  var pageType = document.body.getAttribute("data-page");

  if (pageType === "home") {
    /* Scroll reveal：卡片捲入畫面時淡入上升（減少動態效果時唔做） */
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var revealIO = null;
    if (!reduceMotion && "IntersectionObserver" in window) {
      root.classList.add("js-reveal");
      revealIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          revealIO.unobserve(entry.target);
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    }
    function observeReveal(scope) {
      (scope || document).querySelectorAll(".h-reveal:not(.is-in)").forEach(function (el) {
        if (revealIO) revealIO.observe(el); else el.classList.add("is-in");
      });
    }
    observeReveal();

    var playIcon = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';

    /* Render Bible Study Latest Preview */
    loadJSON("data/biblestudy.json").then(function (data) {
      var studies = data.studies || [];
      var box = document.getElementById("homeBibleStudy");
      var numEl = document.getElementById("homeStudyNum");
      var countEl = document.getElementById("bibleStudyCount");
      if (countEl) countEl.textContent = studies.length + " 篇已上架";
      if (!box || !studies.length) return;

      var latest = studies[0];
      if (numEl) numEl.textContent = latest.chapter;
      var tags = (latest.tags || []).map(function (t) {
        return '<span>' + escapeHTML(t) + '</span>';
      }).join("");
      box.innerHTML =
        '<p class="h-kicker">查經 · ' + escapeHTML(latest.book) + ' 第 ' + escapeHTML(latest.chapter) + ' 章</p>' +
        '<h2 class="h-tile-title h-study-title">' + escapeHTML(latest.title) + '</h2>' +
        (latest.subtitle ? '<p class="h-desc">' + escapeHTML(latest.subtitle) + '</p>' : '') +
        (tags ? '<div class="h-tags">' + tags + '</div>' : '') +
        '<a class="h-link" href="biblestudy/' + encodeURIComponent(latest.file) + '">開始閱讀 ›</a>';
    }).catch(function () {});

    /* Click-to-play：撳縮圖就喺原位播放 */
    var sermonGrid = document.getElementById("homeSermonGrid");
    if (sermonGrid) {
      sermonGrid.addEventListener("click", function (e) {
        var playBtn = e.target.closest("[data-play-video]");
        if (!playBtn) return;
        var vid = playBtn.getAttribute("data-play-video");
        var title = playBtn.getAttribute("data-video-title") || "講道影片";
        if (!vid) return;
        var embedWrap = document.createElement("div");
        embedWrap.className = "h-embed";
        embedWrap.innerHTML =
          '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(vid) + '?autoplay=1&rel=0" ' +
          'title="' + escapeHTML(title) + '" ' +
          'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" ' +
          'referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>';
        playBtn.replaceWith(embedWrap);
      });
    }

    function renderSermonVideos(data) {
      var videos = (data && data.videos) ? data.videos.slice(0, 3) : [];
      if (!sermonGrid || !videos.length) return;
      sermonGrid.innerHTML = videos.map(function (v, i) {
        var thumb = v.thumbnail || ("https://i.ytimg.com/vi/" + encodeURIComponent(v.videoId) + "/hqdefault.jpg");
        var btn =
          '<button type="button" class="h-thumb" data-play-video="' + escapeHTML(v.videoId) + '" data-video-title="' + escapeHTML(v.title) + '" aria-label="播放：' + escapeHTML(v.title) + '">' +
            '<img src="' + escapeHTML(thumb) + '" alt="" loading="lazy" />' +
            '<span class="h-play" aria-hidden="true">' + playIcon + '</span>' +
          '</button>';
        if (i === 0) {
          return '<div class="h-video h-video-main">' + btn +
            '<h2 class="h-tile-title">' + escapeHTML(v.title) + '</h2>' +
            '<p class="h-desc">' + escapeHTML(v.date || "") + '</p>' +
          '</div>';
        }
        return '<div class="h-video h-video-small">' + btn +
          '<p class="h-video-cap">' + escapeHTML(v.title) + '</p>' +
        '</div>';
      }).join("");
    }

    /* Try live Cloudflare Pages Function first, fallback to static JSON */
    loadJSON("/api/sermons").then(function (data) {
      if (data && data.videos && data.videos.length) {
        renderSermonVideos(data);
      } else {
        throw new Error("Empty feed");
      }
    }).catch(function () {
      loadJSON("data/sermons.json").then(renderSermonVideos).catch(function () {});
    });

    /* Render AI Resources */
    loadJSON("data/ai.json").then(function (data) {
      /* "enabled": true 先顯示 AI 資訊（section 同導覽） */
      if (!data || data.enabled !== true) return;
      document.querySelectorAll("[data-ai-toggle]").forEach(function (el) {
        el.hidden = false;
      });
      var items = data.items || [];
      var grid = document.getElementById("homeAiGrid");
      if (!grid || !items.length) return;
      grid.innerHTML = items.map(function (item) {
        var open = item.url
          ? '<a class="h-ai-item" href="' + escapeHTML(item.url) + '" target="_blank" rel="noopener noreferrer">'
          : '<div class="h-ai-item">';
        var close = item.url ? '</a>' : '</div>';
        return open +
          '<p class="h-kicker">' + escapeHTML(item.category || "AI") + (item.status ? ' · ' + escapeHTML(item.status) : '') + '</p>' +
          '<h3 class="h-tile-title">' + escapeHTML(item.title) + '</h3>' +
          '<p class="h-desc">' + escapeHTML(item.summary || "") + '</p>' +
          (item.url ? '<span class="h-link">開啟 ↗</span>' : '') +
        close;
      }).join("");
    }).catch(function () {});

    /* Render Tools */
    loadJSON("data/tools.json").then(function (data) {
      var tools = data.tools || [];
      var grid = document.getElementById("homeToolsGrid");
      if (!grid || !tools.length) return;
      grid.innerHTML = tools.map(function (t) {
        var photo = t.image
          ? '<span class="h-photo"><img src="' + escapeHTML(t.image) + '" alt="" loading="lazy" /></span>'
          : '';
        return '<a class="h-tile h-tile-tool' + (t.image ? ' h-tile-photo' : '') + ' h-reveal" href="' + escapeHTML(t.path) + '">' +
          '<p class="h-kicker">' + escapeHTML(t.kicker || "小工具") + '</p>' +
          '<h2 class="h-tile-title">' + escapeHTML(t.name) + '</h2>' +
          '<p class="h-desc">' + escapeHTML(t.description || "") + '</p>' +
          '<span class="h-link">開啟 ›</span>' +
          photo +
        '</a>';
      }).join("");
      observeReveal(grid);
    }).catch(function () {});
  }

  /* ---------------- Bible Study Index (/biblestudy/) Logic ---------------- */
  if (pageType === "biblestudy") {
    var allStudies = [];
    var currentTestament = "all";
    var currentQuery = "";
    var container = document.getElementById("studyGroups");
    var totalEl = document.getElementById("studyTotal");
    var testamentWrap = document.getElementById("testamentFilters");
    var searchInput = document.getElementById("studySearch");

    function renderDirectory() {
      if (!container) return;
      var q = currentQuery.trim().toLowerCase();
      var filtered = allStudies.filter(function (s) {
        if (currentTestament !== "all" && s.testament !== currentTestament) return false;
        if (!q) return true;
        var hay = [s.book, s.bookEn, String(s.chapter), s.title, s.subtitle, (s.tags || []).join(" ")].join(" ").toLowerCase();
        return hay.indexOf(q) !== -1;
      });

      if (totalEl) totalEl.textContent = filtered.length + " 篇查經資料";

      if (!filtered.length) {
        container.innerHTML = '<div class="card empty-state">暫時搵唔到符合條件嘅查經資料。</div>';
        return;
      }

      /* Group by Book */
      var groups = [];
      var groupMap = {};
      filtered.forEach(function (s) {
        var key = s.book + "|" + (s.bookEn || "");
        if (!groupMap[key]) {
          groupMap[key] = { book: s.book, bookEn: s.bookEn || "", testament: s.testament, items: [] };
          groups.push(groupMap[key]);
        }
        groupMap[key].items.push(s);
      });

      container.innerHTML = groups.map(function (g) {
        var testamentLabel = g.testament === "new" ? "新約" : "舊約";
        var rows = g.items.map(function (s) {
          var tags = (s.tags || []).map(function (t) {
            return '<span class="badge">' + escapeHTML(t) + '</span>';
          }).join("");
          return '<a class="study-row" href="' + encodeURIComponent(s.file) + '">' +
            '<div>' +
              '<div class="study-meta">' +
                '<span class="badge badge-accent">第 ' + escapeHTML(s.chapter) + ' 章</span>' +
                (s.version ? '<span class="badge">' + escapeHTML(s.version) + '</span>' : '') +
              '</div>' +
              '<h3 class="item-title">' + escapeHTML(s.title) + '</h3>' +
              (s.subtitle ? '<p class="item-desc">' + escapeHTML(s.subtitle) + '</p>' : '') +
              (tags ? '<div class="tag-list">' + tags + '</div>' : '') +
            '</div>' +
            '<span class="study-row-link">打開閱讀 →</span>' +
          '</a>';
        }).join("");

        return '<section class="book-group">' +
          '<div class="book-head">' +
            '<div class="book-head-left">' +
              '<h2 class="book-name">' + escapeHTML(g.book) + '</h2>' +
              '<span class="book-en">' + escapeHTML(g.bookEn) + ' · ' + testamentLabel + '</span>' +
            '</div>' +
            '<span class="book-en">' + g.items.length + ' 篇</span>' +
          '</div>' +
          '<div class="card study-list">' + rows + '</div>' +
        '</section>';
      }).join("");
    }

    if (testamentWrap) {
      testamentWrap.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-testament]");
        if (!btn) return;
        currentTestament = btn.getAttribute("data-testament");
        testamentWrap.querySelectorAll("[data-testament]").forEach(function (b) {
          b.classList.toggle("active", b === btn);
        });
        renderDirectory();
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        currentQuery = searchInput.value;
        renderDirectory();
      });
    }

    loadJSON("../data/biblestudy.json").then(function (data) {
      allStudies = data.studies || [];
      renderDirectory();
    }).catch(function () {
      /* Static HTML fallback remains visible when opened directly via file:// */
    });
  }
})();
