/* 拾级 · 数学复习台 — 错题本（标记为“不会”的题、移出、已掌握、按课程筛选） */
(function () {
  "use strict";
  var MD = window.MD;
  MD.views = MD.views || {};

  MD.views.mistakes = function (root, ctx) {
    var data = MD.data;
    var store = MD.store;
    var ui = MD.ui;
    var U = MD.util;
    var esc = U.escapeHtml;
    var courseFilter = "";

    root.innerHTML =
      '<section class="page mistakes-page">' +
      ui.pageHead({
        eyebrow: "MISTAKES",
        title: "错题本",
        sub: "刷题或看题时标记为“不会”的题会自动收进这里；弄懂后点“已掌握”或“移出”即可。",
        actions:
          '<a class="btn btn-primary" id="mistakes-practice" href="#/practice?mode=unknown">' +
          MD.icon("practice", 16) +
          '<span id="mistakes-practice-label">开始错题练习</span></a>' +
          '<button type="button" class="btn btn-ghost" id="mistakes-clear" data-action="clear-mistakes">' +
          MD.icon("trash", 16) +
          "清空错题本</button>",
      }) +
      '<div id="mistakes-body"></div>' +
      "</section>";

    var bodyEl = root.querySelector("#mistakes-body");
    var practiceLink = root.querySelector("#mistakes-practice");
    var practiceLabel = root.querySelector("#mistakes-practice-label");
    var clearBtn = root.querySelector("#mistakes-clear");

    function mistakesByCourse() {
      var all = store.mistakes();
      if (!courseFilter) return all;
      return all.filter(function (m) {
        return m.problem.course === courseFilter;
      });
    }

    function renderBody() {
      var all = store.mistakes();
      var stats = store.stats();
      var list = mistakesByCourse();
      var wrongMarks = 0;
      data.problems.forEach(function (p) {
        var rec = store.getProblemRecord(p.id);
        if (rec) wrongMarks += rec.wrongCount || 0;
      });

      practiceLink.setAttribute("href", courseFilter ? "#/practice?mode=unknown&course=" + encodeURIComponent(courseFilter) : "#/practice?mode=unknown");
      if (!all.length) {
        practiceLink.classList.add("is-disabled");
        practiceLink.setAttribute("aria-disabled", "true");
        practiceLabel.textContent = "开始错题练习";
      } else {
        practiceLink.classList.remove("is-disabled");
        practiceLink.removeAttribute("aria-disabled");
        practiceLabel.textContent = "开始错题练习（" + (courseFilter ? list.length : all.length) + "）";
      }
      clearBtn.disabled = all.length === 0;
      clearBtn.classList.toggle("is-disabled", all.length === 0);

      var pills =
        '<div class="pill-row" role="tablist" aria-label="按课程筛选错题">' +
        '<button type="button" class="pill' +
        (courseFilter === "" ? " is-active" : "") +
        '" data-mistake-course="" role="tab" aria-selected="' +
        (courseFilter === "" ? "true" : "false") +
        '">全部<span class="pill-count">' +
        all.length +
        "</span></button>" +
        data.courses
          .map(function (c) {
            var cnt = all.filter(function (m) { return m.problem.course === c.id; }).length;
            return (
              '<button type="button" class="pill' +
              (courseFilter === c.id ? " is-active" : "") +
              '" data-mistake-course="' +
              esc(c.id) +
              '" role="tab" aria-selected="' +
              (courseFilter === c.id ? "true" : "false") +
              '"><span class="dot" style="--c:' +
              esc(c.color || "#2563eb") +
              '"></span>' +
              esc(c.shortTitle || c.title) +
              '<span class="pill-count">' +
              cnt +
              "</span></button>"
            );
          })
          .join("") +
        "</div>";

      var summary =
        '<div class="mistake-stats">' +
        '<div class="mini-stat is-urgent"><span class="mini-stat-icon">' + MD.icon("mistakes", 18) + '</span><span class="mini-stat-body"><span class="mini-stat-num">' +
        all.length +
        '</span><span class="mini-stat-label">待复习错题</span></span></div>' +
        '<div class="mini-stat"><span class="mini-stat-icon">' + MD.icon("check", 18) + '</span><span class="mini-stat-body"><span class="mini-stat-num">' +
        stats.known +
        '</span><span class="mini-stat-label">已掌握题目</span></span></div>' +
        '<div class="mini-stat"><span class="mini-stat-icon">' + MD.icon("bookmark", 18) + '</span><span class="mini-stat-body"><span class="mini-stat-num">' +
        wrongMarks +
        '</span><span class="mini-stat-label">累计标记“不会”次数</span></span></div>' +
        '<div class="mini-stat"><span class="mini-stat-icon">' + MD.icon("target", 18) + '</span><span class="mini-stat-body"><span class="mini-stat-num">' +
        stats.practice.answered +
        '</span><span class="mini-stat-label">累计刷题作答</span></span></div>' +
        "</div>";

      if (!data.problems.length) {
        bodyEl.innerHTML =
          summary +
          ui.emptyState({
            icon: "problems",
            title: "题库还没有题目",
            text: "错题本依赖结构化题库。把题目 JSON 放入 <code>data/problems/</code> 并重新构建后，标记“不会”的题会收进这里。",
            actions: '<a class="btn btn-sm" href="#/notes">先读笔记</a><a class="btn btn-sm btn-ghost" href="#/settings">构建说明</a>',
          });
        return;
      }

      if (!all.length) {
        bodyEl.innerHTML =
          summary +
          ui.emptyState({
            icon: "sparkles",
            title: "错题本是空的",
            text: "刷题时点“不会”，或在题库里把题加入错题本，它们就会出现在这里；重新弄懂后标记“已掌握”即可移出。",
            actions: '<a class="btn btn-primary btn-sm" href="#/practice">' + MD.icon("practice", 15) + "随机刷一题</a><a class=\"btn btn-ghost btn-sm\" href=\"#/problems\">去题库挑题</a>",
          });
        return;
      }

      var listHtml =
        '<div class="mistake-toolbar"><div class="list-count">' +
        MD.icon("list", 15) +
        "<span>共 <strong>" +
        list.length +
        "</strong> 道错题" +
        (courseFilter ? "（" + esc(data.courseShort(courseFilter)) + "）" : "") +
        "，按最近答错时间排序</span></div>" +
        pills +
        '<div class="mistake-tip">' +
        MD.icon("info", 14) +
        " 点开卡片查看题面、答案与解析；重做后若已掌握，点“已掌握”会移出错题本。</div></div>";

      if (!list.length) {
        listHtml += ui.emptyState({
          icon: "search",
          title: "这门课没有错题",
          text: "当前筛选的课程下没有错题记录。",
          actions: '<button type="button" class="btn btn-sm" data-action="reset-mistake-filter">查看全部错题</button>',
        });
      } else {
        listHtml += '<div class="problem-list" id="mistake-list">' +
          list
            .map(function (m) {
              return ui.problemCardHtml(m.problem, { context: "mistakes", record: m.record });
            })
            .join("") +
          "</div>";
      }
      bodyEl.innerHTML = summary + listHtml;
      var listEl = bodyEl.querySelector("#mistake-list");
      if (listEl) {
        ui.mountProblemList(listEl, {
          context: "mistakes",
          onChanged: function () {
            renderBody();
          },
        });
      }
    }

    root.addEventListener("click", function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      var pill = t.closest("[data-mistake-course]");
      if (pill) {
        courseFilter = pill.getAttribute("data-mistake-course") || "";
        renderBody();
        return;
      }
      var reset = t.closest('[data-action="reset-mistake-filter"]');
      if (reset) {
        courseFilter = "";
        renderBody();
        return;
      }
      var clear = t.closest('[data-action="clear-mistakes"]');
      if (clear) {
        var all = store.mistakes();
        if (!all.length) return;
        ui.confirm({
          title: "清空错题本？",
          message:
            "将移除 <strong>" +
            all.length +
            "</strong> 道待复习错题（“已掌握”的记录与练习统计会保留）。<br>此操作无法撤销，建议先在“设置”里导出进度备份。",
          confirmText: "清空错题本",
          cancelText: "再想想",
          danger: true,
        }).then(function (ok) {
          if (!ok) return;
          var removed = store.clearAllMistakes();
          ui.toast("已清空错题本（" + removed + " 道）", "success");
          renderBody();
        });
      }
    });

    renderBody();
    return null;
  };
})();
