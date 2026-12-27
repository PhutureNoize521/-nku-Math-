/* 拾级 · 数学复习台 — 题库（筛选 / 搜索 / 卡片展开 / 独立题目页） */
(function () {
  "use strict";
  var MD = window.MD;
  MD.views = MD.views || {};

  function diffLabel(d) {
    var meta = MD.data.DIFFICULTY_META[d];
    return meta ? meta.label : d;
  }

  function filterSummary(filters) {
    var data = MD.data;
    var bits = [];
    if (filters.course) bits.push(data.courseShort(filters.course));
    if (filters.chapter) bits.push(filters.chapter === data.NONE_CHAPTER ? data.NONE_CHAPTER_LABEL : filters.chapter);
    if (filters.difficulty) bits.push(diffLabel(filters.difficulty));
    if (filters.type) bits.push(filters.type);
    if (filters.tag) bits.push("#" + filters.tag);
    if (filters.q) bits.push("“" + filters.q + "”");
    return bits;
  }

  // -------------------------------------------------------------------------
  // 题库列表
  // -------------------------------------------------------------------------
  MD.views.problems = function (root, ctx) {
    var data = MD.data;
    var store = MD.store;
    var ui = MD.ui;
    var U = MD.util;
    var esc = U.escapeHtml;
    var filters = data.filtersFromParams(ctx.params, false);
    var tagExpanded = false;
    var PAGE_SIZE = 50;
    var page = 1;

    function syncUrl() {
      U.replaceHash(U.buildHash("/problems", data.problemParams(filters)));
    }

    function practiceHash() {
      return U.buildHash("/practice", data.problemParams(filters));
    }

    var coursePills = [{ id: "", label: "全部", count: data.problems.length }].concat(
      data.courses.map(function (c) {
        return { id: c.id, label: c.shortTitle || c.title, count: c.problemCount != null ? c.problemCount : data.problems.filter(function (p) { return p.course === c.id; }).length, color: c.color };
      })
    );

    root.innerHTML =
      '<section class="page problems-page">' +
      ui.pageHead({
        eyebrow: "PROBLEM BANK",
        title: "题库",
        sub: "按课程、章节、难度、题型、标签筛选，支持全文检索；点击题目展开题面、答案与解析。",
        actions:
          '<a class="btn btn-primary" id="practice-filtered" href="' +
          esc(practiceHash()) +
          '">' +
          MD.icon("practice", 16) +
          '<span id="practice-filtered-label">随机刷这些题</span></a>' +
          '<a class="btn btn-soft" href="#/mistakes">' +
          MD.icon("mistakes", 16) +
          "错题本" +
          (store.stats().unknown ? '<span class="btn-count">' + store.stats().unknown + "</span>" : "") +
          "</a>",
      }) +
      '<div class="toolbar card filter-card">' +
      '<div class="filter-top">' +
      '<div class="search-box">' +
      MD.icon("search", 17) +
      '<input id="problems-search" type="search" class="search-input" placeholder="搜索标题、题面、解析、标签或来源…" autocomplete="off" spellcheck="false" value="' +
      esc(filters.q) +
      '" aria-label="搜索题目" />' +
      '<button type="button" class="search-clear" id="problems-clear" aria-label="清除搜索"' +
      (filters.q ? "" : " hidden") +
      ">" +
      MD.icon("x", 15) +
      "</button>" +
      "</div>" +
      '<div class="pill-row" id="problem-course-pills" role="tablist" aria-label="按课程筛选">' +
      coursePills
        .map(function (p) {
          return (
            '<button type="button" class="pill' +
            (filters.course === p.id ? " is-active" : "") +
            '" data-course="' +
            esc(p.id) +
            '" role="tab" aria-selected="' +
            (filters.course === p.id ? "true" : "false") +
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
      '<div id="problem-facets"></div>' +
      "</div>" +
      '<div class="list-head" id="problem-list-head"></div>' +
      '<div id="problem-list" class="problem-list"></div>' +
      '<nav class="pager" id="problem-pager" aria-label="题目分页" hidden></nav>' +
      "</section>";

    var listEl = root.querySelector("#problem-list");
    var headEl = root.querySelector("#problem-list-head");
    var pagerEl = root.querySelector("#problem-pager");
    var facetsEl = root.querySelector("#problem-facets");
    var searchEl = root.querySelector("#problems-search");
    var clearEl = root.querySelector("#problems-clear");
    var pillsEl = root.querySelector("#problem-course-pills");
    var practiceLink = root.querySelector("#practice-filtered");
    var practiceLabel = root.querySelector("#practice-filtered-label");

    function renderFacets() {
      var f = data.facets(filters.course);
      var html = '<div class="filter-row">';
      html += '<label class="field"><span class="field-label">章节</span><select id="f-chapter" class="select" aria-label="按章节筛选">';
      html += '<option value="">全部章节</option>';
      f.chapters.forEach(function (c) {
        html += '<option value="' + esc(c.value) + '"' + (filters.chapter === c.value ? " selected" : "") + ">" + esc(c.label) + "（" + c.count + "）</option>";
      });
      html += "</select></label>";
      html += '<label class="field"><span class="field-label">难度</span><select id="f-difficulty" class="select" aria-label="按难度筛选">';
      html += '<option value="">全部难度</option>';
      f.difficulties.forEach(function (d) {
        html += '<option value="' + esc(d.value) + '"' + (filters.difficulty === d.value ? " selected" : "") + ">" + esc(d.label) + "（" + d.count + "）</option>";
      });
      html += "</select></label>";
      html += '<label class="field"><span class="field-label">题型</span><select id="f-type" class="select" aria-label="按题型筛选">';
      html += '<option value="">全部题型</option>';
      f.types.forEach(function (t) {
        html += '<option value="' + esc(t.value) + '"' + (filters.type === t.value ? " selected" : "") + ">" + esc(t.label) + "（" + t.count + "）</option>";
      });
      html += "</select></label>";
      html += "</div>";

      if (f.tags.length) {
        var limit = 14;
        var shown = f.tags;
        var hiddenCount = 0;
        var activeOutside = filters.tag && !f.tags.slice(0, limit).some(function (t) { return t.value === filters.tag; });
        if (!tagExpanded && f.tags.length > limit) {
          shown = f.tags.slice(0, limit);
          if (activeOutside) shown = shown.concat(f.tags.filter(function (t) { return t.value === filters.tag; }));
          hiddenCount = f.tags.length - shown.length;
        }
        html +=
          '<div class="tag-row"><span class="field-label">' +
          MD.icon("tag", 13) +
          ' 标签</span><div class="tag-cloud">' +
          shown
            .map(function (t) {
              return (
                '<button type="button" class="tag-pill' +
                (filters.tag === t.value ? " is-active" : "") +
                '" data-tag="' +
                esc(t.value) +
                '" aria-pressed="' +
                (filters.tag === t.value ? "true" : "false") +
                '">#' +
                esc(t.label) +
                '<span class="tag-count">' +
                t.count +
                "</span></button>"
              );
            })
            .join("") +
          (hiddenCount > 0
            ? '<button type="button" class="tag-pill tag-more" data-action="toggle-tags">展开全部（+' + hiddenCount + "）</button>"
            : f.tags.length > limit
            ? '<button type="button" class="tag-pill tag-more" data-action="toggle-tags">收起标签</button>'
            : "") +
          "</div></div>";
      }
      facetsEl.innerHTML = html;
    }

    function pageItems(cur, pages) {
      var nums = [];
      for (var i = 1; i <= pages; i++) {
        if (i === 1 || i === pages || Math.abs(i - cur) <= 2) nums.push(i);
      }
      var out = [];
      nums.forEach(function (n, idx) {
        if (idx > 0 && n - nums[idx - 1] > 1) out.push("…");
        out.push(n);
      });
      return out;
    }

    function renderPager(total, pages) {
      if (!pagerEl) return;
      if (total <= PAGE_SIZE) {
        pagerEl.hidden = true;
        pagerEl.innerHTML = "";
        return;
      }
      pagerEl.hidden = false;
      var start = (page - 1) * PAGE_SIZE + 1;
      var end = Math.min(page * PAGE_SIZE, total);
      var items = pageItems(page, pages);
      var nums = items
        .map(function (it) {
          if (it === "…") return '<span class="pager-gap" aria-hidden="true">…</span>';
          return (
            '<button type="button" class="pager-num' +
            (it === page ? " is-active" : "") +
            '" data-page="' +
            it +
            '"' +
            (it === page ? ' aria-current="page"' : "") +
            ">" +
            it +
            "</button>"
          );
        })
        .join("");
      pagerEl.innerHTML =
        '<button type="button" class="btn btn-sm btn-soft pager-step" data-page="prev"' +
        (page <= 1 ? " disabled" : "") +
        ">" +
        MD.icon("arrow-left", 14) +
        "上一页</button>" +
        '<div class="pager-nums">' +
        nums +
        "</div>" +
        '<button type="button" class="btn btn-sm btn-soft pager-step" data-page="next"' +
        (page >= pages ? " disabled" : "") +
        ">下一页" +
        MD.icon("arrow-right", 14) +
        "</button>" +
        '<span class="pager-info">第 ' +
        start +
        "–" +
        end +
        " 题 / 共 " +
        total +
        " 题 · 第 " +
        page +
        " / " +
        pages +
        " 页</span>";
    }

    function updateHead(count, list, pages) {
      var bits = filterSummary(filters);
      var summary = bits.length
        ? '<span class="list-filters">筛选：' + bits.map(esc).join(" · ") + "</span>"
        : '<span class="list-filters">共 ' + data.problems.length + " 道题，按课程与题库顺序排列</span>";
      headEl.innerHTML =
        '<div class="list-count">' +
        MD.icon("list", 16) +
        "<span>找到 <strong>" +
        count +
        "</strong> / " +
        data.problems.length +
        " 道题</span>" +
        summary +
        (pages > 1 ? '<span class="list-page-info">第 ' + page + " / " + pages + " 页</span>" : "") +
        "</div>" +
        '<div class="list-head-actions">' +
        (bits.length ? '<button type="button" class="text-btn" data-action="reset-filters">' + MD.icon("x", 13) + "清除筛选</button>" : "") +
        "</div>";
      if (count > 0) {
        practiceLink.setAttribute("href", practiceHash());
        practiceLink.classList.remove("is-disabled");
        practiceLink.removeAttribute("aria-disabled");
        practiceLabel.textContent = "随机刷这些题";
      } else {
        practiceLink.setAttribute("href", "#/practice");
        practiceLink.classList.add("is-disabled");
        practiceLink.setAttribute("aria-disabled", "true");
        practiceLabel.textContent = "没有可刷的题";
      }
    }

    function renderList() {
      var list = data.filterProblems(filters);
      var total = list.length;
      var pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
      if (page > pages) page = pages;
      if (page < 1) page = 1;
      updateHead(total, list, pages);
      renderPager(total, pages);
      if (!data.problems.length) {
        listEl.innerHTML = ui.emptyState({
          icon: "problems",
          title: "题库还没有收录题目",
          text:
            "把结构化的题目 JSON 放进 <code>data/problems/</code>（格式见 <code>data/problems/README.md</code>），再次运行 <code>node scripts/build.mjs</code>，题目会自动校验、合并并出现在这里。",
          actions: '<a class="btn btn-sm" href="#/notes">先读笔记</a><a class="btn btn-sm btn-ghost" href="#/settings">查看构建说明</a>',
        });
        return;
      }
      if (!list.length) {
        listEl.innerHTML = ui.emptyState({
          icon: "search",
          title: "没有符合条件的题目",
          text: "试试放宽筛选条件，或清除搜索关键词。",
          actions: '<button type="button" class="btn btn-sm" data-action="reset-filters">清除全部筛选</button>',
        });
        return;
      }
      var pageList = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
      listEl.innerHTML = pageList
        .map(function (p) {
          return ui.problemCardHtml(p, { context: "problems", record: store.getProblemRecord(p.id) });
        })
        .join("");
      ui.mountProblemList(listEl, { context: "problems" });
      listEl.setAttribute("data-page", String(page));
      listEl.setAttribute("data-page-size", String(PAGE_SIZE));
    }

    function renderAll() {
      renderFacets();
      renderList();
    }

    function setCourse(next) {
      if (filters.course === next) return;
      filters.course = next;
      filters.chapter = "";
      filters.type = "";
      filters.tag = "";
      tagExpanded = false;
      page = 1;
      Array.prototype.forEach.call(pillsEl.querySelectorAll(".pill"), function (btn) {
        var active = btn.getAttribute("data-course") === next;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", active ? "true" : "false");
      });
      syncUrl();
      renderAll();
    }

    function resetFilters() {
      filters.course = "";
      filters.chapter = "";
      filters.difficulty = "";
      filters.type = "";
      filters.tag = "";
      filters.q = "";
      searchEl.value = "";
      clearEl.hidden = true;
      tagExpanded = false;
      page = 1;
      Array.prototype.forEach.call(pillsEl.querySelectorAll(".pill"), function (btn) {
        var active = btn.getAttribute("data-course") === "";
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", active ? "true" : "false");
      });
      syncUrl();
      renderAll();
    }

    var debouncedSearch = U.debounce(function () {
      filters.q = searchEl.value.trim();
      clearEl.hidden = !filters.q;
      page = 1;
      syncUrl();
      renderList();
    }, 160);

    searchEl.addEventListener("input", debouncedSearch);
    searchEl.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && searchEl.value) {
        ev.preventDefault();
        searchEl.value = "";
        filters.q = "";
        clearEl.hidden = true;
        page = 1;
        syncUrl();
        renderList();
      }
    });
    clearEl.addEventListener("click", function () {
      searchEl.value = "";
      filters.q = "";
      clearEl.hidden = true;
      page = 1;
      syncUrl();
      renderList();
      searchEl.focus();
    });
    pillsEl.addEventListener("click", function (ev) {
      var btn = ev.target.closest ? ev.target.closest("[data-course]") : null;
      if (btn) setCourse(btn.getAttribute("data-course") || "");
    });
    facetsEl.addEventListener("change", function (ev) {
      var t = ev.target;
      if (!t || !t.id) return;
      if (t.id === "f-chapter") filters.chapter = t.value;
      else if (t.id === "f-difficulty") filters.difficulty = t.value;
      else if (t.id === "f-type") filters.type = t.value;
      else return;
      page = 1;
      syncUrl();
      renderList();
    });
    facetsEl.addEventListener("click", function (ev) {
      var tagBtn = ev.target.closest ? ev.target.closest("[data-tag]") : null;
      if (tagBtn) {
        var val = tagBtn.getAttribute("data-tag");
        filters.tag = filters.tag === val ? "" : val;
        page = 1;
        syncUrl();
        renderFacets();
        renderList();
        return;
      }
      var more = ev.target.closest ? ev.target.closest('[data-action="toggle-tags"]') : null;
      if (more) {
        tagExpanded = !tagExpanded;
        renderFacets();
      }
    });
    root.addEventListener("click", function (ev) {
      if (ev.target.closest && ev.target.closest('[data-action="reset-filters"]')) {
        resetFilters();
        return;
      }
      var pageBtn = ev.target.closest ? ev.target.closest("[data-page]") : null;
      if (pageBtn) {
        var raw = pageBtn.getAttribute("data-page");
        var pages = Math.max(1, Math.ceil(data.filterProblems(filters).length / PAGE_SIZE));
        var next = page;
        if (raw === "prev") next = page - 1;
        else if (raw === "next") next = page + 1;
        else next = Number(raw) || 1;
        next = Math.max(1, Math.min(pages, next));
        if (next === page) return;
        page = next;
        renderList();
        try {
          headEl.scrollIntoView({ behavior: "auto", block: "start" });
        } catch (e) {
          /* ignore */
        }
      }
    });

    renderAll();
    return null;
  };

  // -------------------------------------------------------------------------
  // 题目独立页
  // -------------------------------------------------------------------------
  MD.views.problem = function (root, ctx) {
    var data = MD.data;
    var store = MD.store;
    var ui = MD.ui;
    var U = MD.util;
    var esc = U.escapeHtml;
    var id = ctx.parts[1] || "";
    var p = data.problemById.get(id);
    var ret = ui.returnLink("#/problems", "题库");

    if (!p) {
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
          title: "找不到这道题",
          text: "它可能已被重命名或移除。重新构建后，请从题库进入。",
          actions: '<a class="btn btn-primary btn-sm" href="#/problems">去题库</a>',
        }) +
        "</section>";
      return null;
    }

    var idx = data.problemIndex.get(p.id);
    var prevP = idx > 0 ? data.problems[idx - 1] : null;
    var nextP = idx >= 0 && idx < data.problems.length - 1 ? data.problems[idx + 1] : null;
    var record = store.getProblemRecord(p.id);
    var res = MD.markdown.render(p.stem || "");
    var sourceUrl = U.safeHttpUrl(p.sourceUrl);
    var tagLinks = (p.tags || [])
      .map(function (t) {
        var sp = new URLSearchParams();
        sp.set("tag", t);
        if (p.course) sp.set("course", p.course);
        return '<a class="chip chip-tag chip-link" href="' + esc(U.buildHash("/problems", sp)) + '">#' + esc(t) + "</a>";
      })
      .join("");
    var chapterLink = p.chapter
      ? (function () {
          var sp = new URLSearchParams();
          sp.set("chapter", p.chapter);
          if (p.course) sp.set("course", p.course);
          return '<a class="chip chip-chapter chip-link" href="' + esc(U.buildHash("/problems", sp)) + '">' + MD.icon("compass", 13) + esc(p.chapter) + "</a>";
        })()
      : ui.chapterChip("");

    var related =
      (p.tags || []).length > 0
        ? data.problems
            .filter(function (other) {
              return other.id !== p.id && (other.tags || []).some(function (t) { return (p.tags || []).indexOf(t) !== -1; });
            })
            .slice(0, 5)
        : [];

    function pagerCard(q, dir) {
      if (!q) return '<span class="pager-empty"></span>';
      return (
        '<a class="pager-card pager-' +
        dir +
        '" href="#/problem/' +
        encodeURIComponent(q.id) +
        '">' +
        '<span class="pager-dir">' +
        (dir === "prev" ? MD.icon("arrow-left", 14) + "上一题" : "下一题" + MD.icon("arrow-right", 14)) +
        '</span><span class="pager-title">' +
        MD.markdown.renderTitle(q.title || "未命名题目") +
        '</span><span class="pager-kind">' +
        esc(data.courseShort(q.course) + " · " + diffLabel(q.difficulty)) +
        "</span></a>"
      );
    }

    function statusSlotHtml() {
      return ui.statusBadge(store.getProblemRecord(p.id));
    }

    root.innerHTML =
      '<section class="page problem-page">' +
      '<div class="reader-topbar">' +
      '<a class="back-link" href="' +
      esc(ret.href) +
      '">' +
      MD.icon("arrow-left", 16) +
      "返回" +
      esc(ret.label) +
      "</a>" +
      '<div class="reader-actions">' +
      '<a class="btn btn-sm btn-ghost' +
      (prevP ? "" : " is-disabled") +
      '" href="' +
      (prevP ? "#/problem/" + encodeURIComponent(prevP.id) : "#/problems") +
      '" title="上一题">' +
      MD.icon("arrow-left", 15) +
      "上一题</a>" +
      '<a class="btn btn-sm btn-ghost' +
      (nextP ? "" : " is-disabled") +
      '" href="' +
      (nextP ? "#/problem/" + encodeURIComponent(nextP.id) : "#/problems") +
      '" title="下一题">下一题' +
      MD.icon("arrow-right", 15) +
      "</a>" +
      "</div>" +
      "</div>" +
      '<article class="problem-detail card">' +
      '<header class="problem-head">' +
      '<div class="problem-meta">' +
      ui.courseChip(p.course) +
      ui.difficultyChip(p.difficulty) +
      ui.typeChip(p.type) +
      chapterLink +
      ui.verifiedChip(p) +
      '<span class="chip-slot" data-role="status">' +
      statusSlotHtml() +
      "</span>" +
      "</div>" +
      '<h1 class="problem-title">' +
      MD.markdown.renderTitle(p.title || "未命名题目") +
      "</h1>" +
      (tagLinks || p.estimatedMinutes
        ? '<div class="problem-tags">' + tagLinks + (p.estimatedMinutes ? '<span class="problem-time">' + MD.icon("clock", 13) + "建议用时约 " + esc(String(p.estimatedMinutes)) + " 分钟</span>" : "") + "</div>"
        : "") +
      "</header>" +
      '<section class="problem-section">' +
      '<div class="section-label">' +
      MD.icon("book-open", 14) +
      "题面</div>" +
      '<div class="md-body" data-role="stem">' +
      res.html +
      "</div>" +
      (res.errors ? '<div class="notice notice-warn">' + MD.icon("alert", 15) + " 题面中有 " + res.errors + " 处公式未能解析。</div>" : "") +
      "</section>" +
      '<div class="problem-actions">' +
      (p.answer
        ? '<button type="button" class="btn btn-soft" data-action="toggle-answer" aria-expanded="false">' + MD.icon("eye", 16) + '<span class="btn-label">显示答案</span></button>'
        : "") +
      '<button type="button" class="btn btn-soft" data-action="toggle-solution" aria-expanded="false">' +
      MD.icon("lightbulb", 16) +
      '<span class="btn-label">显示解析</span></button>' +
      '<span class="spacer"></span>' +
      '<button type="button" class="btn btn-soft" data-action="mark-known">' +
      MD.icon("check", 16) +
      '<span class="btn-label">标记会</span></button>' +
      '<button type="button" class="btn btn-soft" data-action="mark-unknown">' +
      MD.icon("bookmark", 16) +
      '<span class="btn-label">加入错题本</span></button>' +
      "</div>" +
      '<div class="panel answer-panel" data-role="answer" hidden></div>' +
      '<div class="panel solution-panel" data-role="solution" hidden></div>' +
      '<footer class="problem-foot">' +
      '<div class="problem-foot-grid">' +
      '<div><span class="foot-label">来源</span><span>' +
      esc(p.source || "未注明") +
      (sourceUrl ? ' · <a href="' + esc(sourceUrl) + '" target="_blank" rel="noopener noreferrer">原文链接 ↗</a>' : "") +
      "</span></div>" +
      '<div><span class="foot-label">校验</span><span>' +
      (p.verified ? "已独立校验（verified: true）" : "尚未标记独立校验（verified: false），请自行复核") +
      "</span></div>" +
      '<div><span class="foot-label">题库文件</span><code>' +
      esc(p.sourceFile || "—") +
      "</code></div>" +
      (p.notes ? '<div><span class="foot-label">备注</span><span>' + esc(p.notes) + "</span></div>" : "") +
      "</div>" +
      '<p class="problem-shortcut-hint">快捷键：<kbd>A</kbd> 答案 · <kbd>S</kbd> 解析 · <kbd>1</kbd> 会 · <kbd>2</kbd> 不会</p>' +
      "</footer>" +
      "</article>" +
      '<nav class="detail-pager" aria-label="上一题 / 下一题">' +
      pagerCard(prevP, "prev") +
      pagerCard(nextP, "next") +
      "</nav>" +
      (related.length
        ? '<section class="related card"><div class="related-head"><h3>' +
          MD.icon("sparkles", 16) +
          "同标签题目</h3><a class=\"link-more\" href=\"" +
          esc(U.buildHash("/problems", (function () { var sp = new URLSearchParams(); if (p.course) sp.set("course", p.course); sp.set("tag", p.tags[0]); return sp; })())) +
          '">查看全部 ' +
          MD.icon("arrow-right", 13) +
          '</a></div><div class="related-list">' +
          related
            .map(function (q) {
              return (
                '<a class="mini-item" href="#/problem/' +
                encodeURIComponent(q.id) +
                '"><span class="mini-icon">' +
                MD.icon("problems", 16) +
                '</span><span class="mini-body"><span class="mini-title">' +
                MD.markdown.renderTitle(q.title || "未命名题目") +
                '</span><span class="mini-meta">' +
                ui.courseChip(q.course) +
                ui.difficultyChip(q.difficulty) +
                "<span>#" +
                esc(q.tags.join(" #")) +
                "</span></span></span>" +
                '<span class="mini-arrow">' +
                MD.icon("chevron-right", 15) +
                "</span></a>"
              );
            })
            .join("") +
          "</div></section>"
        : "") +
      "</section>";

    var stemEl = root.querySelector('[data-role="stem"]');
    MD.markdown.enhance(stemEl, { basePath: "" });

    function renderPanelInto(kind) {
      var panel = root.querySelector('[data-role="' + kind + '"]');
      if (!panel || panel.getAttribute("data-rendered") === "1") return panel;
      panel.innerHTML = ui.renderPanel(p, kind);
      var md = panel.querySelector(".md-body");
      if (md) MD.markdown.enhance(md, { basePath: "" });
      panel.setAttribute("data-rendered", "1");
      return panel;
    }

    function togglePanel(kind) {
      var btn = root.querySelector('[data-action="toggle-' + kind + '"]');
      var panel = renderPanelInto(kind);
      if (!panel || !btn) return;
      var shown = !panel.hidden;
      panel.hidden = shown;
      if (!shown) MD.markdown.fitMath(panel);
      btn.setAttribute("aria-expanded", shown ? "false" : "true");
      btn.classList.toggle("is-active", !shown);
      var labelEl = btn.querySelector(".btn-label");
      if (labelEl) labelEl.textContent = (shown ? "显示" : "隐藏") + (kind === "answer" ? "答案" : "解析");
      var iconEl = btn.querySelector("svg");
      if (iconEl) iconEl.outerHTML = MD.icon(kind === "answer" ? (shown ? "eye" : "eye-off") : "lightbulb", 16);
    }

    function updateStatusUI() {
      var rec = store.getProblemRecord(p.id);
      var slot = root.querySelector('[data-role="status"]');
      if (slot) slot.innerHTML = ui.statusBadge(rec);
      var knownBtn = root.querySelector('[data-action="mark-known"]');
      var unknownBtn = root.querySelector('[data-action="mark-unknown"]');
      if (knownBtn) {
        var isKnown = !!(rec && rec.status === "known");
        knownBtn.classList.toggle("is-active", isKnown);
        var l1 = knownBtn.querySelector(".btn-label");
        if (l1) l1.textContent = isKnown ? "已掌握" : "标记会";
      }
      if (unknownBtn) {
        var isUnknown = !!(rec && rec.status === "unknown");
        unknownBtn.classList.toggle("is-active", isUnknown);
        var l2 = unknownBtn.querySelector(".btn-label");
        if (l2) l2.textContent = isUnknown ? "已在错题本" : "加入错题本";
      }
    }

    function mark(status) {
      var res = store.toggleProblemStatus(p.id, status, { mode: "detail" });
      updateStatusUI();
      if (res.removed) ui.toast(status === "known" ? "已取消“掌握”标记" : "已移出错题本", "info");
      else ui.toast(status === "known" ? "已标记为掌握" : "已加入错题本", "success");
    }

    root.addEventListener("click", function (ev) {
      var btn = ev.target.closest ? ev.target.closest("[data-action]") : null;
      if (!btn) return;
      var action = btn.getAttribute("data-action");
      if (action === "toggle-answer" || action === "toggle-solution") {
        togglePanel(action === "toggle-answer" ? "answer" : "solution");
      } else if (action === "mark-known") {
        mark("known");
      } else if (action === "mark-unknown") {
        mark("unknown");
      }
    });

    function onKey(ev) {
      if (ev.defaultPrevented || U.isModifiedEvent(ev) || U.isTypingTarget(ev.target)) return;
      if (document.querySelector(".modal-overlay")) return;
      var key = ev.key.toLowerCase();
      if (key === "a" && p.answer) {
        ev.preventDefault();
        togglePanel("answer");
      } else if (key === "s") {
        ev.preventDefault();
        togglePanel("solution");
      } else if (key === "1") {
        ev.preventDefault();
        mark("known");
      } else if (key === "2") {
        ev.preventDefault();
        mark("unknown");
      }
    }
    document.addEventListener("keydown", onKey);
    updateStatusUI();

    return function cleanup() {
      document.removeEventListener("keydown", onKey);
    };
  };
})();
