/* 拾级 · 数学复习台 — 设置（主题 / 字号 / 考试日期 / 进度导入导出 / 快捷键 / 离线维护） */
(function () {
  "use strict";
  var MD = window.MD;
  MD.views = MD.views || {};

  MD.views.settings = function (root, ctx) {
    var data = MD.data;
    var store = MD.store;
    var ui = MD.ui;
    var U = MD.util;
    var esc = U.escapeHtml;
    var meta = data.meta || {};
    var counts = meta.counts || {};
    var vendor = meta.vendor || {};

    function themeSegHtml() {
      var current = store.getSettings().theme;
      var opts = [
        { value: "light", label: "浅色", icon: "sun" },
        { value: "dark", label: "深色", icon: "moon" },
        { value: "system", label: "跟随系统", icon: "monitor" },
      ];
      return opts
        .map(function (o) {
          return (
            '<button type="button" class="seg-btn' +
            (current === o.value ? " is-active" : "") +
            '" data-theme-set="' +
            o.value +
            '" aria-pressed="' +
            (current === o.value ? "true" : "false") +
            '">' +
            MD.icon(o.icon, 15) +
            esc(o.label) +
            "</button>"
          );
        })
        .join("");
    }

    function fontSizeSegHtml() {
      var current = store.getSettings().fontSize || "md";
      var opts = [
        { value: "sm", label: "小" },
        { value: "md", label: "标准" },
        { value: "lg", label: "大" },
      ];
      return opts
        .map(function (o) {
          return (
            '<button type="button" class="seg-btn' +
            (current === o.value ? " is-active" : "") +
            '" data-font-set="' +
            o.value +
            '" aria-pressed="' +
            (current === o.value ? "true" : "false") +
            '">' +
            esc(o.label) +
            "</button>"
          );
        })
        .join("");
    }

    function examStateHtml(course) {
      var info = ui.examInfo(course);
      var bits = [];
      if (info.state === "upcoming") {
        bits.push("距考试还有 <strong>" + info.days + " 天</strong>（" + esc(info.dateText) + "）");
      } else if (info.state === "today") {
        bits.push("<strong>今天考试</strong>（" + esc(info.dateText) + "）");
      } else if (info.state === "past") {
        bits.push("已结束 " + info.pastDays + " 天（" + esc(info.dateText) + "）");
      } else {
        bits.push("未设置考试日期 · 首页显示“待确认”");
      }
      if (info.isOverride) bits.push("自定义日期（默认 " + esc(info.defaultDate || "未设置") + "）");
      else if (info.defaultDate) bits.push("来自 courses.json 默认日期");
      return bits.join(" · ");
    }

    function examRowHtml(course) {
      var info = ui.examInfo(course);
      var override = store.getSettings().examOverrides[course.id] || "";
      return (
        '<div class="exam-row" data-exam-row="' +
        esc(course.id) +
        '">' +
        '<div class="exam-row-main">' +
        '<div class="exam-row-title">' +
        ui.courseChip(course.id) +
        "<strong>" +
        esc(course.title) +
        "</strong></div>" +
        '<p class="exam-row-sub">' +
        esc(course.examTime || "考试时间以教务 / 任课教师通知为准") +
        (course.examDate ? " · 默认日期 " + esc(course.examDate) : " · 尚未设置默认日期") +
        "</p>" +
        "</div>" +
        '<div class="exam-row-control">' +
        '<input type="date" class="input" data-exam-course="' +
        esc(course.id) +
        '" value="' +
        esc(override || course.examDate || "") +
        '" aria-label="' +
        esc(course.title) +
        '考试日期" />' +
        '<div class="exam-row-state" data-exam-info="' +
        esc(course.id) +
        '">' +
        examStateHtml(course) +
        "</div>" +
        "</div>" +
        '<button type="button" class="btn btn-sm btn-ghost" data-action="reset-exam" data-course="' +
        esc(course.id) +
        '"' +
        (override ? "" : " disabled") +
        ">恢复默认</button>" +
        "</div>"
      );
    }

    function progressInfoHtml() {
      var stats = store.stats();
      var info = store.storageInfo();
      var lastSaved = info.updatedAt ? U.relativeTime(info.updatedAt) : "尚未保存";
      var storageLine = info.available
        ? "本地存储可用 · 键名 <code>" +
          esc(info.key) +
          "</code> · 约 " +
          (info.bytes < 1024 ? info.bytes + " B" : (info.bytes / 1024).toFixed(1) + " KB") +
          " · 题目记录 " +
          info.records.problems +
          " 条 / 笔记记录 " +
          info.records.notes +
          " 条"
        : "本地存储不可用：学习记录只在本次打开期间有效，请使用“导出进度 JSON”手动保存。";
      return (
        '<div class="progress-stats">' +
        miniStat("book", "已读资料", stats.readDocs, "/ " + stats.docsTotal + " 篇") +
        miniStat("check", "已掌握", stats.known, "/ " + stats.problemsTotal + " 题") +
        miniStat("mistakes", "错题待复习", stats.unknown, "题", stats.unknown > 0) +
        miniStat("target", "累计答题", stats.practice.answered, stats.practice.answered ? "次 · 正确率 " + stats.practice.accuracy + "%" : "次") +
        "</div>" +
        '<div class="progress-meta ' +
        (info.available ? "" : "is-warn") +
        '">' +
        MD.icon(info.available ? "info" : "alert", 15) +
        '<span>' +
        storageLine +
        " · 最近保存：" +
        esc(lastSaved) +
        "</span></div>"
      );
    }

    function miniStat(iconName, label, value, unit, urgent) {
      return (
        '<div class="mini-stat' +
        (urgent ? " is-urgent" : "") +
        '"><span class="mini-stat-icon">' +
        MD.icon(iconName, 18) +
        '</span><span class="mini-stat-body"><span class="mini-stat-num">' +
        U.formatNumber(value) +
        '</span><span class="mini-stat-label">' +
        esc(label) +
        " " +
        esc(unit) +
        "</span></span></div>"
      );
    }

    function buildInfoHtml() {
      var warnings = Array.isArray(meta.warnings) ? meta.warnings : [];
      var archive = data.archive || {};
      var warnHtml = warnings.length
        ? '<details class="build-warnings"><summary>' +
          MD.icon("alert", 14) +
          " 构建警告 " +
          warnings.length +
          " 条</summary><ul>" +
          warnings
            .map(function (w) {
              return "<li>" + esc(w) + "</li>";
            })
            .join("") +
          "</ul></details>"
        : '<p class="muted small">本次构建没有校验警告。</p>';
      return (
        '<div class="build-grid">' +
        "<div><span class=\"foot-label\">构建时间</span><span>" +
        esc(U.formatDateTime(data.generatedAt) || "—") +
        "</span></div>" +
        '<div><span class="foot-label">平台版本</span><span>v' +
        esc(data.appVersion || "—") +
        "</span></div>" +
        '<div><span class="foot-label">内容规模</span><span>课程 ' +
        (counts.courses != null ? counts.courses : data.courses.length) +
        " · 笔记 " +
        (counts.notes != null ? counts.notes : 0) +
        " · 专题题解 " +
        (counts.problemDocs != null ? counts.problemDocs : 0) +
        " · 题目 " +
        (counts.problems != null ? counts.problems : data.problems.length) +
        "</span></div>" +
        '<div><span class="foot-label">对话归档</span><span>' +
        (archive.available ? "已收录 " + (archive.entries || []).length + " 条索引" : "尚未生成") +
        "</span></div>" +
        '<div><span class="foot-label">资料库</span><span>' +
        (data.papers && data.papers.length
          ? (data.papersInfo && data.papersInfo.filesCopied
              ? "已收录 " + data.papers.length + " 份资料 / 复制 " + data.papersInfo.filesCopied + " 个文件"
              : "已收录 " + data.papers.length + " 份资料（索引）")
          : "尚未生成") +
        "</span></div>" +
        '<div><span class="foot-label">离线依赖</span><span>marked ' +
        esc(vendor.marked || "—") +
        " · KaTeX " +
        esc(vendor.katex || "—") +
        "（已内置于 <code>site/vendor/</code>，不联网）</span></div>" +
        "</div>" +
        warnHtml
      );
    }

    root.innerHTML =
      '<section class="page settings-page">' +
      ui.pageHead({
        eyebrow: "SETTINGS",
        title: "设置",
        sub: "外观、考试日期、学习进度与离线维护说明。所有设置与学习记录只保存在本机浏览器，不会上传。",
      }) +
      '<div class="settings-list">' +
      // 外观
      '<section class="card settings-card">' +
      '<div class="settings-card-head"><div><p class="eyebrow">APPEARANCE</p><h2>' +
      MD.icon("sun", 19) +
      " 外观</h2></div><p class=\"settings-desc\">深浅色主题与阅读字号；主题也可用右上角按钮快速切换。</p></div>" +
      '<div class="setting-row"><div class="setting-label"><h3>主题</h3><p>“跟随系统”会随操作系统的浅色 / 深色自动切换。</p></div><div class="seg" id="theme-seg" role="group" aria-label="主题">' +
      themeSegHtml() +
      "</div></div>" +
      '<div class="setting-row"><div class="setting-label"><h3>阅读字号</h3><p>影响笔记、题面、答案与解析的正文字号。</p></div><div class="seg" id="font-seg" role="group" aria-label="阅读字号">' +
      fontSizeSegHtml() +
      "</div></div>" +
      '<div class="font-preview"><p class="preview-label">' +
      MD.icon("eye", 13) +
      ' 字号预览</p><div class="md-body">' +
      MD.markdown.render(
        "设函数 $f(x)$ 在闭区间 $[a,b]$ 上连续，在开区间 $(a,b)$ 内可导，则存在 $\\xi\\in(a,b)$，使 $f'(\\xi)=\\dfrac{f(b)-f(a)}{b-a}$。复习时先把条件写清楚，再动笔计算。"
      ).html +
      "</div></div>" +
      "</section>" +
      // 考试日期
      '<section class="card settings-card">' +
      '<div class="settings-card-head"><div><p class="eyebrow">COUNTDOWN</p><h2>' +
      MD.icon("calendar", 19) +
      " 考试倒计时</h2></div><p class=\"settings-desc\">默认日期来自 <code>data/courses.json</code>；在这里修改会保存为本机覆盖，不影响源文件。</p></div>" +
      '<div class="exam-list">' +
      data.courses.map(examRowHtml).join("") +
      "</div>" +
      '<div class="notice notice-info">' +
      MD.icon("info", 15) +
      " 考试时间、考场与范围请以教务系统及任课教师通知为准；到期后首页会显示“已结束”，可在此重新设置。</div>" +
      "</section>" +
      // 学习进度
      '<section class="card settings-card">' +
      '<div class="settings-card-head"><div><p class="eyebrow">PROGRESS</p><h2>' +
      MD.icon("target", 19) +
      " 学习进度</h2></div><p class=\"settings-desc\">学习记录保存在本机浏览器（localStorage）；清理浏览器数据、换浏览器或换设备前请先导出。</p></div>" +
      '<div id="progress-info">' +
      progressInfoHtml() +
      "</div>" +
      '<div class="progress-actions">' +
      '<button type="button" class="btn btn-primary" data-action="export-progress">' +
      MD.icon("download", 16) +
      "导出进度 JSON</button>" +
      '<button type="button" class="btn btn-soft" data-action="import-progress">' +
      MD.icon("upload", 16) +
      "导入进度…</button>" +
      '<button type="button" class="btn btn-ghost btn-danger-text" data-action="reset-progress">' +
      MD.icon("trash", 16) +
      "清空学习记录</button>" +
      '<input type="file" id="import-file" accept=".json,application/json" hidden />' +
      "</div>" +
      '<p class="settings-note">' +
      MD.icon("info", 14) +
      " 导出文件包含已读资料、已掌握 / 错题记录、练习统计与主题、考试日期等设置。<strong>合并导入</strong>会保留本机记录、同一道题以较新一次标记为准；<strong>覆盖导入</strong>以文件为准替换学习记录。导入不会改动任何笔记或题库源文件。</p>" +
      "</section>" +
      // 快捷键
      '<section class="card settings-card">' +
      '<div class="settings-card-head"><div><p class="eyebrow">SHORTCUTS</p><h2>' +
      MD.icon("compass", 19) +
      " 快捷键与小技巧</h2></div><p class=\"settings-desc\">刷题页与题目独立页支持键盘操作；输入框聚焦或弹窗打开时不会触发。</p></div>" +
      '<div class="shortcut-grid">' +
      '<div><h3>刷题页</h3><ul class="shortcut-list">' +
      shortcut("A", "显示 / 隐藏答案") +
      shortcut("S", "显示 / 隐藏解析") +
      shortcut("1", "标记“会”") +
      shortcut("2", "标记“不会”（自动展开解析并进入错题本）") +
      shortcut("← / →", "上一题 / 下一题") +
      shortcut("R", "换一题（同范围内随机）") +
      shortcut("Esc", "收起“调整范围”面板") +
      "</ul></div>" +
      '<div><h3>题目独立页与列表</h3><ul class="shortcut-list">' +
      shortcut("A / S", "独立页：显示 / 隐藏答案与解析") +
      shortcut("1 / 2", "独立页：标记会 / 不会") +
      shortcut("点击卡片", "题库、错题本中展开题面与答案") +
      shortcut("Esc", "搜索框：清空关键词；弹窗：关闭") +
      "</ul></div>" +
      "</div>" +
      "</section>" +
      // 离线与维护
      '<section class="card settings-card">' +
      '<div class="settings-card-head"><div><p class="eyebrow">OFFLINE & MAINTENANCE</p><h2>' +
      MD.icon("folder", 19) +
      " 离线使用与维护</h2></div><p class=\"settings-desc\">平台是完全离线的静态站点：所有页面、渲染库与数学字体都在本地，不请求任何外部网络资源。</p></div>" +
      '<div class="offline-grid">' +
      '<div class="offline-block"><h3>' +
      MD.icon("compass", 15) +
      " 打开与启动</h3><ul class=\"offline-list\">" +
      "<li>直接双击 <code>site/index.html</code>（file:// 即可使用），或双击平台根目录的 <code>start.cmd</code> / <code>start.ps1</code>。</li>" +
      "<li>可选本地 HTTP：<code>node scripts/serve.mjs --open</code>（默认 <code>http://127.0.0.1:8080/</code>）。</li>" +
      "<li>整个站点可拷贝/移动到任意位置使用；内部链接全部为相对路径。</li>" +
      "</ul></div>" +
      '<div class="offline-block"><h3>' +
      MD.icon("refresh", 15) +
      " 更新内容与重建</h3><ul class=\"offline-list\">" +
      "<li>内容源是真相源：笔记 <code>../&lt;课程&gt;-review/notes/*.md</code>、专题题解 <code>../&lt;课程&gt;-review/problems/*.md</code>、结构化题库 <code>data/problems/*.json</code>、课程元数据 <code>data/courses.json</code>、归档 <code>archive/</code>、资料库 <code>data/papers-index.json</code> + <code>papers/</code>。</li>" +
      "<li>改完内容后重建：<code>node scripts/build.mjs</code>（在平台根目录运行）；构建会校验题目、合并去重并重新生成 <code>site/</code>。</li>" +
      "<li>资料库：索引里的 <code>path</code> 形如 <code>papers/…</code>；文件会原样复制到 <code>site/papers/</code>，索引指向不存在的文件时构建会给出警告并跳过该条。</li>" +
      "<li>只想校验不放过问题：<code>node scripts/build.mjs --strict</code>。构建报告见 <code>site/build-report.json</code>。</li>" +
      "</ul></div>" +
      '<div class="offline-block"><h3>' +
      MD.icon("link", 15) +
      " 依赖与离线说明</h3><ul class=\"offline-list\">" +
      "<li>Markdown 渲染：<strong>marked " +
      esc(vendor.marked || "—") +
      "</strong>；公式渲染：<strong>KaTeX " +
      esc(vendor.katex || "—") +
      "</strong>，字体与脚本均位于 <code>site/vendor/</code>。</li>" +
      "<li>升级依赖：<code>cd scripts &amp;&amp; npm install &amp;&amp; node sync-vendor.mjs</code>，再回到平台根目录重新构建。构建与运行都不需要联网，也不需要 <code>node_modules</code>。</li>" +
      "<li>安全：内容按纯 Markdown + LaTeX 渲染，原始 HTML 会被转义；不支持外链图片（离线占位）；公式错误会局部提示而不影响整页。</li>" +
      "</ul></div>" +
      '<div class="offline-block"><h3>' +
      MD.icon("info", 15) +
      " 构建信息</h3>" +
      buildInfoHtml() +
      "</div>" +
      "</div>" +
      '<div class="notice notice-info">' +
      MD.icon("info", 15) +
      " 声明：这是个人复习工具，非学校官方平台；题目来源与校验状态以每题 <code>source</code> / <code>verified</code> 字段为准，考试日期与范围以教务和任课教师通知为准。" +
      "</div>" +
      "</section>" +
      "</div>" +
      "</section>";

    var progressInfoEl = root.querySelector("#progress-info");
    var fileInput = root.querySelector("#import-file");

    function shortcut(k, text) {
      var keys = k.split(" / ").map(function (x) {
        return "<kbd>" + esc(x) + "</kbd>";
      });
      return "<li>" + keys.join("<span class=\"kbd-sep\">/</span>") + "<span>" + esc(text) + "</span></li>";
    }

    function syncAppearance() {
      var theme = store.getSettings().theme;
      var font = store.getSettings().fontSize || "md";
      Array.prototype.forEach.call(root.querySelectorAll("[data-theme-set]"), function (btn) {
        var active = btn.getAttribute("data-theme-set") === theme;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", active ? "true" : "false");
      });
      Array.prototype.forEach.call(root.querySelectorAll("[data-font-set]"), function (btn) {
        var active = btn.getAttribute("data-font-set") === font;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", active ? "true" : "false");
      });
    }

    function refreshExamRow(courseId) {
      var course = data.courseById.get(courseId);
      if (!course) return;
      var row = root.querySelector('[data-exam-row="' + courseId + '"]');
      if (!row) return;
      var override = store.getSettings().examOverrides[courseId] || "";
      var infoEl = row.querySelector('[data-exam-info="' + courseId + '"]');
      if (infoEl) infoEl.innerHTML = examStateHtml(course);
      var input = row.querySelector("[data-exam-course]");
      if (input) input.value = override || course.examDate || "";
      var resetBtn = row.querySelector('[data-action="reset-exam"]');
      if (resetBtn) resetBtn.disabled = !override;
    }

    function refreshAllExamRows() {
      data.courses.forEach(function (c) {
        refreshExamRow(c.id);
      });
    }

    function renderProgress() {
      if (progressInfoEl) progressInfoEl.innerHTML = progressInfoHtml();
    }

    function refreshAll() {
      ui.applyTheme(store.getSettings().theme, { persist: false });
      ui.applyFontSize(store.getSettings().fontSize || "md", { persist: false });
      syncAppearance();
      refreshAllExamRows();
      renderProgress();
    }

    function handleExport() {
      var payload = store.exportData();
      var d = new Date();
      var stamp = "" + d.getFullYear() + U.pad2(d.getMonth() + 1) + U.pad2(d.getDate()) + "-" + U.pad2(d.getHours()) + U.pad2(d.getMinutes());
      var filename = "math-study-progress-" + stamp + ".json";
      U.downloadText(filename, JSON.stringify(payload, null, 2) + "\n", "application/json");
      ui.toast("已导出进度文件：" + filename, "success", 3200);
    }

    function handleImportFile(file) {
      if (!file) return;
      U.readFileAsText(file)
        .then(function (text) {
          var parsed = store.parseImport(text);
          if (!parsed.ok) {
            ui.openModal({
              title: "导入失败",
              body: '<div class="modal-text">' + MD.icon("alert", 16) + " " + esc(parsed.error || "文件无法识别。") + "</div>",
              actions: [{ label: "知道了", value: null, kind: "primary" }],
            });
            return;
          }
          var s = parsed.summary;
          var rows = [
            ["文件导出时间", s.exportedAt ? U.formatDateTime(s.exportedAt) : "未注明"],
            ["数据构建时间", s.dataGeneratedAt ? U.formatDateTime(s.dataGeneratedAt) : "未注明"],
            ["题目记录", s.problems + " 条" + (s.problems ? "（当前题库可匹配 " + s.matchedProblems + " 条）" : "")],
            ["笔记记录", s.notes + " 条" + (s.notes ? "（当前可匹配 " + s.matchedNotes + " 条）" : "")],
            [
              "练习统计",
              "已答 " + s.practice.answered + " 次 · 会 " + s.practice.known + " · 不会 " + s.practice.wrong + " · " + s.practice.rounds + " 轮",
            ],
            [
              "设置项",
              s.hasSettings
                ? "含主题 / 字号 / 考试日期" + (Object.keys(s.settings.examOverrides || {}).length ? "（覆盖 " + Object.keys(s.settings.examOverrides).length + " 门课）" : "")
                : "文件不含设置项，将保留本机设置",
            ],
          ];
          var body =
            '<div class="import-summary">' +
            rows
              .map(function (r) {
                return '<div class="import-row"><span class="import-key">' + esc(r[0]) + '</span><span class="import-val">' + esc(r[1]) + "</span></div>";
              })
              .join("") +
            "</div>" +
            (parsed.warnings && parsed.warnings.length
              ? '<ul class="import-warnings">' +
                parsed.warnings
                  .map(function (w) {
                    return "<li>" + MD.icon("alert", 13) + " " + esc(w) + "</li>";
                  })
                  .join("") +
                "</ul>"
              : "") +
            '<div class="modal-hint">' +
            MD.icon("info", 14) +
            " <strong>合并导入</strong>：保留本机现有记录，同一道题取较新的一次标记，练习统计取较新的一方。<br><strong>覆盖导入</strong>：用文件中的学习记录替换本机记录（主题、字号、考试日期等设置若文件包含则一并覆盖）。<br>导入只影响本机浏览器中的学习进度，不会改动笔记或题库源文件。" +
            "</div>";
          ui.openModal({
            title: "导入学习进度",
            size: "lg",
            body: body,
            actions: [
              { label: "取消", value: null, kind: "ghost" },
              { label: "覆盖导入", value: "replace", kind: "default" },
              { label: "合并导入", value: "merge", kind: "primary" },
            ],
          }).then(function (mode) {
            if (!mode) return;
            var res = store.importProgress(parsed, mode);
            if (!res.ok) {
              ui.toast("导入失败：" + (res.error || "未知错误"), "error");
              return;
            }
            refreshAll();
            ui.toast(mode === "replace" ? "已覆盖导入学习进度" : "已合并导入学习进度", "success", 2800);
          });
        })
        .catch(function (err) {
          ui.toast("读取文件失败：" + (err && err.message ? err.message : String(err)), "error");
        })
        .then(function () {
          if (fileInput) fileInput.value = "";
        });
    }

    root.addEventListener("click", function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      var themeBtn = t.closest("[data-theme-set]");
      if (themeBtn) {
        var theme = themeBtn.getAttribute("data-theme-set");
        ui.applyTheme(theme, { persist: true });
        syncAppearance();
        ui.toast("主题已切换", "success", 1400);
        return;
      }
      var fontBtn = t.closest("[data-font-set]");
      if (fontBtn) {
        ui.applyFontSize(fontBtn.getAttribute("data-font-set"), { persist: true });
        syncAppearance();
        ui.toast("阅读字号已更新", "success", 1400);
        return;
      }
      var actionEl = t.closest("[data-action]");
      if (!actionEl) return;
      var action = actionEl.getAttribute("data-action");
      if (action === "reset-exam") {
        var courseId = actionEl.getAttribute("data-course") || "";
        var course = data.courseById.get(courseId);
        store.clearExamOverride(courseId);
        refreshExamRow(courseId);
        ui.toast(course && course.examDate ? "已恢复默认考试日期" : "已清除考试日期（显示待确认）", "info");
        return;
      }
      if (action === "export-progress") {
        handleExport();
        return;
      }
      if (action === "import-progress") {
        if (fileInput) fileInput.click();
        return;
      }
      if (action === "reset-progress") {
        var stats = store.stats();
        var records = Object.keys(store.getState().problems).length + Object.keys(store.getState().notes).length;
        ui.confirm({
          title: "清空学习记录？",
          message:
            "将清空已读资料（" +
            stats.readDocs +
            " 篇）、已掌握（" +
            stats.known +
            " 题）、错题本（" +
            stats.unknown +
            " 题）与练习统计，共 " +
            records +
            " 条记录。<br><strong>保留</strong>主题、阅读字号与考试日期设置。<br>此操作无法撤销，建议先导出备份。",
          confirmText: "清空学习记录",
          cancelText: "取消",
          danger: true,
        }).then(function (ok) {
          if (!ok) return;
          store.resetLearning();
          renderProgress();
          ui.toast("已清空学习记录（设置已保留）", "success");
        });
      }
    });

    root.addEventListener("change", function (ev) {
      var t = ev.target;
      if (!t) return;
      if (t.id === "import-file") {
        handleImportFile(t.files && t.files[0]);
        return;
      }
      var courseId = t.getAttribute && t.getAttribute("data-exam-course");
      if (courseId) {
        var course = data.courseById.get(courseId);
        if (!course) return;
        var value = t.value || "";
        var next = value && value !== course.examDate ? value : "";
        store.setExamOverride(courseId, next);
        refreshExamRow(courseId);
        if (value && next) ui.toast("已保存自定义考试日期", "success");
        else if (value && !next) ui.toast("与默认日期相同，已使用默认日期", "info");
        else if (course.examDate) ui.toast("已恢复默认考试日期", "info");
        else ui.toast("已清除考试日期（显示待确认）", "info");
      }
    });

    refreshAll();
    return null;
  };
})();
