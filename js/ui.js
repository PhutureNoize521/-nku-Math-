/* 拾级 · 数学复习台 — 图标、提示、弹窗、主题、共享组件与题目卡片控制器 */
(function () {
  "use strict";
  window.MD = window.MD || {};
  var MD = window.MD;
  var U = MD.util;
  var esc = U.escapeHtml;

  // -------------------------------------------------------------------------
  // 图标（内联 SVG，无外部请求）
  // -------------------------------------------------------------------------
  var ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14Z"/><path d="M8 7h8"/><path d="M8 11h5"/>',
    notes: '<path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H20v17.5H7.5A2.5 2.5 0 0 0 5 22V4.5Z"/><path d="M9 6.5h7"/><path d="M9 10.5h5"/>',
    problems: '<path d="M8 6h12M8 12h12M8 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
    practice: '<path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/>',
    mistakes: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z"/><path d="M9.3 9.3l5.4 5.4"/><path d="M14.7 9.3l-5.4 5.4"/>',
    archive: '<path d="M3 7h18v4H3z"/><path d="M5 11v9h14v-9"/><path d="M10 15h4"/>',
    settings: '<path d="M4 7h16"/><path d="M4 17h16"/><circle cx="15" cy="7" r="2.2" fill="currentColor" stroke="none"/><circle cx="8.5" cy="17" r="2.2" fill="currentColor" stroke="none"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    "arrow-left": '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
    "arrow-right": '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    "chevron-down": '<path d="m6 9 6 6 6-6"/>',
    "chevron-right": '<path d="m9 6 6 6-6 6"/>',
    check: '<path d="m5 12 5 5L20 7"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    "eye-off": '<path d="M3 3l18 18"/><path d="M10.6 5.2A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a17.5 17.5 0 0 1-3.2 4.3M6.2 6.7A17 17 0 0 0 2 12s3.5 7 10 7c1.6 0 3-.4 4.3-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    lightbulb: '<path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.8 10.6c.5.5.8 1.1.8 1.8V16h6v-.6c0-.7.3-1.3.8-1.8A6 6 0 0 0 12 3Z"/>',
    bookmark: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/>',
    download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 21h16"/>',
    upload: '<path d="M12 21V9"/><path d="m7 14 5-5 5 5"/><path d="M4 3h16"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.9-3"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.9 3"/><path d="M20 20v-4h-4"/>',
    external: '<path d="M14 3h7v7"/><path d="M21 3l-9 9"/><path d="M10 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    sparkles: '<path d="m12 3 1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3Z"/><path d="M19 16.5v3M17.5 18h3"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.1 0l2.4-2.4a5 5 0 0 0-7.1-7.1L11 4.9"/><path d="M14 11a5 5 0 0 0-7.1 0L4.5 13.4a5 5 0 0 0 7.1 7.1L13 19.1"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7.5h.01"/>',
    alert: '<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v5"/><path d="M12 17h.01"/>',
    filter: '<path d="M4 5h16l-6 7v6l-4 2v-8L4 5Z"/>',
    tag: '<path d="M20.6 13.4 12 22l-9-9V4h9l8.6 8.6a1 1 0 0 1 0 1.4Z"/><circle cx="7.5" cy="7.5" r="1.2" fill="currentColor" stroke="none"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',
    "book-open": '<path d="M12 6.5C10.5 5 8.5 4.5 5 4.5V19c3.5 0 5.5.5 7 2 1.5-1.5 3.5-2 7-2V4.5c-3.5 0-5.5.5-7 2Z"/><path d="M12 6.5V21"/>',
    "chevron-up": '<path d="m6 15 6-6 6 6"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
    library: '<path d="M4 4h4v16H4z"/><path d="M9 4h4v16H9z"/><path d="m14.6 4.9 3.5-1 3.5 15.2-3.5 1z"/>',
    file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Z"/><path d="M14 3v6h6"/>',
  };

  function icon(name, size, cls) {
    var inner = ICONS[name] || ICONS.info;
    var s = size || 18;
    return (
      '<svg class="icon' + (cls ? " " + cls : "") + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      inner +
      "</svg>"
    );
  }

  // -------------------------------------------------------------------------
  // Toast
  // -------------------------------------------------------------------------
  function toast(message, type, duration) {
    var root = document.getElementById("toast-root");
    if (!root) return;
    var kind = type || "info";
    var iconName = kind === "success" ? "check" : kind === "error" || kind === "warn" ? "alert" : "info";
    var el = document.createElement("div");
    el.className = "toast toast-" + kind;
    el.setAttribute("role", "status");
    el.innerHTML = icon(iconName, 16) + "<span>" + esc(message) + "</span>";
    root.appendChild(el);
    while (root.children.length > 3) root.removeChild(root.firstChild);
    var ttl = duration || (kind === "error" ? 4200 : 2400);
    setTimeout(function () {
      el.classList.add("is-leaving");
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 220);
    }, ttl);
  }

  // -------------------------------------------------------------------------
  // Modal
  // -------------------------------------------------------------------------
  var activeModal = null;

  function btnClass(kind) {
    if (kind === "primary") return "btn btn-primary";
    if (kind === "danger") return "btn btn-danger";
    if (kind === "ghost") return "btn btn-ghost";
    return "btn";
  }

  function openModal(opts) {
    opts = opts || {};
    if (activeModal) activeModal.finish(null);
    return new Promise(function (resolve) {
      var root = document.getElementById("modal-root") || document.body;
      var overlay = document.createElement("div");
      overlay.className = "modal-overlay";
      var titleId = "modal-title-" + Math.random().toString(36).slice(2, 8);
      var actions = opts.actions && opts.actions.length ? opts.actions : [{ label: "关闭", value: null, kind: "primary" }];
      overlay.innerHTML =
        '<div class="modal' +
        (opts.size === "lg" ? " modal-lg" : "") +
        '" role="dialog" aria-modal="true" aria-labelledby="' +
        titleId +
        '">' +
        '<div class="modal-head"><h2 class="modal-title" id="' +
        titleId +
        '">' +
        (opts.title || "") +
        '</h2><button type="button" class="icon-btn modal-close" data-modal-close aria-label="关闭">' +
        icon("x", 18) +
        "</button></div>" +
        '<div class="modal-body">' +
        (opts.body || "") +
        "</div>" +
        '<div class="modal-actions">' +
        actions
          .map(function (a, i) {
            return '<button type="button" class="' + btnClass(a.kind) + '" data-modal-action="' + i + '">' + esc(a.label || "确定") + "</button>";
          })
          .join("") +
        "</div></div>";
      root.appendChild(overlay);
      var prevFocus = document.activeElement;
      var done = false;

      function finish(value) {
        if (done) return;
        done = true;
        document.removeEventListener("keydown", onKey, true);
        if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
        if (activeModal && activeModal.overlay === overlay) activeModal = null;
        if (prevFocus && typeof prevFocus.focus === "function") {
          try {
            prevFocus.focus();
          } catch (e) {
            /* ignore */
          }
        }
        resolve(value);
      }

      function focusables() {
        return Array.prototype.slice.call(
          overlay.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
        );
      }

      function onKey(ev) {
        if (ev.key === "Escape") {
          ev.preventDefault();
          ev.stopPropagation();
          if (opts.dismissible !== false) finish(null);
          return;
        }
        if (ev.key === "Tab") {
          var list = focusables();
          if (!list.length) return;
          var first = list[0];
          var last = list[list.length - 1];
          if (ev.shiftKey && document.activeElement === first) {
            ev.preventDefault();
            last.focus();
          } else if (!ev.shiftKey && document.activeElement === last) {
            ev.preventDefault();
            first.focus();
          }
        }
      }

      overlay.addEventListener("click", function (ev) {
        if (ev.target === overlay) {
          if (opts.dismissible !== false) finish(null);
          return;
        }
        var t = ev.target;
        var closeBtn = t.closest ? t.closest("[data-modal-close]") : null;
        if (closeBtn) {
          finish(null);
          return;
        }
        var actionBtn = t.closest ? t.closest("[data-modal-action]") : null;
        if (actionBtn) {
          var idx = Number(actionBtn.getAttribute("data-modal-action"));
          var action = actions[idx];
          finish(action ? action.value : null);
        }
      });
      document.addEventListener("keydown", onKey, true);
      activeModal = { overlay: overlay, finish: finish };
      var focusTarget = overlay.querySelector('[data-modal-action="' + (actions.length - 1) + '"]') || overlay.querySelector(".modal-close");
      setTimeout(function () {
        try {
          if (focusTarget) focusTarget.focus();
        } catch (e) {
          /* ignore */
        }
      }, 40);
      if (typeof opts.onMount === "function") opts.onMount(overlay, finish);
    });
  }

  function closeModal(value) {
    if (activeModal) activeModal.finish(value === undefined ? null : value);
  }

  function confirmDialog(opts) {
    opts = opts || {};
    return openModal({
      title: opts.title || "请确认",
      body: '<div class="modal-text">' + (opts.message || "") + "</div>",
      actions: [
        { label: opts.cancelText || "取消", value: false, kind: "ghost" },
        { label: opts.confirmText || "确定", value: true, kind: opts.danger ? "danger" : "primary" },
      ],
    }).then(function (v) {
      return v === true;
    });
  }

  // -------------------------------------------------------------------------
  // 主题与字号
  // -------------------------------------------------------------------------
  var mq = null;

  function themeSetting() {
    var s = MD.store ? MD.store.getSettings() : null;
    return s && s.theme ? s.theme : "system";
  }

  function resolveTheme(theme) {
    if (theme === "light" || theme === "dark") return theme;
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) return "dark";
    return "light";
  }

  function updateThemeButtons(resolved) {
    var buttons = document.querySelectorAll("[data-theme-toggle]");
    var label = resolved === "dark" ? "当前深色主题，点击切换到浅色" : "当前浅色主题，点击切换到深色";
    Array.prototype.forEach.call(buttons, function (btn) {
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", resolved === "dark" ? "切换到浅色主题" : "切换到深色主题");
    });
  }

  function applyTheme(theme, opts) {
    opts = opts || {};
    if (theme !== "light" && theme !== "dark" && theme !== "system") theme = "system";
    if (opts.persist && MD.store) MD.store.updateSettings({ theme: theme });
    var resolved = resolveTheme(theme);
    document.documentElement.setAttribute("data-theme", resolved);
    document.documentElement.setAttribute("data-theme-setting", theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", resolved === "dark" ? "#0e1117" : "#f4f1ea");
    updateThemeButtons(resolved);
    return resolved;
  }

  function toggleTheme() {
    var current = resolveTheme(themeSetting());
    var next = current === "dark" ? "light" : "dark";
    applyTheme(next, { persist: true });
    return next;
  }

  function initTheme() {
    if (!mq && window.matchMedia) {
      mq = window.matchMedia("(prefers-color-scheme: dark)");
      if (mq.addEventListener) {
        mq.addEventListener("change", function () {
          if (themeSetting() === "system") applyTheme("system", { persist: false });
        });
      }
    }
    applyTheme(themeSetting(), { persist: false });
  }

  function applyFontSize(size, opts) {
    opts = opts || {};
    if (size !== "sm" && size !== "md" && size !== "lg") size = "md";
    if (opts.persist && MD.store) MD.store.updateSettings({ fontSize: size });
    document.documentElement.setAttribute("data-fontsize", size);
    return size;
  }

  function initFontSize() {
    var s = MD.store ? MD.store.getSettings() : null;
    applyFontSize(s && s.fontSize ? s.fontSize : "md", { persist: false });
  }

  // -------------------------------------------------------------------------
  // 本地存储横幅
  // -------------------------------------------------------------------------
  function showStorageBanner(message) {
    var existing = document.getElementById("storage-banner");
    if (existing) {
      var txt = existing.querySelector(".banner-text");
      if (txt) txt.textContent = message;
      return;
    }
    var el = document.createElement("div");
    el.id = "storage-banner";
    el.className = "banner banner-warn";
    el.setAttribute("role", "alert");
    el.innerHTML = icon("alert", 16) + '<span class="banner-text">' + esc(message) + "</span>";
    var header = document.querySelector(".site-header");
    if (header && header.parentNode) header.parentNode.insertBefore(el, header.nextSibling);
    else document.body.insertBefore(el, document.body.firstChild);
  }

  // -------------------------------------------------------------------------
  // 考试信息
  // -------------------------------------------------------------------------
  function examInfo(course) {
    var settings = MD.store ? MD.store.getSettings() : { examOverrides: {} };
    var override = settings.examOverrides && settings.examOverrides[course.id];
    var dateStr = override || course.examDate || "";
    var info = {
      date: dateStr,
      defaultDate: course.examDate || "",
      isOverride: !!override,
      examTime: course.examTime || "",
      state: "tbd",
      days: null,
      pastDays: 0,
      dayLabel: "待确认",
      dateText: "",
    };
    if (!dateStr) return info;
    var d = U.toDate(dateStr);
    if (!d) return info;
    var diff = U.calendarDayDiff(new Date(), d);
    info.days = diff;
    info.dateText = U.formatDateCN(d);
    if (diff > 0) {
      info.state = "upcoming";
      info.dayLabel = diff + " 天";
    } else if (diff === 0) {
      info.state = "today";
      info.dayLabel = "今天";
    } else {
      info.state = "past";
      info.pastDays = -diff;
      info.dayLabel = "已结束";
    }
    return info;
  }

  function examInlineText(info) {
    if (info.state === "upcoming") return "距考试还有 " + info.days + " 天";
    if (info.state === "today") return "今天考试，加油";
    if (info.state === "past") return "考试已结束 " + info.pastDays + " 天";
    return "考试日期待确认";
  }

  // -------------------------------------------------------------------------
  // 返回链接
  // -------------------------------------------------------------------------
  function labelForHash(hash) {
    var p = U.parseHash(hash || "#/home");
    var first = p.parts[0] || "home";
    var map = {
      home: "首页",
      notes: "笔记列表",
      note: "笔记",
      problems: "题库",
      problem: "题目",
      mistakes: "错题本",
      practice: "刷题",
      archive: "对话归档",
      settings: "设置",
    };
    return map[first] || "上一页";
  }

  function returnLink(defaultHash, defaultLabel) {
    var ret = MD.state && MD.state.detailReturn;
    var hash = ret && ret.hash ? ret.hash : defaultHash;
    var label = ret && ret.hash ? labelForHash(ret.hash) : defaultLabel || labelForHash(defaultHash);
    return { href: hash, label: label };
  }

  // -------------------------------------------------------------------------
  // 共享小部件
  // -------------------------------------------------------------------------
  function courseChip(courseId) {
    var d = MD.data;
    var c = d && d.courseById ? d.courseById.get(courseId) : null;
    if (!c) return "";
    return '<span class="chip chip-course" style="--c:' + esc(c.color || "#2563eb") + '"><span class="dot"></span>' + esc(c.shortTitle || c.title) + "</span>";
  }

  function difficultyChip(difficulty) {
    var meta = (MD.data && MD.data.DIFFICULTY_META && MD.data.DIFFICULTY_META[difficulty]) || null;
    if (!meta) return "";
    return '<span class="chip chip-diff ' + meta.cls + '">' + esc(meta.label) + "</span>";
  }

  function typeChip(type) {
    if (!type) return "";
    return '<span class="chip chip-type">' + esc(type) + "</span>";
  }

  function chapterChip(chapter) {
    return '<span class="chip chip-chapter">' + icon("compass", 13) + esc(chapter || "未分章") + "</span>";
  }

  function tagChip(tag) {
    return '<span class="chip chip-tag">#' + esc(tag) + "</span>";
  }

  function verifiedChip(problem) {
    if (problem && problem.verified === true) {
      return '<span class="chip chip-verified" title="内容已独立校验（verified: true）">' + icon("check", 12) + "已校验</span>";
    }
    return '<span class="chip chip-unverified" title="尚未标记独立校验（verified: false）；请自行复核">' + icon("alert", 12) + "待校验</span>";
  }

  function statusBadge(record) {
    if (!record) return "";
    if (record.status === "known") {
      return '<span class="chip chip-known" title="已标记为掌握">' + icon("check", 12) + "已掌握</span>";
    }
    if (record.status === "unknown") {
      return '<span class="chip chip-unknown" title="已加入错题本">' + icon("bookmark", 12) + "错题</span>";
    }
    return "";
  }

  function emptyState(opts) {
    opts = opts || {};
    return (
      '<div class="empty-state">' +
      '<div class="empty-icon">' +
      icon(opts.icon || "sparkles", 30) +
      "</div>" +
      "<h2 class=\"empty-title\">" +
      esc(opts.title || "暂无内容") +
      "</h2>" +
      (opts.text ? '<p class="empty-text">' + opts.text + "</p>" : "") +
      (opts.actions ? '<div class="empty-actions">' + opts.actions + "</div>" : "") +
      "</div>"
    );
  }

  function pageHead(opts) {
    opts = opts || {};
    return (
      '<header class="page-head">' +
      '<div class="page-head-main">' +
      (opts.eyebrow ? '<p class="eyebrow">' + esc(opts.eyebrow) + "</p>" : "") +
      '<h1 class="page-title">' + (opts.title || "") + "</h1>" +
      (opts.sub ? '<p class="page-sub">' + opts.sub + "</p>" : "") +
      "</div>" +
      (opts.actions ? '<div class="page-head-actions">' + opts.actions + "</div>" : "") +
      "</header>"
    );
  }

  function progressBar(part, total, label) {
    var pct = U.percent(part, total);
    return (
      '<div class="prog">' +
      '<div class="prog-head"><span>' +
      esc(label || "") +
      '</span><span class="prog-num">' +
      U.formatNumber(part) +
      " / " +
      U.formatNumber(total) +
      "</span></div>" +
      '<div class="prog-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' +
      pct +
      '" aria-label="' +
      esc(label || "进度") +
      '"><span style="width:' +
      pct +
      '%"></span></div></div>'
    );
  }

  function formatArchiveDate(value) {
    if (!value) return "";
    var s = String(value).trim();
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if (m) return U.formatDateCN(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])), { weekday: false });
    var d = U.toDate(s);
    return d ? U.formatDateCN(d, { weekday: false }) : s;
  }

  // -------------------------------------------------------------------------
  // 题目卡片（题库 / 错题本共用）
  // -------------------------------------------------------------------------
  function safeDomId(id) {
    return String(id).replace(/[^A-Za-z0-9_-]/g, "_");
  }

  function problemCardHtml(problem, opts) {
    opts = opts || {};
    var context = opts.context || "problems";
    var record = opts.record || null;
    var domId = "pbody-" + safeDomId(problem.id);
    var preview = MD.markdown.plainPreview(problem.stem, 76);
    var titleHtml = MD.markdown.renderTitle(problem.title);
    var isMistakes = context === "mistakes";
    var verify = verifiedChip(problem);
    var extra = "";
    if (isMistakes && record) {
      extra =
        '<span class="pcard-extra">' +
        icon("clock", 13) +
        " 最近答错：" +
        esc(U.relativeTime(record.lastAt) || "—") +
        " · 累计错 " +
        (record.wrongCount || 1) +
        " 次</span>";
    }
    var answerBtn = problem.answer
      ? '<button type="button" class="btn btn-sm btn-soft" data-action="toggle-answer" aria-expanded="false">' + icon("eye", 15) + '<span class="btn-label">显示答案</span></button>'
      : "";
    var markButtons = isMistakes
      ? '<button type="button" class="btn btn-sm btn-soft" data-action="mark-known">' + icon("check", 15) + "已掌握</button>" +
        '<button type="button" class="btn btn-sm btn-ghost" data-action="remove">' + icon("trash", 15) + "移出</button>"
      : '<button type="button" class="btn btn-sm btn-soft" data-action="mark-known">' + icon("check", 15) + '<span class="btn-label">标记会</span></button>' +
        '<button type="button" class="btn btn-sm btn-soft" data-action="mark-unknown">' + icon("bookmark", 15) + '<span class="btn-label">加入错题本</span></button>';
    var sourceUrl = U.safeHttpUrl(problem.sourceUrl);
    return (
      '<article class="pcard" data-problem-id="' +
      esc(problem.id) +
      '">' +
      '<button type="button" class="pcard-head" data-action="toggle-expand" aria-expanded="false" aria-controls="' +
      domId +
      '">' +
      '<span class="pcard-main">' +
      '<span class="pcard-meta">' +
      courseChip(problem.course) +
      difficultyChip(problem.difficulty) +
      typeChip(problem.type) +
      chapterChip(problem.chapter) +
      (problem.tags || [])
        .slice(0, 3)
        .map(tagChip)
        .join("") +
      ((problem.tags || []).length > 3 ? '<span class="chip chip-more">+' + ((problem.tags || []).length - 3) + "</span>" : "") +
      verify +
      '<span class="chip-slot" data-role="status">' +
      statusBadge(record) +
      "</span>" +
      "</span>" +
      '<span class="pcard-title">' +
      titleHtml +
      "</span>" +
      (preview ? '<span class="pcard-preview">' + esc(preview) + "</span>" : "") +
      extra +
      "</span>" +
      '<span class="pcard-chevron" aria-hidden="true">' +
      icon("chevron-down", 18) +
      "</span>" +
      "</button>" +
      '<div class="pcard-body" id="' +
      domId +
      '" hidden>' +
      '<div class="pcard-stem md-body" data-role="stem"></div>' +
      '<div class="pcard-toolbar">' +
      answerBtn +
      '<button type="button" class="btn btn-sm btn-soft" data-action="toggle-solution" aria-expanded="false">' +
      icon("lightbulb", 15) +
      '<span class="btn-label">显示解析</span></button>' +
      '<span class="spacer"></span>' +
      markButtons +
      '<a class="btn btn-sm btn-ghost" href="#/problem/' +
      encodeURIComponent(problem.id) +
      '" data-role="detail-link">' +
      icon("external", 15) +
      "独立页</a>" +
      "</div>" +
      '<div class="panel answer-panel" data-role="answer" hidden></div>' +
      '<div class="panel solution-panel" data-role="solution" hidden></div>' +
      '<div class="pcard-foot">' +
      "<span>来源：" +
      esc(problem.source || "未注明") +
      (sourceUrl ? ' · <a href="' + esc(sourceUrl) + '" target="_blank" rel="noopener noreferrer">原文链接 ↗</a>' : "") +
      "</span>" +
      "<span>" +
      (problem.verified ? "校验：已校验" : "校验：待校验") +
      "</span>" +
      (problem.estimatedMinutes ? "<span>建议用时：约 " + esc(String(problem.estimatedMinutes)) + " 分钟</span>" : "") +
      "</div>" +
      (problem.notes ? '<p class="pcard-note"><strong>备注：</strong>' + esc(problem.notes) + "</p>" : "") +
      "</div>" +
      "</article>"
    );
  }

  function renderPanel(problem, kind) {
    var raw = kind === "answer" ? problem.answer : problem.solution;
    var label = kind === "answer" ? "答案" : "解析";
    if (!raw || !String(raw).trim()) {
      return '<div class="panel-label">' + label + '</div><p class="muted">（本题未提供单独的' + label + "）</p>";
    }
    var res = MD.markdown.render(raw);
    return '<div class="panel-label">' + icon(kind === "answer" ? "target" : "lightbulb", 14) + label + "</div>" + '<div class="md-body panel-md">' + res.html + "</div>";
  }

  function updateCardStatus(card, problem) {
    var record = MD.store.getProblemRecord(problem.id);
    var slot = card.querySelector('[data-role="status"]');
    if (slot) slot.innerHTML = statusBadge(record);
    var knownBtn = card.querySelector('[data-action="mark-known"]');
    var unknownBtn = card.querySelector('[data-action="mark-unknown"]');
    if (knownBtn) {
      var isKnown = !!(record && record.status === "known");
      knownBtn.classList.toggle("is-active", isKnown);
      var lbl = knownBtn.querySelector(".btn-label");
      if (lbl) lbl.textContent = isKnown ? "已掌握" : "标记会";
    }
    if (unknownBtn) {
      var isUnknown = !!(record && record.status === "unknown");
      unknownBtn.classList.toggle("is-active", isUnknown);
      var lbl2 = unknownBtn.querySelector(".btn-label");
      if (lbl2) lbl2.textContent = isUnknown ? "已在错题本" : "加入错题本";
    }
  }

  function handleProblemListClick(ev, container) {
    var opts = container.__mdOpts || {};
    var target = ev.target;
    if (!target || !target.closest) return;
    // 卡内正文链接（题解里的参考链接 / 站内跳转）交给浏览器默认行为
    if (target.closest(".md-body a")) return;
    var actionEl = target.closest("[data-action]");
    if (!actionEl) return;
    var card = actionEl.closest(".pcard");
    if (!card) return;
    var id = card.getAttribute("data-problem-id");
    var problem = MD.data.problemById.get(id);
    if (!problem) return;
    var action = actionEl.getAttribute("data-action");

    if (action === "toggle-expand") {
      var body = card.querySelector(".pcard-body");
      var expanded = !body.hidden;
      if (expanded) {
        body.hidden = true;
        actionEl.setAttribute("aria-expanded", "false");
        card.classList.remove("is-open");
      } else {
        if (body.getAttribute("data-rendered") !== "1") {
          var stemEl = body.querySelector('[data-role="stem"]');
          var res = MD.markdown.render(problem.stem);
          stemEl.innerHTML = res.html;
          MD.markdown.enhance(stemEl, { basePath: "" });
          body.setAttribute("data-rendered", "1");
        }
        body.hidden = false;
        actionEl.setAttribute("aria-expanded", "true");
        card.classList.add("is-open");
        // 题面首次渲染时 body 仍隐藏（宽度 0），超宽行内公式无法测量；显示后补一次适配
        var stemNode = body.querySelector('[data-role="stem"]');
        if (stemNode) MD.markdown.fitMath(stemNode);
      }
      return;
    }

    if (action === "toggle-answer" || action === "toggle-solution") {
      var isAnswer = action === "toggle-answer";
      var panel = card.querySelector(isAnswer ? '[data-role="answer"]' : '[data-role="solution"]');
      var shown = !panel.hidden;
      if (!shown && panel.getAttribute("data-rendered") !== "1") {
        panel.innerHTML = renderPanel(problem, isAnswer ? "answer" : "solution");
        var md = panel.querySelector(".md-body");
        if (md) MD.markdown.enhance(md, { basePath: "" });
        panel.setAttribute("data-rendered", "1");
      }
      panel.hidden = shown;
      if (!shown) MD.markdown.fitMath(panel);
      actionEl.setAttribute("aria-expanded", shown ? "false" : "true");
      actionEl.classList.toggle("is-active", !shown);
      var labelEl = actionEl.querySelector(".btn-label");
      if (labelEl) labelEl.textContent = (shown ? "显示" : "隐藏") + (isAnswer ? "答案" : "解析");
      var iconEl = actionEl.querySelector("svg");
      if (iconEl) {
        var nextIcon = isAnswer ? (shown ? "eye" : "eye-off") : "lightbulb";
        iconEl.outerHTML = icon(nextIcon, 15);
      }
      return;
    }

    if (action === "mark-known") {
      if (opts.context === "mistakes") {
        MD.store.setProblemStatus(id, "known", { mode: "mistake" });
        toast("已标记为掌握，已移出错题本", "success");
        if (typeof opts.onChanged === "function") opts.onChanged(id, "known");
        return;
      }
      var resKnown = MD.store.toggleProblemStatus(id, "known", { mode: "manual" });
      updateCardStatus(card, problem);
      if (resKnown.removed) toast("已取消“掌握”标记", "info");
      else toast("已标记为掌握", "success");
      if (typeof opts.onChanged === "function") opts.onChanged(id, resKnown);
      return;
    }

    if (action === "mark-unknown") {
      var resUnknown = MD.store.toggleProblemStatus(id, "unknown", { mode: "manual" });
      updateCardStatus(card, problem);
      if (resUnknown.removed) toast("已移出错题本", "info");
      else toast("已加入错题本", "success");
      if (typeof opts.onChanged === "function") opts.onChanged(id, resUnknown);
      return;
    }

    if (action === "remove") {
      if (typeof opts.onRemove === "function" && opts.onRemove(id) === false) return;
      MD.store.clearProblemRecord(id);
      toast("已移出错题本", "info");
      if (typeof opts.onChanged === "function") opts.onChanged(id, "removed");
      return;
    }
  }

  /**
   * 绑定题目列表的点击行为。可在同一容器上重复调用（只绑定一次监听器，更新 opts）。
   */
  function mountProblemList(container, opts) {
    if (!container) return;
    container.__mdOpts = opts || {};
    if (container.__mdBound) return;
    container.__mdBound = true;
    container.addEventListener("click", function (ev) {
      handleProblemListClick(ev, container);
    });
  }

  MD.icon = icon;

  MD.ui = {
    icon: icon,
    toast: toast,
    openModal: openModal,
    closeModal: closeModal,
    confirm: confirmDialog,
    btnClass: btnClass,
    themeSetting: themeSetting,
    resolveTheme: resolveTheme,
    applyTheme: applyTheme,
    toggleTheme: toggleTheme,
    initTheme: initTheme,
    applyFontSize: applyFontSize,
    initFontSize: initFontSize,
    showStorageBanner: showStorageBanner,
    examInfo: examInfo,
    examInlineText: examInlineText,
    labelForHash: labelForHash,
    returnLink: returnLink,
    courseChip: courseChip,
    difficultyChip: difficultyChip,
    typeChip: typeChip,
    chapterChip: chapterChip,
    tagChip: tagChip,
    verifiedChip: verifiedChip,
    statusBadge: statusBadge,
    emptyState: emptyState,
    pageHead: pageHead,
    progressBar: progressBar,
    formatArchiveDate: formatArchiveDate,
    problemCardHtml: problemCardHtml,
    mountProblemList: mountProblemList,
    renderPanel: renderPanel,
  };
})();
