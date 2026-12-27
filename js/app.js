/* 拾级 · 数学复习台 — 启动、导航、哈希路由与页脚 */
(function () {
  "use strict";
  window.MD = window.MD || {};
  var MD = window.MD;
  var U = MD.util;
  var ui = MD.ui;
  MD.state = MD.state || { detailReturn: null };

  var NAV = [
    { key: "home", label: "首页", icon: "home", hash: "#/home" },
    { key: "notes", label: "笔记", icon: "notes", hash: "#/notes" },
    { key: "problems", label: "题库", icon: "problems", hash: "#/problems" },
    { key: "practice", label: "刷题", icon: "practice", hash: "#/practice" },
    { key: "papers", label: "资料", icon: "library", hash: "#/papers" },
    { key: "mistakes", label: "错题本", icon: "mistakes", hash: "#/mistakes" },
      { key: "archive", label: "对话", icon: "archive", hash: "#/archive" },
    { key: "settings", label: "设置", icon: "settings", hash: "#/settings" },
  ];

  var ROUTES = [
    { name: "home", nav: "home", title: "首页", view: "home", pattern: /^\/home$/ },
    { name: "notes", nav: "notes", title: "笔记与专题题解", view: "notes", pattern: /^\/notes$/ },
    { name: "note", nav: "notes", title: "笔记", view: "note", pattern: /^\/note\/([^/]+)$/ },
    { name: "problems", nav: "problems", title: "题库", view: "problems", pattern: /^\/problems$/ },
    { name: "problem", nav: "problems", title: "题目", view: "problem", pattern: /^\/problem\/([^/]+)$/ },
    { name: "practice", nav: "practice", title: "随机刷题", view: "practice", pattern: /^\/practice$/ },
    { name: "papers", nav: "papers", title: "资料库", view: "papers", pattern: /^\/papers$/ },
    { name: "mistakes", nav: "mistakes", title: "错题本", view: "mistakes", pattern: /^\/mistakes$/ },
      { name: "archive", nav: "archive", title: "本次对话", view: "archive", pattern: /^\/archive$/ },
    { name: "settings", nav: "settings", title: "设置", view: "settings", pattern: /^\/settings$/ },
  ];

  var currentCleanup = null;
  var currentRoute = null;
  var prevHash = null;
  var viewEl = null;

  function isDetailRoute(name) {
    return name === "note" || name === "problem";
  }

  function renderHeader() {
    var html =
      '<div class="header-inner container">' +
      '<a class="brand" href="#/home" aria-label="拾级 · 数学复习台 首页">' +
      '<span class="brand-mark" aria-hidden="true">∑</span>' +
      '<span class="brand-text"><span class="brand-name">拾级</span><span class="brand-subtitle">数学复习台</span></span>' +
      "</a>" +
      '<nav class="site-nav" aria-label="主导航">' +
      NAV.map(function (n) {
        return (
          '<a class="nav-link" href="' +
          n.hash +
          '" data-nav="' +
          n.key +
          '">' +
          MD.icon(n.icon, 18) +
          "<span>" +
          n.label +
          "</span></a>"
        );
      }).join("") +
      "</nav>" +
      '<div class="header-actions">' +
      '<button type="button" class="icon-btn theme-toggle" data-theme-toggle aria-label="切换深浅色主题" title="切换深浅色主题">' +
      MD.icon("sun", 19, "theme-icon theme-icon-sun") +
      MD.icon("moon", 19, "theme-icon theme-icon-moon") +
      "</button>" +
      "</div>" +
      "</div>";
    var header = document.getElementById("site-header");
    if (header) header.innerHTML = html;
  }

  function renderFooter() {
    var data = MD.data;
    var counts = (data.meta && data.meta.counts) || {};
    var vendor = (data.meta && data.meta.vendor) || {};
    var archive = data.archive || {};
    var el = document.getElementById("site-footer");
    if (!el) return;
    el.innerHTML =
      '<div class="footer-inner container">' +
      '<div class="footer-brand"><span class="brand-mark brand-mark-sm" aria-hidden="true">∑</span><div><strong>拾级 · 数学复习台</strong><span class="footer-tag">完全离线 · 学习记录只存本机</span></div></div>' +
      '<div class="footer-cols">' +
      '<div><span class="footer-label">内容</span><span>笔记 ' +
      (counts.notes != null ? counts.notes : 0) +
      " 篇 · 专题题解 " +
      (counts.problemDocs != null ? counts.problemDocs : 0) +
      " 篇 · 题目 " +
      (counts.problems != null ? counts.problems : 0) +
      " 道 · 资料 " +
      (counts.papers != null ? counts.papers : 0) +
      " 份 · 对话 " +
      (archive.available ? (counts.archiveEntries || 0) + " 条" : "未生成") +
      "</span></div>" +
      '<div><span class="footer-label">构建</span><span>' +
      U.escapeHtml(U.formatDateTime(data.generatedAt) || "—") +
      " · v" +
      U.escapeHtml(data.appVersion || "—") +
      (vendor.marked ? " · marked " + U.escapeHtml(vendor.marked) : "") +
      (vendor.katex ? " · KaTeX " + U.escapeHtml(vendor.katex) : "") +
      "</span></div>" +
      '<div><span class="footer-label">说明</span><span>个人复习工具，非学校官方平台；考试时间与范围以教务和任课教师通知为准。</span></div>' +
      "</div>" +
  '<div class="footer-links"><a href="#/settings">设置与导出</a><span class="footer-dot">·</span><a href="#/papers">资料库</a><span class="footer-dot">·</span><a href="#/archive">本次对话</a><span class="footer-dot">·</span><a href="#/home">回到首页</a></div>' +
      "</div>";
  }

  function updateNav(navKey) {
    Array.prototype.forEach.call(document.querySelectorAll(".nav-link"), function (a) {
      var active = navKey && a.getAttribute("data-nav") === navKey;
      a.classList.toggle("is-active", !!active);
      if (active) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }

  function cleanupCurrent() {
    if (currentCleanup) {
      try {
        currentCleanup();
      } catch (err) {
        if (window.console) console.error("[cleanup]", err);
      }
      currentCleanup = null;
    }
  }

  function notFoundHtml(parsed) {
    return (
      '<section class="page">' +
      ui.emptyState({
        icon: "compass",
        title: "页面不存在",
        text: "没有找到 <code>#" + U.escapeHtml(parsed.path || "") + "</code> 对应的页面，可能是链接写错了。",
        actions: '<a class="btn btn-primary btn-sm" href="#/home">回到首页</a><a class="btn btn-ghost btn-sm" href="#/notes">去读笔记</a><a class="btn btn-ghost btn-sm" href="#/problems">去题库</a>',
      }) +
      "</section>"
    );
  }

  function renderRoute(parsed, opts) {
    opts = opts || {};
    var route = null;
    for (var i = 0; i < ROUTES.length; i++) {
      if (ROUTES[i].pattern.test(parsed.path)) {
        route = ROUTES[i];
        break;
      }
    }
    cleanupCurrent();
    ui.closeModal();

    // 每次路由渲染都换一个全新的 #view 容器：
    // 各视图会在 root 上绑定点击/输入监听（例如题库、刷题、错题本），复用同一容器会让旧视图的监听残留并误伤新页面。
    // 换容器后，旧监听随旧 DOM 一起被回收；window/document 级监听由视图返回的 cleanup 负责。
    var oldView = document.getElementById("view");
    var newView = document.createElement("div");
    newView.id = "view";
    newView.className = "container";
    if (oldView && oldView.parentNode) oldView.parentNode.replaceChild(newView, oldView);
    else {
      var mainEl = document.getElementById("main");
      if (mainEl) mainEl.appendChild(newView);
    }
    viewEl = newView;

    if (!route) {
      viewEl.innerHTML = notFoundHtml(parsed);
      currentRoute = { name: "notfound", nav: null, title: "页面不存在" };
      updateNav(null);
      document.title = "页面不存在 · 拾级 数学复习台";
      if (!opts.keepScroll) window.scrollTo(0, 0);
      prevHash = parsed.hash;
      return;
    }

    // 详情页记录“返回列表”的来源（仅从非详情页进入时更新）
    if (isDetailRoute(route.name)) {
      if (!currentRoute || !isDetailRoute(currentRoute.name)) {
        MD.state.detailReturn = prevHash && prevHash !== parsed.hash ? { hash: prevHash } : null;
      }
    }

    var view = MD.views && MD.views[route.view];
    if (typeof view !== "function") {
      viewEl.innerHTML = ui.emptyState({
        icon: "alert",
        title: "页面模块未加载",
        text: "前端脚本可能没有完整复制到 <code>site/js/</code>。请重新运行 <code>node scripts/build.mjs</code>。",
        actions: '<a class="btn btn-primary btn-sm" href="#/home">回到首页</a>',
      });
      currentRoute = route;
      updateNav(route.nav);
      return;
    }

    try {
      var cleanup = view(viewEl, {
        params: parsed.params,
        parts: parsed.parts,
        path: parsed.path,
        hash: parsed.hash,
        route: route,
      });
      currentCleanup = typeof cleanup === "function" ? cleanup : null;
    } catch (err) {
      if (window.console) console.error("[view]", err);
      currentCleanup = null;
      viewEl.innerHTML = ui.emptyState({
        icon: "alert",
        title: "页面渲染出错",
        text:
          "页面在渲染时遇到错误。" +
          (err && err.message ? "<br><code>" + U.escapeHtml(err.message) + "</code>" : "") +
          "<br>可以尝试刷新，或重新运行构建；若仍失败，请查看浏览器控制台。",
        actions: '<a class="btn btn-primary btn-sm" href="#/home">回到首页</a><a class="btn btn-ghost btn-sm" href="#/settings">查看构建信息</a>',
      });
    }

    currentRoute = route;
    updateNav(route.nav);
    document.title = route.title + " · 拾级 数学复习台";
    if (!opts.keepScroll) window.scrollTo(0, 0);
    prevHash = parsed.hash;
  }

  function router() {
    var parsed = U.parseHash(location.hash);
    renderRoute(parsed, {});
  }

  function rerender(opts) {
    var parsed = U.parseHash(location.hash);
    renderRoute(parsed, Object.assign({ keepScroll: true }, opts || {}));
  }

  function bootError(message) {
    var view = document.getElementById("view");
    if (!view) return;
    view.innerHTML =
      '<section class="page boot-error">' +
      '<div class="card boot-error-card">' +
      '<div class="empty-icon">' +
      MD.icon("alert", 30) +
      "</div>" +
      "<h1>页面数据没有加载</h1>" +
      "<p>" +
      message +
      "</p>" +
      '<div class="notice notice-info">' +
      MD.icon("info", 15) +
      "请在 <code>study-platform/</code> 目录运行 <code>node scripts/build.mjs</code>，然后刷新 <code>site/index.html</code>；或用 <code>start.cmd</code> 启动。</div>" +
      "</div>" +
      "</section>";
  }

  function init() {
    var headerEl = document.getElementById("site-header");
    var footerEl = document.getElementById("site-footer");
    if (!headerEl || !footerEl || !document.getElementById("view")) return;
    viewEl = document.getElementById("view");

    // 数据完整性检查
    if (!window.STUDY_DATA || !MD.data || !MD.data.available) {
      bootError("没有找到 <code>data/content.js</code>（或其中的 <code>window.STUDY_DATA</code> 为空）。这通常是因为站点还没有构建，或 <code>site/</code> 只复制了部分文件。");
      return;
    }

    MD.store.init();
    ui.initTheme();
    ui.initFontSize();
    renderHeader();
    renderFooter();

    if (!MD.store.available || MD.store.notices.length) {
      ui.showStorageBanner(
        MD.store.notices[0] || "浏览器本地存储不可用，学习记录仅在本次打开期间有效；请及时导出备份。"
      );
      MD.store.notices.slice(0, 2).forEach(function (n) {
        ui.toast(n, "warn", 4200);
      });
    }

    // 主题切换按钮（事件委托，头部重绘也不丢）
    document.addEventListener("click", function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      var toggle = t.closest("[data-theme-toggle]");
      if (!toggle) return;
      ev.preventDefault();
      ui.toggleTheme();
      if (currentRoute && currentRoute.name === "settings") rerender();
    });

    // 列表页按 “/” 快速聚焦搜索框
    document.addEventListener("keydown", function (ev) {
      if (ev.defaultPrevented || U.isModifiedEvent(ev)) return;
      if (ev.key !== "/" || U.isTypingTarget(ev.target)) return;
      if (document.querySelector(".modal-overlay")) return;
      var id = currentRoute && currentRoute.name === "notes" ? "notes-search" : currentRoute && currentRoute.name === "problems" ? "problems-search" : "";
      if (!id) return;
      var input = document.getElementById(id);
      if (input) {
        ev.preventDefault();
        input.focus();
        input.select();
      }
    });

    window.addEventListener("hashchange", router);
    if (!location.hash) {
      try {
        history.replaceState(null, "", location.pathname + location.search + "#/home");
      } catch (e) {
        location.hash = "#/home";
      }
    }
    router();
  }

  MD.router = {
    rerender: rerender,
    current: function () {
      return currentRoute;
    },
    routes: ROUTES,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
