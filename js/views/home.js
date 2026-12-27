/* 拾级 · 数学复习台 — 首页（概览 / 考试倒计时 / 继续学习 / 归档入口） */
(function () {
  "use strict";
  var MD = window.MD;
  MD.views = MD.views || {};

  function greeting(hour) {
    if (hour < 5) return "夜深了";
    if (hour < 11) return "早上好";
    if (hour < 13) return "中午好";
    if (hour < 18) return "下午好";
    return "晚上好";
  }

  function countdownBlock(course, info, ui, U) {
    var href = "#/settings";
    if (info.state === "upcoming") {
      return (
        '<div class="cd-row" style="--c:' +
        U.escapeHtml(course.color || "#2563eb") +
        '">' +
        '<div class="cd-info"><span class="cd-course"><span class="dot"></span>' +
        U.escapeHtml(course.shortTitle || course.title) +
        "</span><span class=\"cd-date\">" +
        U.escapeHtml(info.dateText) +
        "</span></div>" +
        '<div class="cd-value"><span class="cd-num">' +
        info.days +
        '</span><span class="cd-unit">天</span></div>' +
        "</div>"
      );
    }
    if (info.state === "today") {
      return (
        '<div class="cd-row" style="--c:' +
        U.escapeHtml(course.color || "#2563eb") +
        '">' +
        '<div class="cd-info"><span class="cd-course"><span class="dot"></span>' +
        U.escapeHtml(course.shortTitle || course.title) +
        '</span><span class="cd-date">' +
        U.escapeHtml(info.dateText) +
        '</span></div><div class="cd-value"><span class="cd-today">今天</span></div></div>'
      );
    }
    if (info.state === "past") {
      return (
        '<div class="cd-row is-past" style="--c:' +
        U.escapeHtml(course.color || "#2563eb") +
        '">' +
        '<div class="cd-info"><span class="cd-course"><span class="dot"></span>' +
        U.escapeHtml(course.shortTitle || course.title) +
        "</span><span class=\"cd-date\">" +
        U.escapeHtml(info.dateText) +
        "</span></div>" +
        '<div class="cd-value"><span class="cd-end">已结束</span><span class="cd-past">' +
        info.pastDays +
        " 天前</span></div></div>"
      );
    }
    return (
      '<div class="cd-row is-tbd" style="--c:' +
      U.escapeHtml(course.color || "#2563eb") +
      '">' +
      '<div class="cd-info"><span class="cd-course"><span class="dot"></span>' +
      U.escapeHtml(course.shortTitle || course.title) +
      '</span><span class="cd-date">' +
      U.escapeHtml(info.examTime || "以教务 / 任课教师通知为准") +
      "</span></div>" +
      '<div class="cd-value"><a class="cd-tbd" href="' +
      href +
      '">待确认 · 去设置</a></div></div>'
    );
  }

  MD.views.home = function (root, ctx) {
    var data = MD.data;
    var store = MD.store;
    var ui = MD.ui;
    var U = MD.util;
    var esc = U.escapeHtml;
    var stats = store.stats();
    var settings = store.getSettings();
    var now = new Date();
    var dateLine = U.formatDateCN(now);

    var exams = data.courses.map(function (c) {
      return { course: c, info: ui.examInfo(c) };
    });
    // 排序：即将到来（天数升序）→ 今天 → 待确认 → 已结束
    var orderState = { upcoming: 0, today: 1, tbd: 2, past: 3 };
    var sortedExams = exams.slice().sort(function (a, b) {
      var sa = orderState[a.info.state];
      var sb = orderState[b.info.state];
      if (sa !== sb) return sa - sb;
      if (a.info.state === "upcoming" && b.info.state === "upcoming") return a.info.days - b.info.days;
      if (a.info.state === "past" && b.info.state === "past") return a.info.pastDays - b.info.pastDays;
      return data.courseIndex(a.course.id) - data.courseIndex(b.course.id);
    });

    var heroActions = [];
    if (stats.problemsTotal > 0) {
      heroActions.push('<a class="btn btn-primary btn-lg" href="#/practice">' + MD.icon("practice", 18) + "随机刷一题</a>");
    }
    if (stats.docsTotal > 0) {
      heroActions.push('<a class="btn btn-lg btn-hero-ghost" href="#/notes">' + MD.icon("notes", 18) + "读笔记</a>");
    }
    heroActions.push(
      '<a class="btn btn-lg btn-hero-ghost" href="#/mistakes">' + MD.icon("mistakes", 18) + "错题本" + (stats.unknown ? '<span class="badge-count">' + stats.unknown + "</span>" : "") + "</a>"
    );

    var heroSub = "把笔记、题库、错题本收进一个离线页面；每天一点，考前不慌。";
    if (stats.docsTotal === 0 && stats.problemsTotal === 0) {
      heroSub = "内容还没有生成。更新笔记或题目后重新运行构建，这里会自动出现今天的学习入口。";
    } else if (stats.unknown > 0) {
      heroSub = "有 " + stats.unknown + " 道错题等着回看；先把它们弄懂，比刷新题更划算。";
    } else if (stats.readDocs === 0 && stats.practice.answered === 0) {
      heroSub = "还没有开始记录。从一篇笔记或一道随机题开始，进度会自动留在这台设备上。";
    }

    var hero =
      '<section class="hero">' +
      '<div class="hero-copy">' +
      '<p class="eyebrow eyebrow-light">' + esc(dateLine) + " · 离线学习台</p>" +
      "<h1>" + esc(greeting(now.getHours())) + "，<br><span class=\"hero-accent\">今天也把数学啃下来一点。</span></h1>" +
      '<p class="hero-sub">' + esc(heroSub) + "</p>" +
      '<div class="hero-actions">' + heroActions.join("") + "</div>" +
      '<p class="hero-footnote">' + MD.icon("info", 14) + " 考试时间以教务系统与任课教师通知为准；学习记录只保存在本机浏览器。</p>" +
      "</div>" +
      '<aside class="hero-exam" aria-label="考试倒计时">' +
      '<div class="hero-exam-head"><span class="eyebrow eyebrow-light">考试倒计时</span>' + MD.icon("calendar", 18) + "</div>" +
      sortedExams.map(function (e) { return countdownBlock(e.course, e.info, ui, U); }).join("") +
      '<div class="hero-exam-foot"><a href="#/settings">调整考试日期 ' + MD.icon("arrow-right", 13) + "</a></div>" +
      "</aside>" +
      "</section>";

    // 学习数据
    var metrics =
      '<section class="metrics" aria-label="学习数据">' +
      metricTile("#/notes", "book", "已读资料", U.formatNumber(stats.readDocs), "/ " + U.formatNumber(stats.docsTotal) + " 篇", "共 " + stats.docsTotal + " 篇笔记与专题题解", false) +
      metricTile("#/problems", "check", "已掌握", U.formatNumber(stats.known), "/ " + U.formatNumber(stats.problemsTotal) + " 题", stats.problemsTotal ? "已标记为“会”的题" : "题库尚未收录", false) +
      metricTile("#/mistakes", "mistakes", "错题待复习", U.formatNumber(stats.unknown), "题", stats.unknown ? "最近一次标记为“不会”" : "错题本是空的", stats.unknown > 0) +
      metricTile("#/practice", "target", "累计答题", U.formatNumber(stats.practice.answered), "次", stats.practice.answered ? "正确率 " + stats.practice.accuracy + "% · 共 " + stats.practice.rounds + " 轮" : "还没有刷题记录", false) +
      "</section>";

    // 课程卡片
    var courseCards = data.courses
      .map(function (c) {
        var info = ui.examInfo(c);
        var nm = data.notesByCourse(c.id);
        var noteTotal = nm.notes.length + nm.problemDocs.length;
        var readCount = data
          .notesForCourse(c.id)
          .filter(function (n) {
            return store.isNoteRead(n.id);
          }).length;
        var courseProblems = data.problems.filter(function (p) {
          return p.course === c.id;
        });
        var knownCount = courseProblems.filter(function (p) {
          var r = store.getProblemRecord(p.id);
          return r && r.status === "known";
        }).length;
        var wrongCount = courseProblems.filter(function (p) {
          var r = store.getProblemRecord(p.id);
          return r && r.status === "unknown";
        }).length;
        var cd;
        if (info.state === "upcoming") {
          cd =
            '<div class="course-cd"><span class="course-cd-num">' +
            info.days +
            '</span><span class="course-cd-unit">天</span><span class="course-cd-label">距考试</span><span class="course-cd-date">' +
            esc(info.dateText) +
            "</span></div>";
        } else if (info.state === "today") {
          cd = '<div class="course-cd is-today"><span class="course-cd-num">今天</span><span class="course-cd-label">考试日 · 稳住</span><span class="course-cd-date">' + esc(info.dateText) + "</span></div>";
        } else if (info.state === "past") {
          cd = '<div class="course-cd is-past"><span class="course-cd-num">已结束</span><span class="course-cd-label">' + info.pastDays + ' 天前</span><span class="course-cd-date">' + esc(info.dateText) + "</span></div>";
        } else {
          var tbdLabel = info.examTime ? String(info.examTime).split(/[；;，,]/)[0] : "考试日期未定";
          if (tbdLabel.length > 18) tbdLabel = tbdLabel.slice(0, 18) + "…";
          cd =
            '<div class="course-cd is-tbd"><span class="course-cd-num">待确认</span><span class="course-cd-label">' +
            esc(tbdLabel) +
            '</span><a class="course-cd-link" href="#/settings">设置日期 →</a></div>';
        }
        var paperCount = data.papersForCourse ? data.papersForCourse(c.id).length : 0;
        var noteActions = noteTotal
          ? '<a class="btn btn-sm" href="#/notes?course=' +
            encodeURIComponent(c.id) +
            '">' +
            MD.icon("notes", 15) +
            "读笔记" +
            '<span class="btn-count">' + noteTotal + "</span>" +
            "</a>"
          : "";
        var practiceActions =
          (courseProblems.length
            ? '<a class="btn btn-sm btn-soft" href="#/practice?course=' + encodeURIComponent(c.id) + '">' + MD.icon("practice", 15) + "随机刷题</a>"
            : "") +
          '<a class="btn btn-sm btn-soft" href="#/problems?course=' +
          encodeURIComponent(c.id) +
          '">' +
          MD.icon("problems", 15) +
          "题库" +
          (courseProblems.length ? '<span class="btn-count">' + courseProblems.length + "</span>" : "") +
          "</a>" +
          (paperCount
            ? '<a class="btn btn-sm btn-soft" href="#/papers?course=' +
              encodeURIComponent(c.id) +
              '">' +
              MD.icon("library", 15) +
              "资料" +
              '<span class="btn-count">' + paperCount + "</span>" +
              "</a>"
            : "");
        var progressParts = [];
        if (noteTotal > 0) progressParts.push(ui.progressBar(readCount, noteTotal, "笔记与题解已读"));
        if (courseProblems.length > 0) progressParts.push(ui.progressBar(knownCount, courseProblems.length, "题目已掌握"));
        if (!progressParts.length) {
          progressParts.push(
            '<div class="course-empty-line">' +
              (paperCount ? "暂无笔记与题目 · 资料库已收录 " + paperCount + " 份资料，可先浏览" : "暂无笔记与题目 · 内容收录后会显示在这里") +
              "</div>"
          );
        }
        var progress = '<div class="course-progress">' + progressParts.join("") + "</div>";
        var emptyHint = "";
        if (!noteTotal && !courseProblems.length && !paperCount) {
          emptyHint = c.notesDir
            ? '<div class="notice notice-info">' +
              MD.icon("info", 15) +
              "这门课的内容还没有生成。笔记目录：<code>" +
              esc(c.notesDir) +
              "</code>；把题目写入 <code>data/problems/</code> 后重新运行构建即可。</div>"
            : '<div class="notice notice-info">' +
              MD.icon("info", 15) +
              "本课程为纯题库课程，题目正在收录中；写入题库并重新构建后，这里会出现刷题入口。</div>";
        }
        return (
          '<article class="course-card" style="--c:' +
          esc(c.color || "#2563eb") +
          '">' +
          '<div class="course-card-top"><span class="course-kicker"><span class="dot"></span>' +
          esc(c.shortTitle || c.title) +
          '</span><span class="course-subtitle">' +
          esc(c.subtitle || "") +
          "</span></div>" +
          "<h3>" + esc(c.title) + "</h3>" +
          '<p class="course-desc">' + esc(c.description || "") + "</p>" +
          cd +
          progress +
          '<div class="course-actions">' + noteActions + practiceActions + "</div>" +
          emptyHint +
          "</article>"
        );
      })
      .join("");

    var coursesSection =
      '<section class="section">' +
      '<div class="section-head"><div><p class="eyebrow">COURSES</p><h2>我的课程</h2></div><p class="section-sub">按课程查看笔记、题解、资料与刷题进度</p></div>' +
      '<div class="course-grid">' + courseCards + "</div>" +
      "</section>";

    // 继续学习
    var readNotes = data.notes
      .map(function (n) {
        var rec = store.getState().notes[n.id];
        return { note: n, openedAt: rec ? rec.lastOpenedAt || rec.readAt || "" : "" };
      })
      .filter(function (x) {
        return x.openedAt;
      })
      .sort(function (a, b) {
        return String(b.openedAt).localeCompare(String(a.openedAt));
      });
    var recentNotes = readNotes.slice(0, 3);
    var recommended = false;
    if (!recentNotes.length && data.notes.length) {
      recommended = true;
      var byCourse = {};
      data.notes.forEach(function (n) {
        if (!byCourse[n.course] && n.kind !== "problem-doc") byCourse[n.course] = n;
      });
      recentNotes = Object.keys(byCourse).map(function (k) {
        return { note: byCourse[k], openedAt: "" };
      });
      if (!recentNotes.length) recentNotes = data.notes.slice(0, 3).map(function (n) { return { note: n, openedAt: "" }; });
    }
    var noteItems = recentNotes
      .map(function (item) {
        var n = item.note;
        var read = store.isNoteRead(n.id);
        return (
          '<a class="mini-item" href="#/note/' +
          encodeURIComponent(n.id) +
          '">' +
          '<span class="mini-icon">' +
          MD.icon(n.kind === "problem-doc" ? "sparkles" : "notes", 17) +
          "</span>" +
          '<span class="mini-body"><span class="mini-title">' +
          MD.markdown.renderTitle(n.title) +
          '</span><span class="mini-meta">' +
          ui.courseChip(n.course) +
          "<span>" +
          (n.kind === "problem-doc" ? "专题题解" : "章节笔记") +
          "</span><span>约 " +
          U.formatNumber(n.wordCount || 0) +
          " 字</span>" +
          (read ? '<span class="mini-read">已读</span>' : "") +
          "</span></span>" +
          '<span class="mini-arrow">' +
          MD.icon("chevron-right", 16) +
          "</span></a>"
        );
      })
      .join("");

    var wrongList = store.mistakes();
    var recentProblems = [];
    var problemListLabel = "推荐题目";
    if (wrongList.length) {
      problemListLabel = "错题回看";
      recentProblems = wrongList.slice(0, 3).map(function (m) {
        return { problem: m.problem, record: m.record };
      });
    } else {
      var practiced = data.problems
        .map(function (p) {
          var rec = store.getProblemRecord(p.id);
          return rec ? { problem: p, record: rec } : null;
        })
        .filter(Boolean)
        .sort(function (a, b) {
          return String(b.record.lastAt || "").localeCompare(String(a.record.lastAt || ""));
        });
      if (practiced.length) {
        problemListLabel = "最近练习";
        recentProblems = practiced.slice(0, 3);
      } else {
        problemListLabel = "推荐题目";
        recentProblems = data.problems.slice(0, 3).map(function (p) {
          return { problem: p, record: null };
        });
      }
    }
    var problemItems = recentProblems
      .map(function (item) {
        var p = item.problem;
        var metaBits = [ui.courseChip(p.course), ui.difficultyChip(p.difficulty)];
        if (item.record) {
          metaBits.push('<span class="mini-time">' + esc(U.relativeTime(item.record.lastAt) || "") + "</span>");
        } else {
          metaBits.push("<span>" + esc(p.chapter || p.type || "") + "</span>");
        }
        return (
          '<a class="mini-item" href="#/problem/' +
          encodeURIComponent(p.id) +
          '">' +
          '<span class="mini-icon">' +
          MD.icon("problems", 17) +
          "</span>" +
          '<span class="mini-body"><span class="mini-title">' +
          MD.markdown.renderTitle(p.title || "未命名题目") +
          '</span><span class="mini-meta">' +
          metaBits.join("") +
          "</span></span>" +
          '<span class="mini-arrow">' +
          MD.icon("chevron-right", 16) +
          "</span></a>"
        );
      })
      .join("");
    var problemEmpty = ui.emptyState({
      icon: "problems",
      title: "题库还没收录题目",
      text: "把结构化题目 JSON 放到 <code>data/problems/</code>，再运行 <code>node scripts/build.mjs</code> 即可。现在可以先去读笔记或专题题解。",
      actions: '<a class="btn btn-sm" href="#/notes">去看笔记</a><a class="btn btn-sm btn-ghost" href="#/settings">构建说明</a>',
    });

    var continueSection =
      '<section class="section">' +
      '<div class="section-head"><div><p class="eyebrow">CONTINUE</p><h2>继续学习</h2></div><p class="section-sub">' +
      (recommended ? "还没有阅读记录，先推荐几篇" : "接着上次的进度往下走") +
      "</p></div>" +
      '<div class="continue-grid">' +
      '<div class="continue-card"><div class="continue-head"><h3>' +
      MD.icon("book-open", 17) +
      (recommended ? "推荐笔记" : "最近读过的笔记") +
      '</h3><a class="link-more" href="#/notes">全部笔记 ' +
      MD.icon("arrow-right", 13) +
      "</a></div>" +
      (noteItems ||
        ui.emptyState({
          icon: "notes",
          title: "还没有笔记",
          text: "笔记目录为空。确认 <code>courses.json</code> 的 <code>notesDir</code> 指向含 Markdown 的目录后重新构建。",
        })) +
      "</div>" +
      '<div class="continue-card"><div class="continue-head"><h3>' +
      MD.icon("target", 17) +
      problemListLabel +
      '</h3><a class="link-more" href="#/problems">全部题目 ' +
      MD.icon("arrow-right", 13) +
      "</a></div>" +
      (problemItems || problemEmpty) +
      "</div>" +
      "</div></section>";

    // 资料库入口（有资料时出现）
    var papersBanner = "";
    if (data.papers && data.papers.length) {
      var schoolSet = {};
      data.papers.forEach(function (p) {
        if (p.school) schoolSet[p.school] = true;
      });
      var schoolCount = Object.keys(schoolSet).length;
      var schoolPreview = Object.keys(schoolSet).slice(0, 4).join(" · ");
      var info = data.papersInfo || {};
      papersBanner =
        '<section class="section"><div class="archive-banner papers-banner">' +
        '<div class="archive-banner-icon">' +
        MD.icon("library", 24) +
        "</div>" +
        '<div class="archive-banner-body"><h3>资料库 · 真题与讲义</h3><p>已收录 ' +
        data.papers.length +
        " 份公开资料" +
        (schoolCount ? "（" + schoolCount + " 所学校 / 来源：" + esc(schoolPreview) + (schoolCount > 4 ? " 等" : "") + "）" : "") +
        "，文件已随站点复制，离线也能打开" +
        (info.bytesCopied ? "（约 " + Math.round(info.bytesCopied / 1024 / 1024) + " MB）" : "") +
        "。</p></div>" +
        '<div class="archive-banner-actions"><a class="btn btn-primary" href="#/papers">' +
        MD.icon("library", 15) +
        "浏览资料库 " +
        MD.icon("arrow-right", 13) +
        "</a></div></div></section>";
    }

    // 归档入口
    var archive = data.archive || { available: false, entries: [] };
    var archiveCard;
    if (archive.available) {
      archiveCard =
    '<section class="section"><div class="archive-banner">' +
        '<div class="archive-banner-icon">' +
        MD.icon("archive", 24) +
        "</div>" +
    '<div class="archive-banner-body"><h3>本次长对话 · 上下文记录</h3><p>' +
    (archive.entries.length ? "已收录本次长对话（1 条记录），用于保持复习上下文" : "记录文件已就绪") +
        "，随时回看之前的复习问答。</p></div>" +
        '<div class="archive-banner-actions"><a class="btn btn-primary" href="' +
        esc(archive.entry || "archive/index.html") +
        '" target="_blank" rel="noopener">' +
        MD.icon("external", 15) +
      "打开本次对话</a>" +
      (archive.entry && archive.entry !== "archive/index.html" ? "" : '<a class="btn btn-ghost" href="#/archive">说明</a>') +
        "</div></div></section>";
    } else {
      archiveCard =
        '<section class="section"><div class="archive-banner is-empty">' +
        '<div class="archive-banner-icon">' +
        MD.icon("archive", 24) +
        "</div>" +
    '<div class="archive-banner-body"><h3>本次长对话 · 上下文记录</h3><p>记录尚未生成。运行 <code>node tools/export-sessions.mjs</code> 后重新构建，这里会出现对话入口。</p></div>' +
        '<div class="archive-banner-actions"><a class="btn btn-ghost" href="#/archive">查看说明 ' +
        MD.icon("arrow-right", 13) +
        "</a></div></div></section>";
    }

    root.innerHTML = hero + metrics + coursesSection + continueSection + papersBanner + archiveCard;
    return null;
  };

  function metricTile(href, iconName, label, value, unit, sub, urgent) {
    var U = window.MD.util;
    return (
      '<a class="metric' +
      (urgent ? " is-urgent" : "") +
      '" href="' +
      href +
      '">' +
      '<span class="metric-icon">' +
      window.MD.icon(iconName, 19) +
      "</span>" +
      '<span class="metric-body"><span class="metric-label">' +
      label +
      '</span><span class="metric-value">' +
      value +
      '<span class="metric-unit">' +
      unit +
      '</span></span><span class="metric-sub">' +
      sub +
      "</span></span>" +
      '<span class="metric-arrow">' +
      window.MD.icon("chevron-right", 16) +
      "</span></a>"
    );
  }
})();
