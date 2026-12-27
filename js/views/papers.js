/* 拾级 · 数学复习台 — 资料库（真题 / 作业 / 讲义 / 考研资料，按课程、学校、年份、类型、答案筛选） */
(function () {
  "use strict";
  var MD = window.MD;
  MD.views = MD.views || {};

  function humanSize(bytes) {
    var n = Number(bytes) || 0;
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
    return (n / 1024 / 1024).toFixed(1) + " MB";
  }

  function prettyTitle(title) {
    return String(title || "未命名资料").replace(/_/g, " ");
  }

  MD.views.papers = function (root, ctx) {
    var data = MD.data;
    var ui = MD.ui;
    var U = MD.util;
    var esc = U.escapeHtml;
    var papers = data.papers || [];
    var info = data.papersInfo || {};
    var facets = data.paperFacets || { courses: [], schools: [], years: [], types: [], total: 0 };
    var filters = data.papersFromParams(ctx.params);

    function syncUrl() {
      U.replaceHash(U.buildHash("/papers", data.papersParams(filters)));
    }

    function hasActive(f) {
      return !!(f.course || f.school || f.year || f.type || f.answers || f.q);
    }

    var coursePills =
      '<button type="button" class="pill' +
      (filters.course === "" ? " is-active" : "") +
      '" data-paper-course="" role="tab" aria-selected="' +
      (filters.course === "" ? "true" : "false") +
      '">全部<span class="pill-count">' +
      papers.length +
      "</span></button>" +
      facets.courses
        .map(function (c) {
          return (
            '<button type="button" class="pill' +
            (filters.course === c.value ? " is-active" : "") +
            '" data-paper-course="' +
            esc(c.value) +
            '" role="tab" aria-selected="' +
            (filters.course === c.value ? "true" : "false") +
            '">' +
            (c.color ? '<span class="dot" style="--c:' + esc(c.color) + '"></span>' : "") +
            esc(c.label) +
            '<span class="pill-count">' +
            c.count +
            "</span></button>"
          );
        })
        .join("");

    var schoolPills =
      '<button type="button" class="pill' +
      (filters.school === "" ? " is-active" : "") +
      '" data-paper-school="" role="tab" aria-selected="' +
      (filters.school === "" ? "true" : "false") +
      '">全部学校<span class="pill-count">' +
      papers.length +
      "</span></button>" +
      facets.schools
        .map(function (s) {
          return (
            '<button type="button" class="pill' +
            (filters.school === s.value ? " is-active" : "") +
            '" data-paper-school="' +
            esc(s.value) +
            '" role="tab" aria-selected="' +
            (filters.school === s.value ? "true" : "false") +
            '">' +
            esc(s.label) +
            '<span class="pill-count">' +
            s.count +
            "</span></button>"
          );
        })
        .join("");

    function optionHtml(list, current, allLabel) {
      return (
        '<option value="">' +
        esc(allLabel) +
        "</option>" +
        list
          .map(function (o) {
            return '<option value="' + esc(o.value) + '"' + (current === o.value ? " selected" : "") + ">" + esc(o.label) + "（" + o.count + "）</option>";
          })
          .join("")
      );
    }

    var answerList = [
      { value: "yes", label: "含答案", count: facets.answers ? facets.answers.yes : 0 },
      { value: "no", label: "无答案", count: facets.answers ? facets.answers.no : 0 },
      { value: "unknown", label: "答案未注明", count: facets.answers ? facets.answers.unknown : 0 },
    ].filter(function (o) {
      return o.count > 0 || filters.answers === o.value;
    });

    var headStat = papers.length
      ? '<div class="head-stat">' +
        MD.icon("library", 16) +
        "<span>共 <strong>" +
        papers.length +
        "</strong> 份" +
        (info.filesCopied ? " · 已复制 " + info.filesCopied + " 个文件" : "") +
        (info.bytesCopied ? " · 约 " + humanSize(info.bytesCopied) : "") +
        "</span></div>"
      : "";

    root.innerHTML =
      '<section class="page papers-page">' +
      ui.pageHead({
        eyebrow: "LIBRARY",
        title: "资料库",
        sub: "公开渠道收集的期末真题、作业、讲义与考研资料，按课程、学校、年份、类型与是否含答案筛选；文件已随站点复制，完全离线可打开。",
        actions: headStat,
      }) +
      '<div class="toolbar card filter-card paper-filter-card">' +
      '<div class="filter-top">' +
      '<div class="search-box">' +
      MD.icon("search", 17) +
      '<input id="papers-search" type="search" class="search-input" placeholder="搜索标题、学校、年份、类型或来源说明…" autocomplete="off" spellcheck="false" value="' +
      esc(filters.q) +
      '" aria-label="搜索资料" />' +
      '<button type="button" class="search-clear" id="papers-clear" aria-label="清除搜索"' +
      (filters.q ? "" : " hidden") +
      ">" +
      MD.icon("x", 15) +
      "</button>" +
      "</div>" +
      '<div class="pill-row" id="paper-course-pills" role="tablist" aria-label="按课程筛选">' +
      coursePills +
      "</div>" +
      "</div>" +
      '<div class="paper-school-row"><span class="field-label">' +
      MD.icon("library", 13) +
      ' 学校</span><div class="pill-row" id="paper-school-pills" role="tablist" aria-label="按学校筛选">' +
      schoolPills +
      "</div></div>" +
      '<div class="filter-row paper-select-row">' +
      '<label class="field"><span class="field-label">年份</span><select id="f-paper-year" class="select" aria-label="按年份筛选">' +
      optionHtml(facets.years, filters.year, "全部年份") +
      "</select></label>" +
      '<label class="field"><span class="field-label">类型</span><select id="f-paper-type" class="select" aria-label="按类型筛选">' +
      optionHtml(facets.types, filters.type, "全部类型") +
      "</select></label>" +
      '<label class="field"><span class="field-label">答案</span><select id="f-paper-answers" class="select" aria-label="按是否含答案筛选">' +
      optionHtml(answerList, filters.answers, "全部") +
      "</select></label>" +
      '<span class="spacer"></span>' +
      '<button type="button" class="text-btn" id="paper-reset" data-action="reset-paper-filters">' +
      MD.icon("x", 13) +
      "清除筛选</button>" +
      "</div>" +
      "</div>" +
      '<div class="list-head" id="paper-list-head"></div>' +
      '<div id="paper-list" class="paper-list"></div>' +
      '<div class="notice notice-info paper-copyright">' +
      MD.icon("info", 15) +
      " 说明：资料来自公开网络渠道，版权归原学校 / 原作者所有，仅用于个人学习与复习，请勿商用。卡片上的“含答案”只表示文件包含参考答案或评分标准，<code>source</code> / 原始来源链接可核对出处；若链接失效或文件缺失，请以原始来源为准。" +
      "</div>" +
      '<div class="external-resources">' +
      '<span class="ext-label">' +
      MD.icon("external", 14) +
      " 需要更多真题 / 题目？以下为可选的在线检索入口（仅点击后联网打开，平台本身不发起网络请求）：</span>" +
      '<a href="https://baoyan-nav.top/finals/" target="_blank" rel="noopener noreferrer">保研导航 · 大学期末真题库 ' +
      MD.icon("external", 12) +
      "</a>" +
      '<a href="https://jlshdsdk.github.io/zhangyu-1000t/" target="_blank" rel="noopener noreferrer">张宇 1000 题公开刷题站 ' +
      MD.icon("external", 12) +
      "</a>" +
      "</div>" +
      "</section>";

    var listEl = root.querySelector("#paper-list");
    var headEl = root.querySelector("#paper-list-head");
    var searchEl = root.querySelector("#papers-search");
    var clearEl = root.querySelector("#papers-clear");
    var coursePillsEl = root.querySelector("#paper-course-pills");
    var schoolPillsEl = root.querySelector("#paper-school-pills");
    var yearEl = root.querySelector("#f-paper-year");
    var typeEl = root.querySelector("#f-paper-type");
    var answersEl = root.querySelector("#f-paper-answers");
    var resetBtn = root.querySelector("#paper-reset");

    function answerChip(p) {
      if (p.answers === true) {
        return '<span class="chip chip-verified" title="文件包含参考答案 / 评分标准">' + MD.icon("check", 12) + "含答案</span>";
      }
      if (p.answers === false) {
        return '<span class="chip chip-unverified" title="文件不含答案">' + MD.icon("file", 12) + "无答案</span>";
      }
      return '<span class="chip chip-type" title="索引未注明是否含答案">' + MD.icon("info", 12) + (p.answersText ? esc(p.answersText) : "答案未注明") + "</span>";
    }

    function cardHtml(p) {
      var href = p.href || "";
      var isExternal = p.external || /^https?:\/\//i.test(href);
      var sourceUrl = U.safeHttpUrl(p.sourceUrl);
      var extLabel = (p.ext || "").toUpperCase() || (isExternal ? "链接" : "文件");
      var isDocx = p.ext === "docx" || p.ext === "doc";
      var courseChipHtml = p.courseId
        ? ui.courseChip(p.courseId)
        : p.courseLabel
        ? '<span class="chip chip-type">' + esc(p.courseLabel) + "</span>"
        : "";
      var metaBits = [];
      if (p.school) metaBits.push('<span class="chip chip-school">' + MD.icon("library", 12) + esc(p.school) + "</span>");
      if (p.year) metaBits.push('<span class="chip chip-year">' + MD.icon("calendar", 12) + esc(p.year) + "</span>");
      if (p.type) metaBits.push('<span class="chip chip-paper-type">' + esc(p.type) + "</span>");
      if (courseChipHtml) metaBits.push(courseChipHtml);
      metaBits.push(answerChip(p));
      if (p.pages) metaBits.push('<span class="chip chip-type">' + esc(String(p.pages)) + " 页</span>");
      if (p.bytes) metaBits.push('<span class="chip chip-type">' + humanSize(p.bytes) + "</span>");
      return (
        '<article class="paper-card card">' +
        '<div class="paper-file">' +
        '<span class="paper-file-icon">' +
        MD.icon(isExternal ? "external" : "file", 22) +
        '</span><span class="paper-ext">' +
        esc(extLabel) +
        "</span></div>" +
        '<div class="paper-main">' +
        '<div class="paper-meta">' +
        metaBits.join("") +
        "</div>" +
        '<h3 class="paper-title">' +
        esc(prettyTitle(p.title)) +
        "</h3>" +
        (p.source ? '<p class="paper-source">' + esc(p.source) + "</p>" : "") +
        "</div>" +
        '<div class="paper-actions">' +
        '<a class="btn btn-primary btn-sm" href="' +
        esc(href) +
        '" target="_blank" rel="noopener' +
        (isExternal ? " noreferrer" : "") +
        '" title="在新标签页打开' +
        esc(isDocx ? "（DOCX 需本机 Office/WPS 打开）" : "") +
        '">' +
        MD.icon("file", 15) +
        "打开 " +
        esc(extLabel) +
        MD.icon("external", 13) +
        "</a>" +
        (sourceUrl
          ? '<a class="btn btn-ghost btn-sm" href="' +
            esc(sourceUrl) +
            '" target="_blank" rel="noopener noreferrer">原始来源 ' +
            MD.icon("external", 12) +
            "</a>"
          : "") +
        "</div>" +
        "</article>"
      );
    }

    function renderList() {
      var list = data.filterPapers(filters);
      var bits = [];
      if (filters.course) {
        var cf = facets.courses.filter(function (c) {
          return c.value === filters.course;
        })[0];
        bits.push(cf ? cf.label : filters.course);
      }
      if (filters.school) bits.push(filters.school);
      if (filters.year) bits.push(filters.year);
      if (filters.type) bits.push(filters.type);
      if (filters.answers) bits.push(data.PAPER_ANSWER_LABELS[filters.answers] || filters.answers);
      if (filters.q) bits.push("“" + filters.q + "”");
      headEl.innerHTML =
        '<div class="list-count">' +
        MD.icon("library", 16) +
        "<span>找到 <strong>" +
        list.length +
        "</strong> / " +
        papers.length +
        " 份资料</span>" +
        (bits.length
          ? '<span class="list-filters">筛选：' + bits.map(esc).join(" · ") + "</span>"
          : '<span class="list-filters">按资料库索引顺序展示；可用课程、学校、年份、类型与答案筛选</span>') +
        "</div>";
      resetBtn.hidden = !bits.length;
      if (!papers.length) {
        listEl.innerHTML = ui.emptyState({
          icon: "library",
          title: "资料库还没有内容",
          text:
            "把资料索引写到 <code>data/papers-index.json</code>（数组或 <code>{ papers: [...] }</code>，条目含 <code>id / title / school / course / year / type / answers / path / sourceUrl</code>），并把 PDF / DOCX 等文件放到 <code>papers/</code>，重新运行 <code>node scripts/build.mjs</code>。构建会自动校验文件、复制到 <code>site/papers/</code> 并生成这个页面。",
          actions: '<a class="btn btn-sm" href="#/problems">去刷题</a><a class="btn btn-sm btn-ghost" href="#/settings">查看构建说明</a>',
        });
        return;
      }
      if (!list.length) {
        listEl.innerHTML = ui.emptyState({
          icon: "search",
          title: "没有符合条件的资料",
          text: "试试放宽学校、年份、类型或答案筛选，或清除搜索关键词。",
          actions: '<button type="button" class="btn btn-sm" data-action="reset-paper-filters">清除全部筛选</button>',
        });
        return;
      }
      listEl.innerHTML = list.map(cardHtml).join("");
    }

    function syncPillState(el, attr, value) {
      Array.prototype.forEach.call(el.querySelectorAll("[" + attr + "]"), function (btn) {
        var active = (btn.getAttribute(attr) || "") === value;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", active ? "true" : "false");
      });
    }

    function syncControls() {
      syncPillState(coursePillsEl, "data-paper-course", filters.course);
      syncPillState(schoolPillsEl, "data-paper-school", filters.school);
      yearEl.value = filters.year;
      typeEl.value = filters.type;
      answersEl.value = filters.answers;
      clearEl.hidden = !filters.q;
    }

    function applyFilters(patch, opts) {
      Object.keys(patch).forEach(function (k) {
        filters[k] = patch[k];
      });
      if (opts && opts.reset) filters = data.normalizePaperFilters({});
      syncControls();
      syncUrl();
      renderList();
    }

    var debouncedSearch = U.debounce(function () {
      filters.q = searchEl.value.trim();
      clearEl.hidden = !filters.q;
      syncUrl();
      renderList();
    }, 160);

    searchEl.addEventListener("input", debouncedSearch);
    searchEl.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && searchEl.value) {
        ev.preventDefault();
        searchEl.value = "";
        applyFilters({ q: "" });
      }
    });
    clearEl.addEventListener("click", function () {
      searchEl.value = "";
      applyFilters({ q: "" });
      searchEl.focus();
    });
    coursePillsEl.addEventListener("click", function (ev) {
      var btn = ev.target.closest ? ev.target.closest("[data-paper-course]") : null;
      if (!btn) return;
      applyFilters({ course: btn.getAttribute("data-paper-course") || "" });
    });
    schoolPillsEl.addEventListener("click", function (ev) {
      var btn = ev.target.closest ? ev.target.closest("[data-paper-school]") : null;
      if (!btn) return;
      applyFilters({ school: btn.getAttribute("data-paper-school") || "" });
    });
    yearEl.addEventListener("change", function () {
      applyFilters({ year: yearEl.value });
    });
    typeEl.addEventListener("change", function () {
      applyFilters({ type: typeEl.value });
    });
    answersEl.addEventListener("change", function () {
      applyFilters({ answers: answersEl.value });
    });
    root.addEventListener("click", function (ev) {
      var reset = ev.target.closest ? ev.target.closest('[data-action="reset-paper-filters"]') : null;
      if (!reset) return;
      searchEl.value = "";
      filters = data.normalizePaperFilters({});
      syncControls();
      syncUrl();
      renderList();
    });

    syncControls();
    renderList();
    return null;
  };
})();
