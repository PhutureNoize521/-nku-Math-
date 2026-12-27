/* 拾级 · 数学复习台 — 通用工具（无依赖、无网络） */
(function () {
  "use strict";
  window.MD = window.MD || {};
  var MD = window.MD;

  var ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return ESC[c];
    });
  }

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function toDate(value) {
    if (value instanceof Date) return value;
    if (value == null || value === "") return null;
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
      var p = value.trim().split("-");
      return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    }
    var d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
  }

  function startOfDay(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  /** 两个日期相差的日历天数（b - a），忽略时分秒 */
  function calendarDayDiff(a, b) {
    var da = startOfDay(toDate(a));
    var db = startOfDay(toDate(b));
    if (!da || !db) return null;
    return Math.round((db.getTime() - da.getTime()) / 86400000);
  }

  var WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

  function weekdayCN(value) {
    var d = toDate(value);
    return d ? WEEKDAYS[d.getDay()] : "";
  }

  function formatDateCN(value, opts) {
    var d = toDate(value);
    if (!d) return "";
    opts = opts || {};
    var s = d.getFullYear() + "年" + (d.getMonth() + 1) + "月" + d.getDate() + "日";
    if (opts.weekday !== false) s += " " + WEEKDAYS[d.getDay()];
    return s;
  }

  function formatShortDate(value) {
    var d = toDate(value);
    if (!d) return "";
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function formatMonthDay(value) {
    var d = toDate(value);
    if (!d) return "";
    return (d.getMonth() + 1) + "月" + d.getDate() + "日";
  }

  function formatDateTime(value) {
    var d = toDate(value);
    if (!d) return "";
    return formatShortDate(d) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }

  function relativeTime(value) {
    var d = toDate(value);
    if (!d) return "";
    var now = Date.now();
    var diff = now - d.getTime();
    if (diff < 0) return formatDateTime(d);
    var minutes = Math.floor(diff / 60000);
    if (minutes < 1) return "刚刚";
    if (minutes < 60) return minutes + " 分钟前";
    var hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + " 小时前";
    var days = Math.floor(hours / 24);
    if (days === 1) return "昨天";
    if (days < 7) return days + " 天前";
    return formatShortDate(d);
  }

  function debounce(fn, wait) {
    var timer = null;
    var wrapped = function () {
      var ctx = this;
      var args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () {
        fn.apply(ctx, args);
      }, wait == null ? 120 : wait);
    };
    wrapped.cancel = function () {
      clearTimeout(timer);
    };
    return wrapped;
  }

  /** Fisher–Yates 洗牌，返回新数组 */
  function shuffle(list) {
    var arr = (list || []).slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function unique(list) {
    var seen = Object.create(null);
    var out = [];
    (list || []).forEach(function (item) {
      var key = String(item);
      if (!seen[key]) {
        seen[key] = true;
        out.push(item);
      }
    });
    return out;
  }

  /** 把路径规范成 posix 形式并解析 . / ..（保留无法回退的 ..） */
  function normalizePath(p) {
    var parts = String(p || "")
      .replace(/\\/g, "/")
      .split("/");
    var out = [];
    parts.forEach(function (part) {
      if (!part || part === ".") return;
      if (part === "..") {
        if (out.length && out[out.length - 1] !== "..") out.pop();
        else out.push("..");
      } else {
        out.push(part);
      }
    });
    return out.join("/");
  }

  function dirname(p) {
    var s = String(p || "").replace(/\\/g, "/");
    var i = s.lastIndexOf("/");
    return i < 0 ? "" : s.slice(0, i);
  }

  /** 以 basePath（某个源文件的相对路径）为基准解析相对链接 href */
  function resolveRelative(basePath, href) {
    var h = String(href || "").split("#")[0].split("?")[0];
    try {
      h = decodeURIComponent(h);
    } catch (e) {
      /* 保留原始 */
    }
    if (!h) return "";
    if (h.startsWith("/")) return normalizePath(h);
    var baseDir = dirname(basePath || "");
    return normalizePath((baseDir ? baseDir + "/" : "") + h);
  }

  function stripHtml(html) {
    return String(html || "")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, " ")
      .trim();
  }

  function formatNumber(n) {
    var num = Number(n) || 0;
    return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function percent(part, total) {
    if (!total) return 0;
    return Math.max(0, Math.min(100, Math.round((part / total) * 100)));
  }

  function isTypingTarget(el) {
    if (!el || !el.tagName) return false;
    var tag = el.tagName.toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") return true;
    if (el.isContentEditable) return true;
    return false;
  }

  function isModifiedEvent(e) {
    return e.ctrlKey || e.metaKey || e.altKey;
  }

  function safeHttpUrl(url) {
    var s = String(url || "").trim();
    return /^https?:\/\//i.test(s) ? s : "";
  }

  function readFileAsText(file) {
    return new Promise(function (resolve, reject) {
      try {
        var reader = new FileReader();
        reader.onload = function () {
          resolve(String(reader.result || ""));
        };
        reader.onerror = function () {
          reject(reader.error || new Error("读取文件失败"));
        };
        reader.readAsText(file, "utf-8");
      } catch (err) {
        reject(err);
      }
    });
  }

  /** 触发浏览器下载（file:// 下同样可用） */
  function downloadText(filename, text, mime) {
    var blob = new Blob([text], { type: (mime || "application/json") + ";charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      try {
        document.body.removeChild(a);
      } catch (e) {
        /* ignore */
      }
      URL.revokeObjectURL(url);
    }, 800);
  }

  function parseHash(hash) {
    var raw = String(hash || "").replace(/^#/, "");
    if (!raw) raw = "/home";
    if (raw.charAt(0) !== "/") raw = "/" + raw;
    var qIndex = raw.indexOf("?");
    var path = qIndex >= 0 ? raw.slice(0, qIndex) : raw;
    var query = qIndex >= 0 ? raw.slice(qIndex + 1) : "";
    var params;
    try {
      params = new URLSearchParams(query);
    } catch (e) {
      params = new URLSearchParams("");
    }
    var parts = path
      .split("/")
      .filter(function (s) {
        return s !== "";
      })
      .map(function (seg) {
        try {
          return decodeURIComponent(seg);
        } catch (e) {
          return seg;
        }
      });
    return { path: path, parts: parts, params: params, query: query, hash: "#" + raw };
  }

  function buildHash(path, params) {
    var p = String(path || "/home");
    if (p.charAt(0) !== "/") p = "/" + p;
    var qs = "";
    if (params) {
      var sp = params instanceof URLSearchParams ? params : new URLSearchParams(params);
      var str = sp.toString();
      if (str) qs = "?" + str;
    }
    return "#" + p + qs;
  }

  /** 用 replaceState 同步地址栏（不触发 hashchange，便于筛选条件刷新/分享） */
  function replaceHash(hash) {
    try {
      var url = location.pathname + location.search + hash;
      history.replaceState(null, "", url);
      return true;
    } catch (e) {
      return false;
    }
  }

  /** 只保留给定键的非空参数，便于生成干净的 URL */
  function cleanParams(source, keys) {
    var sp = new URLSearchParams();
    keys.forEach(function (k) {
      var v = source && source[k] != null ? String(source[k]).trim() : "";
      if (v) sp.set(k, v);
    });
    return sp;
  }

  function qsToObject(params, keys) {
    var out = {};
    (keys || []).forEach(function (k) {
      out[k] = params && params.get ? params.get(k) || "" : "";
    });
    return out;
  }

  MD.util = {
    escapeHtml: escapeHtml,
    escapeAttr: escapeHtml,
    pad2: pad2,
    toDate: toDate,
    startOfDay: startOfDay,
    calendarDayDiff: calendarDayDiff,
    weekdayCN: weekdayCN,
    formatDateCN: formatDateCN,
    formatShortDate: formatShortDate,
    formatMonthDay: formatMonthDay,
    formatDateTime: formatDateTime,
    relativeTime: relativeTime,
    debounce: debounce,
    shuffle: shuffle,
    unique: unique,
    normalizePath: normalizePath,
    dirname: dirname,
    resolveRelative: resolveRelative,
    stripHtml: stripHtml,
    formatNumber: formatNumber,
    percent: percent,
    isTypingTarget: isTypingTarget,
    isModifiedEvent: isModifiedEvent,
    safeHttpUrl: safeHttpUrl,
    readFileAsText: readFileAsText,
    downloadText: downloadText,
    parseHash: parseHash,
    buildHash: buildHash,
    replaceHash: replaceHash,
    cleanParams: cleanParams,
    qsToObject: qsToObject,
  };
})();
