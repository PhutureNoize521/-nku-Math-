/* 拾级 · 数学复习台 — 随机刷题（范围选择 / 会与不会 / 答案解析 / 快捷键 / 本轮小结） */
(function () {
  "use strict";
  var MD = window.MD;
  MD.views = MD.views || {};

  function diffLabel(d) {
    var meta = MD.data.DIFFICULTY_META[d];
    return meta ? meta.label : d;
  }

  MD.views.practice = function (root, ctx) {
    var data = MD.data;
    var store = MD.store;
    var ui = MD.ui;
    var U = MD.util;
    var esc = U.escapeHtml;

    var filters = data.filtersFromParams(ctx.params, true);
    var draft = Object.assign({}, filters);
    var session = null; // { queue, index, answers, reveals, filters, customIds, customLabel, startedAt }
    var showingSummary = false;
    var poolPanelOpen = false;
    var renderCache = new Map();
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function copyFilters(f) {
      return data.normalizeFilters(f);
    }

    function describeFilters(f) {
      var bits = [f.mode && f.mode !== "all" ? data.MODE_LABELS[f.mode] || f.mode : "全部题目"];
      if (f.course) bits.push(data.courseShort(f.course));
      if (f.chapter) bits.push(f.chapter === data.NONE_CHAPTER ? data.NONE_CHAPTER_LABEL : f.chapter);
      if (f.difficulty) bits.push(diffLabel(f.difficulty));
      if (f.type) bits.push(f.type);
      if (f.tag) bits.push("#" + f.tag);
      if (f.q) bits.push("“" + f.q + "”");
      return bits.join(" · ");
    }

    function syncUrl(f) {
      U.replaceHash(U.buildHash("/practice", data.practiceParams(f || filters)));
    }

    function rendered(problem, kind) {
      var key = problem.id + "|" + kind;
      if (renderCache.has(key)) return renderCache.get(key);
      var raw = kind === "stem" ? problem.stem : kind === "answer" ? problem.answer : problem.solution;
      var res = MD.markdown.render(raw || "");
      renderCache.set(key, res);
      return res;
    }

    root.innerHTML =
      '<section class="page practice-page">' +
      ui.pageHead({
        eyebrow: "PRACTICE",
        title: "随机刷题",
        sub: "按范围随机抽题，先自己动笔，再显示答案与解析；标记“不会”会自动进入错题本。",
        actions:
          '<button type="button" class="btn btn-soft" data-action="toggle-pool">' +
          MD.icon("filter", 16) +
          '<span id="pool-toggle-label">调整范围</span></button>' +
          '<a class="btn btn-ghost" href="#/problems">' +
          MD.icon("problems", 16) +
          "回题库</a>",
      }) +
      '<div class="pool-panel card" id="pool-panel" hidden></div>' +
      '<div class="pool-bar" id="pool-bar"></div>' +
      '<div class="practice-stage" id="practice-stage"></div>' +
      "</section>";

    var stageEl = root.querySelector("#practice-stage");
    var panelEl = root.querySelector("#pool-panel");
    var barEl = root.querySelector("#pool-bar");
    var toggleLabel = root.querySelector("#pool-toggle-label");

    function scrollToEl(el) {
      if (!el) return;
      var top = el.getBoundingClientRect().top + window.scrollY - 84;
      window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? "auto" : "smooth" });
    }

    function poolSizeFor(f) {
      return data.filterProblems(f).length;
    }

    function renderPoolBar() {
      var poolTotal;
      var desc;
      if (session) {
        poolTotal = session.queue.length;
        desc = session.customIds ? "本轮错题" + (session.customLabel ? "（" + session.customLabel + "）" : "") : describeFilters(session.filters);
      } else {
        poolTotal = poolSizeFor(filters);
        desc = describeFilters(filters);
      }
      barEl.innerHTML =
        '<span class="pool-bar-label">' +
        MD.icon("filter", 14) +
        " 当前范围</span>" +
        '<span class="pool-bar-desc">' +
        esc(desc) +
        "</span>" +
        '<span class="pool-bar-count">' +
        poolTotal +
        " 题</span>" +
        '<span class="pool-bar-tip">' +
        (session ? "第 " + (session.index + 1) + " / " + session.queue.length + " 题" : "尚未开始") +
        "</span>";
    }

    // ---------------------------------------------------------------------
    // 范围面板
    // ---------------------------------------------------------------------
    function renderPoolPanel() {
      var f = data.facets(draft.course);
      var count = data.filterProblems(draft).length;
      var modeButtons = data.PROBLEM_MODES.map(function (m) {
        return (
          '<button type="button" class="seg-btn' +
          (draft.mode === m ? " is-active" : "") +
          '" data-action="pool-mode" data-mode="' +
          m +
          '" aria-pressed="' +
          (draft.mode === m ? "true" : "false") +
          '">' +
          esc(data.MODE_LABELS[m] || m) +
          "</button>"
        );
      }).join("");
      var courseButtons =
        '<button type="button" class="pill' +
        (draft.course === "" ? " is-active" : "") +
        '" data-action="pool-course" data-course="" aria-pressed="' +
        (draft.course === "" ? "true" : "false") +
        '">全部' +
        '<span class="pill-count">' +
        data.problems.length +
        "</span></button>" +
        data.courses
          .map(function (c) {
            var cnt = c.problemCount != null ? c.problemCount : data.problems.filter(function (p) { return p.course === c.id; }).length;
            return (
              '<button type="button" class="pill' +
              (draft.course === c.id ? " is-active" : "") +
              '" data-action="pool-course" data-course="' +
              esc(c.id) +
              '" aria-pressed="' +
              (draft.course === c.id ? "true" : "false") +
              '"><span class="dot" style="--c:' +
              esc(c.color || "#2563eb") +
              '"></span>' +
              esc(c.shortTitle || c.title) +
              '<span class="pill-count">' +
              cnt +
              "</span></button>"
            );
          })
          .join("");
      function selectHtml(field, label, options, current, allLabel) {
        return (
          '<label class="field"><span class="field-label">' +
          label +
          '</span><select class="select" data-draft-field="' +
          field +
          '" aria-label="' +
          label +
          '"><option value="">' +
          allLabel +
          "</option>" +
          options
            .map(function (o) {
              return '<option value="' + esc(o.value) + '"' + (current === o.value ? " selected" : "") + ">" + esc(o.label) + "（" + o.count + "）</option>";
            })
            .join("") +
          "</select></label>"
        );
      }
      var selects =
        selectHtml("chapter", "章节", f.chapters, draft.chapter, "全部章节") +
        selectHtml("difficulty", "难度", f.difficulties, draft.difficulty, "全部难度") +
        selectHtml("type", "题型", f.types, draft.type, "全部题型") +
        selectHtml("tag", "标签", f.tags, draft.tag, "全部标签");
      var qChip = draft.q
        ? '<div class="draft-extra"><span class="field-label">关键词</span><span class="draft-chip">“' +
          esc(draft.q) +
          '”<button type="button" class="chip-x" data-action="clear-draft-q" aria-label="移除关键词筛选">' +
          MD.icon("x", 12) +
          "</button></span></div>"
        : "";
      var emptyHint = "";
      if (count === 0) {
        emptyHint =
          '<div class="notice notice-info pool-empty-hint">' +
          MD.icon("info", 15) +
          " 当前范围没有题目。可以切换到“全部题目”或放宽章节、难度、标签等条件。";
        if (draft.mode === "unknown" && store.mistakes().length === 0) {
          emptyHint += " 错题本目前是空的。";
        } else if (draft.mode === "unseen" && store.stats().practiced >= data.problems.length && data.problems.length) {
          emptyHint += " 所有题目都做过了。";
        } else if (draft.mode === "known" && store.stats().known === 0) {
          emptyHint += " 还没有标记为“会”的题。";
        }
        emptyHint += "</div>";
      }
      panelEl.innerHTML =
        '<div class="pool-head"><div><p class="eyebrow">SCOPE</p><h2 class="pool-title">选择刷题范围</h2></div>' +
        '<button type="button" class="icon-btn" data-action="close-pool" aria-label="收起范围面板">' +
        MD.icon("x", 18) +
        "</button></div>" +
        '<div class="pool-section"><span class="field-label">范围</span><div class="seg" role="group" aria-label="范围">' +
        modeButtons +
        "</div></div>" +
        '<div class="pool-section"><span class="field-label">课程</span><div class="pill-row">' +
        courseButtons +
        "</div></div>" +
        '<div class="pool-grid">' +
        selects +
        "</div>" +
        qChip +
        emptyHint +
        '<div class="pool-foot"><span class="pool-count">符合条件：<strong>' +
        count +
        "</strong> 题</span>" +
        '<div class="pool-foot-actions"><button type="button" class="btn btn-ghost" data-action="close-pool">取消</button>' +
        '<button type="button" class="btn btn-primary" data-action="pool-start"' +
        (count ? "" : " disabled") +
        ">" +
        MD.icon("practice", 16) +
        "按此范围开始</button></div></div>";
    }

    function openPoolPanel() {
      draft = copyFilters(filters);
      poolPanelOpen = true;
      renderPoolPanel();
      panelEl.hidden = false;
      toggleLabel.textContent = "收起范围";
      scrollToEl(panelEl);
    }

    function closePoolPanel() {
      poolPanelOpen = false;
      panelEl.hidden = true;
      toggleLabel.textContent = "调整范围";
    }

    // ---------------------------------------------------------------------
    // 每轮会话
    // ---------------------------------------------------------------------
    function startSession(opts) {
      var f = copyFilters(opts.filters || filters);
      var pool;
      if (opts.customIds && opts.customIds.length) {
        pool = opts.customIds
          .map(function (id) {
            return data.problemById.get(id);
          })
          .filter(Boolean);
      } else {
        pool = data.filterProblems(f);
      }
      if (!pool.length) {
        session = null;
        showingSummary = false;
        renderPoolBar();
        renderStage();
        return false;
      }
      session = {
        queue: U.shuffle(pool.map(function (p) { return p.id; })),
        index: 0,
        answers: {},
        reveals: {},
        filters: f,
        customIds: opts.customIds && opts.customIds.length ? opts.customIds.slice() : null,
        customLabel: opts.customLabel || "",
        startedAt: Date.now(),
      };
      showingSummary = false;
      store.recordRoundStart();
      renderPoolBar();
      renderStage();
      return true;
    }

    function currentProblem() {
      if (!session) return null;
      var id = session.queue[session.index];
      return data.problemById.get(id) || null;
    }

    function revealsFor(id) {
      if (!session.reveals[id]) session.reveals[id] = { answer: false, solution: false };
      return session.reveals[id];
    }

    function tally() {
      var known = 0;
      var wrong = 0;
      var answered = 0;
      if (session) {
        Object.keys(session.answers).forEach(function (id) {
          answered += 1;
          if (session.answers[id] === "known") known += 1;
          else if (session.answers[id] === "unknown") wrong += 1;
        });
      }
      return { known: known, wrong: wrong, answered: answered };
    }

    function kbd(k) {
      return "<kbd>" + k + "</kbd>";
    }

    function enhanceMd(el) {
      Array.prototype.forEach.call(el.querySelectorAll(".md-body"), function (md) {
        MD.markdown.enhance(md, { basePath: "" });
      });
    }

    function sessionHtml() {
      var p = currentProblem();
      if (!p) return "";
      var id = p.id;
      var rv = revealsFor(id);
      var ans = session.answers[id] || null;
      var rec = store.getProblemRecord(id);
      var t = tally();
      var total = session.queue.length;
      var isLast = session.index === total - 1;
      var stemRes = rendered(p, "stem");
      var pct = U.percent(session.index + 1, total);
      var sourceUrl = U.safeHttpUrl(p.sourceUrl);
      var prevHint = "";
      if (!ans && rec) {
        prevHint = '<span class="practice-prev-hint">上次记录：' + (rec.status === "known" ? "已掌握" : "错题") + "</span>";
      }
      var answerHtml = rv.answer
        ? '<div class="panel answer-panel">' + ui.renderPanel(p, "answer") + "</div>"
        : "";
      var solutionHtml = rv.solution ? '<div class="panel solution-panel">' + ui.renderPanel(p, "solution") + "</div>" : "";
      return (
        '<article class="practice-card card" aria-live="polite">' +
        '<div class="practice-top">' +
        '<div class="practice-meta">' +
        ui.courseChip(p.course) +
        ui.difficultyChip(p.difficulty) +
        ui.typeChip(p.type) +
        ui.chapterChip(p.chapter) +
        (p.tags || [])
          .slice(0, 4)
          .map(ui.tagChip)
          .join("") +
        "</div>" +
        '<button type="button" class="text-btn practice-end" data-action="end-round">' +
        MD.icon("check", 13) +
        "结束本轮</button>" +
        "</div>" +
        '<div class="practice-progress">' +
        '<span class="practice-pos">本轮第 <strong>' +
        (session.index + 1) +
        "</strong> / " +
        total +
        " 题</span>" +
        '<span class="prog-track prog-track-sm"><span style="width:' +
        pct +
        '%"></span></span>' +
        '<span class="practice-tally">会 ' +
        t.known +
        " · 不会 " +
        t.wrong +
        " · 已答 " +
        t.answered +
        "</span>" +
        "</div>" +
        '<h2 class="practice-title">' +
        MD.markdown.renderTitle(p.title || "未命名题目") +
        "</h2>" +
        '<div class="md-body practice-stem" data-role="stem">' +
        stemRes.html +
        "</div>" +
        (stemRes.errors ? '<div class="notice notice-warn">' + MD.icon("alert", 15) + " 题面中有 " + stemRes.errors + " 处公式未能解析。</div>" : "") +
        answerHtml +
        solutionHtml +
        (answerHtml || solutionHtml ? "" : '<div class="practice-prompt">' +
          MD.icon("lightbulb", 16) +
          (ans
            ? "已作答。需要核对时点“显示答案”或“显示解析”。"
            : "先独立完成，再显示答案与解析；按 " + kbd("A") + " / " + kbd("S") + " 可快速切换。") +
          "</div>") +
        '<div class="practice-actions">' +
        '<div class="practice-actions-left">' +
        (p.answer
          ? '<button type="button" class="btn ' +
            (rv.answer ? "btn-primary" : "btn-soft") +
            '" data-action="toggle-answer" aria-expanded="' +
            (rv.answer ? "true" : "false") +
            '">' +
            MD.icon(rv.answer ? "eye-off" : "eye", 16) +
            '<span>' +
            (rv.answer ? "隐藏答案" : "显示答案") +
            "</span>" +
            kbd("A") +
            "</button>"
          : "") +
        '<button type="button" class="btn ' +
        (rv.solution ? "btn-primary" : "btn-soft") +
        '" data-action="toggle-solution" aria-expanded="' +
        (rv.solution ? "true" : "false") +
        '">' +
        MD.icon("lightbulb", 16) +
        "<span>" +
        (rv.solution ? "隐藏解析" : "显示解析") +
        "</span>" +
        kbd("S") +
        "</button>" +
        "</div>" +
        '<div class="practice-actions-right">' +
        '<button type="button" class="btn btn-soft mark-btn mark-known' +
        (ans === "known" ? " is-active" : "") +
        '" data-action="mark-known" aria-pressed="' +
        (ans === "known" ? "true" : "false") +
        '">' +
        MD.icon("check", 16) +
        "会" +
        kbd("1") +
        "</button>" +
        '<button type="button" class="btn btn-soft mark-btn mark-unknown' +
        (ans === "unknown" ? " is-active" : "") +
        '" data-action="mark-unknown" aria-pressed="' +
        (ans === "unknown" ? "true" : "false") +
        '">' +
        MD.icon("bookmark", 16) +
        "不会" +
        kbd("2") +
        "</button>" +
        "</div>" +
        "</div>" +
        '<div class="practice-statusline">' +
        (ans === "known"
          ? '<span class="chip chip-known">' + MD.icon("check", 12) + "本题已标记：会</span>"
          : ans === "unknown"
          ? '<span class="chip chip-unknown">' + MD.icon("bookmark", 12) + "本题已标记：不会 · 已进入错题本</span>"
          : '<span class="practice-unmarked">本题尚未标记</span>') +
        prevHint +
        "</div>" +
        '<div class="practice-nav">' +
        '<button type="button" class="btn btn-ghost" data-action="prev"' +
        (session.index === 0 ? " disabled" : "") +
        ">" +
        MD.icon("arrow-left", 16) +
        "上一题" +
        kbd("←") +
        "</button>" +
        '<button type="button" class="btn btn-ghost" data-action="shuffle-one">' +
        MD.icon("refresh", 16) +
        "换一题" +
        kbd("R") +
        "</button>" +
        '<span class="spacer"></span>' +
        '<button type="button" class="btn btn-primary btn-next" data-action="next">' +
        (isLast ? "完成本轮" : "下一题") +
        MD.icon("arrow-right", 16) +
        kbd("→") +
        "</button>" +
        "</div>" +
        '<div class="practice-card-foot">' +
        '<span class="practice-source">来源：' +
        esc(p.source || "未注明") +
        (sourceUrl ? ' · <a href="' + esc(sourceUrl) + '" target="_blank" rel="noopener noreferrer">原文链接 ↗</a>' : "") +
        "</span>" +
        '<span class="practice-shortcuts">' +
        kbd("A") +
        " 答案 · " +
        kbd("S") +
        " 解析 · " +
        kbd("1") +
        " 会 · " +
        kbd("2") +
        " 不会 · " +
        kbd("←") +
        kbd("→") +
        " 切换 · " +
        kbd("R") +
        " 换一题</span>" +
        "</div>" +
        "</article>"
      );
    }

    function summaryHtml() {
      var t = tally();
      var total = session.queue.length;
      var unanswered = total - t.answered;
      var accuracy = t.answered ? Math.round((t.known / t.answered) * 100) : 0;
      var wrongProblems = session.queue
        .filter(function (id) {
          return session.answers[id] === "unknown";
        })
        .map(function (id) {
          return data.problemById.get(id);
        })
        .filter(Boolean);
      var wrongList = wrongProblems.length
        ? '<div class="summary-wrong"><h3>' +
          MD.icon("mistakes", 16) +
          "本轮不会的题（" +
          wrongProblems.length +
          "）</h3><ul>" +
          wrongProblems
            .map(function (p) {
              return (
                "<li>" +
                ui.courseChip(p.course) +
                ui.difficultyChip(p.difficulty) +
                "<span>" +
                MD.markdown.renderTitle(p.title || "未命名题目") +
                "</span></li>"
              );
            })
            .join("") +
          "</ul><p class=\"summary-note\">它们已经收进错题本，可以稍后从“错题本”回看，也可以直接再刷一遍。</p></div>"
        : '<div class="summary-wrong is-empty"><h3>' +
          MD.icon("sparkles", 16) +
          "本轮没有标记“不会”的题</h3><p class=\"summary-note\">保持节奏，复习一下错题本里之前留下的题也不错。</p></div>";
      return (
        '<article class="practice-summary card">' +
        '<div class="summary-hero">' +
        '<div class="summary-icon">' +
        MD.icon("sparkles", 28) +
        "</div>" +
        "<div><p class=\"eyebrow\">ROUND COMPLETE</p><h2>" +
        (t.answered >= total ? "本轮完成" : "本轮小结") +
        "</h2><p class=\"summary-sub\">共 " +
        total +
        " 题 · 已作答 " +
        t.answered +
        " 题 · 未作答 " +
        unanswered +
        " 题</p></div>" +
        "</div>" +
        '<div class="summary-stats">' +
        '<div class="summary-stat"><span class="summary-num">' +
        t.known +
        '</span><span class="summary-label">会</span></div>' +
        '<div class="summary-stat is-wrong"><span class="summary-num">' +
        t.wrong +
        '</span><span class="summary-label">不会</span></div>' +
        '<div class="summary-stat"><span class="summary-num">' +
        accuracy +
        '%</span><span class="summary-label">本轮正确率</span></div>' +
        '<div class="summary-stat"><span class="summary-num">' +
        unanswered +
        '</span><span class="summary-label">未作答</span></div>' +
        "</div>" +
        wrongList +
        '<div class="summary-actions">' +
        '<button type="button" class="btn btn-primary" data-action="summary-again">' +
        MD.icon("refresh", 16) +
        "再来一轮</button>" +
        (wrongProblems.length
          ? '<button type="button" class="btn btn-soft" data-action="summary-wrong">' +
            MD.icon("mistakes", 16) +
            "只刷本轮错题（" +
            wrongProblems.length +
            "）</button>"
          : "") +
        '<button type="button" class="btn btn-ghost" data-action="summary-pool">' +
        MD.icon("filter", 16) +
        "调整范围</button>" +
        '<a class="btn btn-ghost" href="#/mistakes">' +
        MD.icon("mistakes", 16) +
        "去错题本</a>" +
        "</div>" +
        "</article>"
      );
    }

    function emptyStageHtml() {
      if (!data.problems.length) {
        return ui.emptyState({
          icon: "problems",
          title: "题库还没有题目",
          text:
            "刷题需要结构化题库。把题目 JSON 放到 <code>data/problems/</code> 并重新运行 <code>node scripts/build.mjs</code>，这里就会出现随机抽题。",
          actions: '<a class="btn btn-sm" href="#/notes">先读笔记</a><a class="btn btn-sm btn-ghost" href="#/problems">去题库</a>',
        });
      }
      var hasAnyMistake = store.mistakes().length > 0;
      return ui.emptyState({
        icon: "filter",
        title: "当前范围没有可刷的题",
        text:
          "范围：<strong>" +
          esc(describeFilters(filters)) +
          "</strong>。可以放宽筛选，或切换到“全部题目”" +
          (filters.mode === "unknown" && !hasAnyMistake ? "（错题本目前是空的）" : "") +
          "。",
        actions:
          '<button type="button" class="btn btn-primary btn-sm" data-action="toggle-pool">选择刷题范围</button>' +
          '<a class="btn btn-ghost btn-sm" href="#/problems">去题库看看</a>',
      });
    }

    function renderStage() {
      renderPoolBar();
      if (!session) {
        stageEl.innerHTML = emptyStageHtml();
        return;
      }
      if (showingSummary) {
        stageEl.innerHTML = summaryHtml();
      } else {
        stageEl.innerHTML = sessionHtml();
      }
      enhanceMd(stageEl);
    }

    // ---------------------------------------------------------------------
    // 操作
    // ---------------------------------------------------------------------
    function goTo(index, scroll) {
      if (!session) return;
      var next = Math.max(0, Math.min(session.queue.length - 1, index));
      session.index = next;
      showingSummary = false;
      renderStage();
      if (scroll) scrollToEl(stageEl);
    }

    function nextProblem() {
      if (!session || showingSummary) return;
      if (session.index >= session.queue.length - 1) {
        showingSummary = true;
        renderStage();
        scrollToEl(stageEl);
      } else {
        goTo(session.index + 1, true);
      }
    }

    function prevProblem() {
      if (!session || showingSummary) return;
      if (session.index > 0) goTo(session.index - 1, true);
    }

    function toggleReveal(kind) {
      var p = currentProblem();
      if (!p) return;
      if (kind === "answer" && !p.answer) return;
      var rv = revealsFor(p.id);
      rv[kind] = !rv[kind];
      renderStage();
    }

    function mark(status) {
      var p = currentProblem();
      if (!p || showingSummary) return;
      var id = p.id;
      var prev = session.answers[id];
      if (prev === status) {
        ui.toast(status === "known" ? "本题已标记为“会”" : "本题已标记为“不会”", "info", 1500);
        return;
      }
      var res = store.recordPracticeAnswer({ problemId: id, status: status, previous: prev });
      session.answers[id] = status;
      if (status === "unknown") {
        var rv = revealsFor(id);
        if (p.answer) rv.answer = true;
        rv.solution = true;
        if (res.previous !== "unknown") {
          ui.toast("已标记为不会，已加入错题本并展开解析", "info", 2400);
        } else {
          ui.toast("已标记为不会，已展开解析", "info", 1800);
        }
      } else {
        if (res.previous === "unknown") {
          ui.toast("已标记为会，已移出错题本", "success");
        } else {
          ui.toast("已标记为会", "success", 1600);
        }
      }
      renderStage();
    }

    function shuffleOne() {
      if (!session) return;
      var p = currentProblem();
      if (!p) return;
      var pool;
      if (session.customIds && session.customIds.length) {
        pool = session.customIds.map(function (id) { return data.problemById.get(id); }).filter(Boolean);
      } else {
        pool = data.filterProblems(session.filters);
      }
      var candidates = pool.filter(function (x) {
        return x.id !== p.id;
      });
      if (!candidates.length) {
        ui.toast("当前范围内只有这一道题", "info", 1600);
        return;
      }
      var picked = candidates[Math.floor(Math.random() * candidates.length)];
      var existing = session.queue.indexOf(picked.id);
      if (existing !== -1) {
        goTo(existing, true);
      } else {
        session.queue.splice(session.index + 1, 0, picked.id);
        goTo(session.index + 1, true);
      }
    }

    function endRound() {
      if (!session || showingSummary) return;
      var t = tally();
      if (!t.answered) {
        ui.toast("还没有作答，先标记“会”或“不会”吧", "info", 1800);
        return;
      }
      showingSummary = true;
      renderStage();
      scrollToEl(stageEl);
    }

    function onlyWrongThisRound() {
      if (!session) return;
      var ids = session.queue.filter(function (id) {
        return session.answers[id] === "unknown";
      });
      if (!ids.length) return;
      var nextFilters = copyFilters(Object.assign({}, session.filters, { mode: "unknown" }));
      filters = nextFilters;
      closePoolPanel();
      syncUrl(filters);
      startSession({ filters: filters, customIds: ids, customLabel: "共 " + ids.length + " 题" });
      scrollToEl(stageEl);
    }

    function again() {
      if (!session) return;
      var src = {
        filters: copyFilters(session.filters),
        customIds: session.customIds ? session.customIds.slice() : null,
        customLabel: session.customLabel,
      };
      closePoolPanel();
      startSession(src);
      scrollToEl(stageEl);
    }

    function applyDraft() {
      var next = copyFilters(draft);
      var count = poolSizeFor(next);
      if (!count) {
        ui.toast("当前范围没有题目，请放宽筛选条件", "warn", 2000);
        return;
      }
      filters = next;
      closePoolPanel();
      syncUrl(filters);
      startSession({ filters: filters });
      scrollToEl(stageEl);
    }

    // ---------------------------------------------------------------------
    // 事件
    // ---------------------------------------------------------------------
    root.addEventListener("click", function (ev) {
      var btn = ev.target.closest ? ev.target.closest("[data-action]") : null;
      if (!btn) return;
      var action = btn.getAttribute("data-action");
      switch (action) {
        case "toggle-pool":
          if (poolPanelOpen) closePoolPanel();
          else openPoolPanel();
          break;
        case "close-pool":
          closePoolPanel();
          break;
        case "pool-mode":
          draft.mode = btn.getAttribute("data-mode") || "all";
          renderPoolPanel();
          break;
        case "pool-course":
          draft.course = btn.getAttribute("data-course") || "";
          draft.chapter = "";
          draft.type = "";
          draft.tag = "";
          renderPoolPanel();
          break;
        case "clear-draft-q":
          draft.q = "";
          renderPoolPanel();
          break;
        case "pool-start":
          applyDraft();
          break;
        case "toggle-answer":
          toggleReveal("answer");
          break;
        case "toggle-solution":
          toggleReveal("solution");
          break;
        case "mark-known":
          mark("known");
          break;
        case "mark-unknown":
          mark("unknown");
          break;
        case "next":
          nextProblem();
          break;
        case "prev":
          prevProblem();
          break;
        case "shuffle-one":
          shuffleOne();
          break;
        case "end-round":
          endRound();
          break;
        case "summary-again":
          again();
          break;
        case "summary-wrong":
          onlyWrongThisRound();
          break;
        case "summary-pool":
          openPoolPanel();
          break;
        default:
          break;
      }
    });

    root.addEventListener("change", function (ev) {
      var t = ev.target;
      if (!t || !t.getAttribute) return;
      var field = t.getAttribute("data-draft-field");
      if (!field) return;
      draft[field] = t.value;
      var pos = { chapter: "chapter", difficulty: "difficulty", type: "type", tag: "tag" }[field];
      renderPoolPanel();
      if (pos) {
        var sel = panelEl.querySelector('[data-draft-field="' + pos + '"]');
        if (sel) {
          try {
            sel.focus();
          } catch (e) {
            /* ignore */
          }
        }
      }
    });

    function onKey(ev) {
      if (ev.defaultPrevented || U.isModifiedEvent(ev)) return;
      if (document.querySelector(".modal-overlay")) return;
      if (poolPanelOpen) {
        if (ev.key === "Escape") {
          ev.preventDefault();
          closePoolPanel();
        }
        return;
      }
      if (U.isTypingTarget(ev.target)) return;
      if (!session || showingSummary) {
        if (ev.key.toLowerCase() === "r" && session && showingSummary) {
          ev.preventDefault();
          again();
        }
        return;
      }
      var key = ev.key;
      if (key === "ArrowRight") {
        ev.preventDefault();
        nextProblem();
      } else if (key === "ArrowLeft") {
        ev.preventDefault();
        prevProblem();
      } else if (key === "a" || key === "A") {
        ev.preventDefault();
        toggleReveal("answer");
      } else if (key === "s" || key === "S") {
        ev.preventDefault();
        toggleReveal("solution");
      } else if (key === "1") {
        ev.preventDefault();
        mark("known");
      } else if (key === "2") {
        ev.preventDefault();
        mark("unknown");
      } else if (key === "r" || key === "R") {
        ev.preventDefault();
        shuffleOne();
      }
    }
    document.addEventListener("keydown", onKey);

    // 初始化
    var initialOk = startSession({ filters: filters });
    if (!initialOk) {
      if (data.problems.length) openPoolPanel();
      else renderStage();
    }

    return function cleanup() {
      document.removeEventListener("keydown", onKey);
    };
  };
})();
