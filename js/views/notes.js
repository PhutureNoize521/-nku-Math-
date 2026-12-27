/* 拾级 · 数学复习台 — 笔记列表与阅读器（Markdown + KaTeX + 目录 + 跨文档链接） */
(function () {
  "use strict";
  var MD = window.MD;
  MD.views = MD.views || {};

  function kindLabel(kind) {
    return kind === "problem-doc" ? "专题题解" : "章节笔记";
  }

  function docMetaLine(n) {
    return (
      "约 " +
      MD.util.formatNumber(n.wordCount || 0) +
      " 字 · 约 " +
      (n.readingMinutes || 1) +
      " 分钟" +
      (n.updatedAt ? " · 更新于 " + MD.util.formatShortDate(n.updatedAt) : "")
    );
  }

  function noteCardHtml(n, bodyMatch, store) {
    var U = MD.util;
    var esc = U.escapeHtml;
    var read = store.isNoteRead(n.id);
    var summary = n.summary || MD.markdown.plainPreview(n.markdown || "", 110);
    return (
      '<a class="note-card' +
      (read ? " is-read" : "") +
      '" href="#/note/' +
      encodeURIComponent(n.id) +
      '">' +
      '<div class="note-card-top"><span class="note-order">' +
      (n.order < 10 ? "0" + n.order : n.order) +
      '</span><span class="note-kind">' +
      esc(kindLabel(n.kind)) +
      "</span>" +
      (read ? '<span class="note-read-chip">' + MD.icon("check", 12) + "已读</span>" : "") +
      (bodyMatch ? '<span class="chip chip-hit">正文含关键词</span>' : "") +
      "</div>" +
      '<h3 class="note-title">' +
      MD.markdown.renderTitle(n.title) +
      "</h3>" +
      '<p class="note-summary">' +
      esc(summary || "（暂无摘要）") +
      "</p>" +
      '<div class="note-foot"><span>' +
      esc(docMetaLine(n)) +
      '</span><span class="note-arrow">' +
      MD.icon("arrow-right", 15) +
      "</span></div>" +
      "</a>"
    );
  }

  // -------------------------------------------------------------------------
  // 笔记列表
  // -------------------------------------------------------------------------
  MD.views.notes = function (root, ctx) {
    var data = MD.data;
    var store = MD.store;
    var ui = MD.ui;
    var U = MD.util;
    var esc = U.escapeHtml;

    var rawCourse = ctx.params.get("course") || "";
    var course = data.validCourseIds.has(rawCourse) ? rawCourse : "";
    var q = (ctx.params.get("q") || "").trim();

    function currentHash() {
      var sp = new URLSearchParams();
      if (course) sp.set("course", course);
      if (q) sp.set("q", q);
      return U.buildHash("/notes", sp);
    }
    function syncUrl() {
      U.replaceHash(currentHash());
    }

    var readTotal = data.notes.filter(function (n) {
      return store.isNoteRead(n.id);
    }).length;

    var coursePills = [{ id: "", label: "全部", count: data.notes.length }].concat(
      data.courses.map(function (c) {
        return { id: c.id, label: c.shortTitle || c.title, count: data.notesForCourse(c.id).length, color: c.color };
      })
    );

    root.innerHTML =
      '<section class="page notes-page">' +
      ui.pageHead({
        eyebrow: "READING",
        title: "笔记与专题题解",
        sub: "按课程整理的章节笔记，以及合并展示的专题题解文档；支持公式渲染、目录跳转与全文检索。",
        actions:
          '<div class="head-stat">' +
          MD.icon("book-open", 16) +
          "<span>已读 <strong>" +
          readTotal +
          "</strong> / " +
          data.notes.length +
          " 篇</span></div>",
      }) +
      '<div class="toolbar card">' +
      '<div class="search-box">' +
      MD.icon("search", 17) +
      '<input id="notes-search" type="search" class="search-input" placeholder="搜索标题、摘要、小节或正文关键词…" autocomplete="off" spellcheck="false" value="' +
      esc(q) +
      '" aria-label="搜索笔记" />' +
      '<button type="button" class="search-clear" id="notes-clear" aria-label="清除搜索"' +
      (q ? "" : " hidden") +
      ">" +
      MD.icon("x", 15) +
      "</button>" +
      "</div>" +
      '<div class="pill-row" id="notes-pills" role="tablist" aria-label="按课程筛选">' +
      coursePills
        .map(function (p) {
          return (
            '<button type="button" class="pill' +
            (course === p.id ? " is-active" : "") +
            '" data-course="' +
            esc(p.id) +
            '" role="tab" aria-selected="' +
            (course === p.id ? "true" : "false") +
            '">' +
            (p.color ? '<span class="dot" style="--c:' + esc(p.color) + '"></span>' : "") +
            esc(p.label) +
            '<span class="pill-count">' +
            p.count +
            "</span></button>"
          );
        })
        .join("") +
      "</div>" +
      "</div>" +
      '<div id="notes-list" class="notes-list"></div>' +
      "</section>";

    var listEl = root.querySelector("#notes-list");
    var searchEl = root.querySelector("#notes-search");
    var clearEl = root.querySelector("#notes-clear");
    var pillsEl = root.querySelector("#notes-pills");

    function renderList() {
      if (!data.notes.length) {
        listEl.innerHTML = ui.emptyState({
          icon: "notes",
          title: "还没有笔记",
          text:
            "没有扫描到 Markdown 笔记。确认 <code>courses.json</code> 的 <code>notesDir</code> 指向含 <code>*.md</code> 的目录，然后重新运行 <code>node scripts/build.mjs</code>。",
          actions: '<a class="btn btn-sm" href="#/home">返回首页</a><a class="btn btn-sm btn-ghost" href="#/settings">查看构建信息</a>',
        });
        return;
      }
      var hits = data.filterNotes({ course: course, q: q });
      if (!hits.length) {
        listEl.innerHTML = ui.emptyState({
          icon: "search",
          title: "没有找到匹配的笔记",
          text: q
            ? "没有笔记包含“" + esc(q) + "”。可以换一个关键词，或清除课程筛选。"
            : "这门课还没有笔记内容。",
          actions: '<button type="button" class="btn btn-sm" data-action="reset-notes-filter">清除搜索与筛选</button>',
        });
        return;
      }

      var hitMap = new Map();
      hits.forEach(function (h) {
        hitMap.set(h.note.id, h.bodyMatch);
      });

      var html = "";
      data.courses.forEach(function (c) {
        var courseHits = hits.filter(function (h) {
          return h.note.course === c.id;
        });
        if (!courseHits.length) return;
        var all = data.notesForCourse(c.id);
        var readCount = all.filter(function (n) {
          return store.isNoteRead(n.id);
        }).length;
        html +=
          '<section class="notes-group" style="--c:' +
          esc(c.color || "#2563eb") +
          '">' +
          '<div class="group-head"><div class="group-title"><span class="dot"></span><h2>' +
          esc(c.title) +
          '</h2><span class="group-count">' +
          courseHits.length +
          (q ? " 篇命中" : " 篇") +
          '</span></div><div class="group-progress"><span>已读 ' +
          readCount +
          " / " +
          all.length +
          '</span><span class="group-bar"><span style="width:' +
          U.percent(readCount, all.length) +
          '%"></span></span></div></div>';
        ["note", "problem-doc"].forEach(function (kind) {
          var group = courseHits.filter(function (h) {
            return h.note.kind === kind;
          });
          if (!group.length) return;
          html +=
            '<div class="note-subgroup">' +
            '<h3 class="subgroup-title">' +
            (kind === "note" ? MD.icon("notes", 16) + "章节笔记" : MD.icon("sparkles", 16) + "专题题解") +
            '<span class="subgroup-count">' +
            group.length +
            "</span></h3>" +
            '<div class="note-grid">' +
            group
              .map(function (h) {
                return noteCardHtml(h.note, h.bodyMatch, store);
              })
              .join("") +
            "</div></div>";
        });
        html += "</section>";
      });
      if (q) {
        html =
          '<div class="result-line">' + MD.icon("search", 14) + " 搜索“<strong>" + esc(q) + "</strong>” · 命中 " + hits.length + ' 篇 <button type="button" class="text-btn" data-action="reset-notes-filter">清除</button></div>' +
          html;
      }
      listEl.innerHTML = html;
    }

    function setCourse(next) {
      if (course === next) return;
      course = next;
      Array.prototype.forEach.call(pillsEl.querySelectorAll(".pill"), function (btn) {
        var active = btn.getAttribute("data-course") === course;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", active ? "true" : "false");
      });
      syncUrl();
      renderList();
    }

    function applyQuery(next) {
      q = next;
      clearEl.hidden = !q;
      syncUrl();
      renderList();
    }

    var debouncedSearch = U.debounce(function () {
      applyQuery(searchEl.value.trim());
    }, 160);

    searchEl.addEventListener("input", debouncedSearch);
    searchEl.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        ev.preventDefault();
        searchEl.value = "";
        applyQuery("");
      }
    });
    clearEl.addEventListener("click", function () {
      searchEl.value = "";
      applyQuery("");
      searchEl.focus();
    });
    pillsEl.addEventListener("click", function (ev) {
      var btn = ev.target.closest ? ev.target.closest("[data-course]") : null;
      if (btn) setCourse(btn.getAttribute("data-course") || "");
    });
    listEl.addEventListener("click", function (ev) {
      var reset = ev.target.closest ? ev.target.closest('[data-action="reset-notes-filter"]') : null;
      if (reset) {
        searchEl.value = "";
        q = "";
        clearEl.hidden = true;
        course = "";
        Array.prototype.forEach.call(pillsEl.querySelectorAll(".pill"), function (btn) {
          var active = btn.getAttribute("data-course") === "";
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-selected", active ? "true" : "false");
        });
        syncUrl();
        renderList();
      }
    });

    renderList();
    return null;
  };

  // -------------------------------------------------------------------------
  // 笔记阅读器
  // -------------------------------------------------------------------------
  MD.views.note = function (root, ctx) {
    var data = MD.data;
    var store = MD.store;
    var ui = MD.ui;
    var U = MD.util;
    var esc = U.escapeHtml;
    var id = ctx.parts[1] || "";
    var doc = data.noteById.get(id);
    var ret = ui.returnLink("#/notes", "笔记列表");

    if (!doc) {
      root.innerHTML =
        '<section class="page">' +
        '<div class="reader-topbar"><a class="back-link" href="' +
        esc(ret.href) +
        '">' +
        MD.icon("arrow-left", 16) +
        "返回" +
        esc(ret.label) +
        "</a></div>" +
        ui.emptyState({
          icon: "alert",
          title: "找不到这篇笔记",
          text: "它可能已被重命名或删除。重新构建后，请从笔记列表进入。",
          actions: '<a class="btn btn-primary btn-sm" href="#/notes">去笔记列表</a>',
        }) +
        "</section>";
      return null;
    }

    // 打开即记为已读（并更新最近阅读时间）
    store.openNote(doc.id);

    var docList = data.notesForCourse(doc.course);
    var idx = docList.findIndex(function (n) {
      return n.id === doc.id;
    });
    var prevDoc = idx > 0 ? docList[idx - 1] : null;
    var nextDoc = idx >= 0 && idx < docList.length - 1 ? docList[idx + 1] : null;

    var res = MD.markdown.render(doc.markdown || "");
    var tocHtml = "";
    var tocMobile = "";
    if (res.toc && res.toc.length) {
      var links = res.toc
        .map(function (entry) {
          return (
            '<button type="button" class="toc-link toc-l' +
            entry.level +
            '" data-toc-target="' +
            entry.id +
            '">' +
            entry.html +
            "</button>"
          );
        })
        .join("");
      tocHtml =
        '<nav class="toc" aria-label="本页目录"><p class="toc-title">' +
        MD.icon("list", 14) +
        "本页目录</p><div class=\"toc-links\">" +
        links +
        "</div></nav>";
      tocMobile =
        '<details class="toc-mobile"><summary>' +
        MD.icon("list", 15) +
        "目录 · " +
        res.toc.length +
        ' 节</summary><div class="toc-links">' +
        links +
        "</div></details>";
    }

    function readChipHtml() {
      var read = store.isNoteRead(doc.id);
      return read
        ? '<span class="chip chip-known" data-role="read-state">' + MD.icon("check", 12) + "已读</span>"
        : '<span class="chip chip-unread" data-role="read-state">未读</span>';
    }
    function readBtnHtml() {
      var read = store.isNoteRead(doc.id);
      return (
        MD.icon(read ? "eye-off" : "check", 15) +
        '<span class="btn-label">' +
        (read ? "标记为未读" : "标记为已读") +
        "</span>"
      );
    }
    function pagerCard(n, dir) {
      if (!n) return '<span class="pager-empty"></span>';
      return (
        '<a class="pager-card pager-' +
        dir +
        '" href="#/note/' +
        encodeURIComponent(n.id) +
        '">' +
        '<span class="pager-dir">' +
        (dir === "prev" ? MD.icon("arrow-left", 14) + "上一篇" : "下一篇" + MD.icon("arrow-right", 14)) +
        '</span><span class="pager-title">' +
        MD.markdown.renderTitle(n.title) +
        '</span><span class="pager-kind">' +
        esc(kindLabel(n.kind)) +
        "</span></a>"
      );
    }

    var tocSidebar = tocHtml ? '<aside class="reader-aside">' + tocHtml + "</aside>" : "";

    root.innerHTML =
      '<section class="page reader-page">' +
      '<div class="reader-topbar">' +
      '<a class="back-link" href="' +
      esc(ret.href) +
      '">' +
      MD.icon("arrow-left", 16) +
      "返回" +
      esc(ret.label) +
      "</a>" +
      '<div class="reader-actions">' +
      '<button type="button" class="btn btn-sm btn-soft" data-action="toggle-read" aria-pressed="' +
      (store.isNoteRead(doc.id) ? "true" : "false") +
      '">' +
      readBtnHtml() +
      "</button>" +
      "</div>" +
      "</div>" +
      '<div class="reader-layout' +
      (tocHtml ? " has-toc" : "") +
      '">' +
      tocSidebar +
      '<article class="reader-article">' +
      '<header class="reader-head">' +
      '<div class="reader-meta">' +
      ui.courseChip(doc.course) +
      '<span class="chip chip-kind">' +
      (doc.kind === "problem-doc" ? MD.icon("sparkles", 12) + "专题题解" : MD.icon("notes", 12) + "章节笔记") +
      "</span>" +
      '<span class="reader-meta-text">' +
      esc(docMetaLine(doc)) +
      "</span>" +
      readChipHtml() +
      "</div>" +
      '<h1 class="reader-title">' +
      MD.markdown.renderTitle(doc.title) +
      "</h1>" +
      (doc.summary ? '<p class="reader-summary">' + esc(doc.summary) + "</p>" : "") +
      '<p class="reader-source" title="源 Markdown 路径（平台只读引用，不修改源文件）">' +
      MD.icon("link", 13) +
      "源文件：" +
      esc(doc.sourcePath) +
      "</p>" +
      "</header>" +
      tocMobile +
      '<div class="md-body reader-body" data-role="article">' +
      (res.fallback
        ? '<div class="notice notice-warn">' + MD.icon("alert", 15) + "Markdown 渲染库未加载，以下为纯文本内容。请确认 site/vendor/marked/ 存在后重新运行构建。</div>"
        : "") +
      res.html +
      "</div>" +
      (res.errors
        ? '<div class="notice notice-warn">' + MD.icon("alert", 15) + " 本文有 " + res.errors + " 处公式未能解析，已按错误样式或 TeX 源码显示；不影响其余内容。</div>"
        : "") +
      '<footer class="reader-foot">' +
      '<div class="reader-end">' +
      MD.icon("sparkles", 15) +
      " 已读完这一篇 · 共 " +
      U.formatNumber(doc.wordCount || 0) +
      " 字</div>" +
      '<nav class="reader-pager" aria-label="上一篇 / 下一篇">' +
      pagerCard(prevDoc, "prev") +
      pagerCard(nextDoc, "next") +
      "</nav>" +
      '<div class="reader-foot-actions"><a class="back-link" href="' +
      esc(ret.href) +
      '">' +
      MD.icon("arrow-left", 15) +
      "返回" +
      esc(ret.label) +
      '</a><a class="btn btn-sm btn-soft" href="#/notes">全部笔记</a></div>' +
      "</footer>" +
      "</article>" +
      "</div>" +
      "</section>";

    var articleBody = root.querySelector('[data-role="article"]');
    MD.markdown.enhance(articleBody, { basePath: doc.sourcePath });

    // 目录点击与阅读进度（scroll spy）
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function tocButtons() {
      return root.querySelectorAll("[data-toc-target]");
    }
    function setActiveToc(id) {
      Array.prototype.forEach.call(tocButtons(), function (btn) {
        btn.classList.toggle("is-active", btn.getAttribute("data-toc-target") === id);
      });
    }
    function headingTargets() {
      return Array.prototype.map.call(articleBody.querySelectorAll("h2[id], h3[id]"), function (h) {
        return h;
      });
    }
    var scrollTicking = false;
    function updateSpy() {
      scrollTicking = false;
      var heads = headingTargets();
      if (!heads.length) return;
      var active = heads[0].id;
      for (var i = 0; i < heads.length; i++) {
        if (heads[i].getBoundingClientRect().top <= 130) active = heads[i].id;
        else break;
      }
      setActiveToc(active);
    }
    function onScroll() {
      if (scrollTicking) return;
      scrollTicking = true;
      window.requestAnimationFrame(updateSpy);
    }

    function onClick(ev) {
      var tocBtn = ev.target.closest ? ev.target.closest("[data-toc-target]") : null;
      if (tocBtn) {
        ev.preventDefault();
        var targetId = tocBtn.getAttribute("data-toc-target");
        var target = document.getElementById(targetId);
        if (target) {
          var details = tocBtn.closest("details");
          if (details) details.open = false;
          target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
          setActiveToc(targetId);
        }
        return;
      }
      var readBtn = ev.target.closest ? ev.target.closest('[data-action="toggle-read"]') : null;
      if (readBtn) {
        var wasRead = store.isNoteRead(doc.id);
        if (wasRead) {
          store.markNoteRead(doc.id, false);
          ui.toast("已标记为未读", "info");
        } else {
          store.markNoteRead(doc.id, true);
          ui.toast("已标记为已读", "success");
        }
        readBtn.innerHTML = readBtnHtml();
        readBtn.setAttribute("aria-pressed", store.isNoteRead(doc.id) ? "true" : "false");
        var chipSlot = root.querySelector('[data-role="read-state"]');
        if (chipSlot) chipSlot.outerHTML = readChipHtml();
      }
    }
    root.addEventListener("click", onClick);
    window.addEventListener("scroll", onScroll, { passive: true });
    updateSpy();

    return function cleanup() {
      window.removeEventListener("scroll", onScroll);
    };
  };
})();
