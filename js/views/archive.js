/* 拾级 · 数学复习台 — 本次长对话上下文页 */
(function () {
  "use strict";
  var MD = window.MD;
  MD.views = MD.views || {};

  MD.views.archive = function (root, ctx) {
    var data = MD.data;
    var ui = MD.ui;
    var U = MD.util;
    var esc = U.escapeHtml;
    var archive = data.archive || { available: false, entry: null, entries: [] };
    var entries = archive.entries || [];
    var entry = archive.entry || "";

    function entryCard(e) {
      var target = e.external ? ' target="_blank" rel="noopener noreferrer"' : ' target="_blank" rel="noopener"';
      var tags = (e.tags || [])
        .slice(0, 6)
        .map(function (t) {
          return ui.tagChip(t);
        })
        .join("");
      return (
        '<a class="archive-item card" href="' +
        esc(e.href) +
        '"' +
        target +
        ">" +
        '<div class="archive-item-main">' +
        '<div class="archive-item-meta">' +
        (e.date ? '<span class="archive-date">' + MD.icon("calendar", 13) + esc(ui.formatArchiveDate(e.date)) + "</span>" : "") +
        (e.active ? '<span class="chip chip-verified">' + MD.icon("clock", 12) + "进行中</span>" : "") +
        (e.updatedAt && e.updatedAt !== e.date
          ? '<span class="archive-count" title="最近活动">' + MD.icon("refresh", 12) + "最近活动 " + esc(ui.formatArchiveDate(e.updatedAt)) + "</span>"
          : "") +
        (e.course ? ui.courseChip(e.course) : "") +
        (e.messageCount ? '<span class="archive-count">' + MD.icon("list", 13) + esc(String(e.messageCount)) + " 条对话消息</span>" : "") +
        (e.external ? '<span class="chip chip-type">' + MD.icon("external", 12) + "外部链接</span>" : "") +
        "</div>" +
        '<h3 class="archive-title">' +
        esc(e.title || "未命名对话") +
        "</h3>" +
        (e.summary ? '<p class="archive-summary">' + esc(e.summary) + "</p>" : "") +
        (tags ? '<div class="archive-tags">' + tags + "</div>" : "") +
        "</div>" +
        '<span class="archive-arrow">' +
        MD.icon("external", 17) +
        "</span></a>"
      );
    }

    var html =
      '<section class="page archive-page">' +
      ui.pageHead({
        eyebrow: "CONTEXT",
        title: "本次对话",
        sub: "当前这条长对话的离线记录，用来保留复习上下文；只包含本次对话里你与助手的可见文字，不收录其他聊天。",
        actions: entry
          ? '<a class="btn btn-primary" href="' +
            esc(entry) +
            '" target="_blank" rel="noopener">' +
            MD.icon("external", 16) +
            "打开本次对话</a>"
          : "",
      });

    if (archive.available) {
      html +=
        '<div class="archive-overview card">' +
        '<div class="archive-overview-icon">' +
        MD.icon("archive", 26) +
        "</div>" +
        '<div class="archive-overview-body"><h3>' +
        (entries.length ? "本次长对话已归档" : "记录文件已复制") +
        "</h3><p>" +
        (archive.hasIndexHtml
          ? "本次对话页面为 <code>archive/index.html</code>，已随站点复制到 <code>site/archive/</code>，点击即可离线打开。"
          : "记录目录已复制到 <code>site/archive/</code>，但没有找到 <code>index.html</code>，因此只提供文件浏览与下方索引。") +
        "</p></div>" +
        '<div class="archive-overview-actions">' +
        (entry
          ? '<a class="btn btn-soft btn-sm" href="' +
            esc(entry) +
            '" target="_blank" rel="noopener">' +
            MD.icon("folder", 15) +
            "打开记录" +
            "</a>"
          : "") +
        "</div></div>";

      if (entries.length) {
        html +=
          '<div class="section-head"><div><p class="eyebrow">CURRENT</p><h2>本次对话</h2></div><p class="section-sub">' +
          (archive.hasIndexJson ? "来自 archive/index.json" : "由记录目录自动扫描生成") +
          "；点击在新标签页打开。</p></div>" +
          '<div class="archive-list">' +
          entries.map(entryCard).join("") +
          "</div>";
      } else {
        html += ui.emptyState({
          icon: "archive",
          title: "本次对话还没有生成记录",
          text:
            "记录目录存在，但没有 <code>index.json</code>，也没有扫描到 HTML 对话文件。运行 <code>node tools/export-sessions.mjs</code> 重新导出，然后重新构建站点。",
          actions: '<a class="btn btn-sm" href="#/home">返回首页</a>',
        });
      }

      html +=
        '<div class="notice notice-info archive-note">' +
        MD.icon("info", 15) +
        " 维护提示：本次对话记录由 <code>tools/export-sessions.mjs</code> 生成到 <code>archive/</code>（只导出当前长对话）；更新后重新运行 <code>node scripts/build.mjs</code>，这里的入口与 <code>site/archive/</code> 会同步刷新。" +
        "</div>";
    } else {
      html +=
        ui.emptyState({
          icon: "archive",
          title: "本次对话记录还没有生成",
          text:
            "当记录工具把独立 HTML 写入 <code>archive/</code> 后，重新构建站点，这里就会自动出现本次对话入口。<br>推荐顺序：先导出本次对话，再构建平台。",
          actions: '<a class="btn btn-sm" href="#/home">返回首页</a><a class="btn btn-sm btn-ghost" href="#/settings">查看构建说明</a>',
        }) +
        '<div class="archive-steps card">' +
        "<h3>生成记录的两步</h3>" +
        '<ol class="steps">' +
        "<li><code>node tools/export-sessions.mjs</code><span>把本次长对话导出为独立 HTML 与 <code>archive/index.json</code>（只含可见文字，不含系统提示与密钥）</span></li>" +
        "<li><code>node scripts/build.mjs</code><span>重新构建平台，自动复制 <code>archive/</code> 到 <code>site/archive/</code> 并生成索引</span></li>" +
        "</ol>" +
        '<p class="muted">完成后，首页的“本次长对话”卡片、顶部导航的“对话”与这里都会出现入口。</p>' +
        "</div>";
    }

    html += "</section>";
    root.innerHTML = html;
    return null;
  };
})();
