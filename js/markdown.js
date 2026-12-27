/* 拾级 · 数学复习台 — Markdown + KaTeX 渲染管线（纯前端、离线、无 CDN）
 *
 * 设计：
 *   1. 先保护代码块/行内代码 → 2. 抽取数学（$…$、$$…$$、\(…\)、\[…\]）→ 3. 还原代码
 *   → 4. marked 解析（GFM 表格/任务列表/删除线；原始 HTML 一律转义，不执行注入）
 *   → 5. 给 h2/h3 加 id 并收集目录 → 6. 用 KaTeX 替换数学占位符 → 7. 输出目录（含公式）
 *
 * 安全：trust=false；链接只允许 http(s)/mailto/相对/锚点，其余降级为文字；图片离线不加载，显示占位。
 */
(function () {
  "use strict";
  window.MD = window.MD || {};
  var MD = window.MD;
  var U = MD.util;

  var markedReady = false;
  var katexWarned = false;

  function escapeHtml(s) {
    return U.escapeHtml(s);
  }

  function isSafeHref(href) {
    var h = String(href || "").trim();
    if (!h) return false;
    if (h.charAt(0) === "#" || h.charAt(0) === "/" || h.slice(0, 2) === "./" || h.slice(0, 3) === "../") return true;
    if (/^(https?:|mailto:)/i.test(h)) return true;
    // 相对路径（如 03-xxx.md）
    if (!/^[a-z][a-z0-9+.-]*:/i.test(h)) return true;
    return false;
  }

  function ensureMarked() {
    if (markedReady) return;
    markedReady = true;
    if (!window.marked || typeof window.marked.use !== "function") return;
    window.marked.use({
      gfm: true,
      breaks: false,
      renderer: {
        // 原始 HTML 一律转义为文本，避免内容注入（内容按纯 Markdown + LaTeX 编写）
        html: function (token) {
          var text = token && typeof token === "object" ? token.text : token;
          return escapeHtml(text == null ? "" : text);
        },
        link: function (token) {
          var href = token && token.href != null ? String(token.href) : "";
          var inner = token && token.tokens && this && this.parser ? this.parser.parseInline(token.tokens) : escapeHtml(token && token.text ? token.text : "");
          if (!isSafeHref(href)) return inner;
          var attrs = ' href="' + escapeHtml(href) + '"';
          if (token && token.title) attrs += ' title="' + escapeHtml(token.title) + '"';
          var external = /^https?:\/\//i.test(href);
          if (external) attrs += ' target="_blank" rel="noopener noreferrer"';
          return "<a" + attrs + (external ? ' class="ext-link"' : "") + ">" + inner + "</a>";
        },
        image: function (token) {
          var alt = token && (token.text || token.alt) ? token.text || token.alt : "";
          return '<span class="md-image-placeholder" title="离线平台不加载外链图片">图片：' + escapeHtml(alt || "未命名") + "</span>";
        },
      },
    });
  }

  function randomNonce() {
    return Math.random().toString(36).slice(2, 9);
  }

  // -------------------------------------------------------------------------
  // 代码保护
  // -------------------------------------------------------------------------
  function protectCode(src, nonce) {
    var tokens = [];
    function addToken(raw) {
      var token = "DSH" + nonce + "C" + tokens.length + "DSH";
      tokens.push({ token: token, raw: raw });
      return token;
    }

    // 围栏代码块（``` / ~~~）
    var lines = src.split("\n");
    var out = [];
    var i = 0;
    while (i < lines.length) {
      var m = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(lines[i]);
      if (m) {
        var fence = m[1];
        var marker = fence.charAt(0);
        var minLen = fence.length;
        var start = i;
        i += 1;
        while (i < lines.length) {
          var closeRe = marker === "`" ? new RegExp("^ {0,3}`{" + minLen + ",}\\s*$") : new RegExp("^ {0,3}~{" + minLen + ",}\\s*$");
          if (closeRe.test(lines[i])) {
            i += 1;
            break;
          }
          i += 1;
        }
        out.push(addToken(lines.slice(start, i).join("\n")));
      } else {
        out.push(lines[i]);
        i += 1;
      }
    }
    var text = out.join("\n");

    // 行内代码（`code` / ``co`de``）
    var result = "";
    var k = 0;
    while (k < text.length) {
      if (text.charAt(k) === "`") {
        var run = 1;
        while (text.charAt(k + run) === "`") run += 1;
        var j = k + run;
        var found = -1;
        while (j < text.length) {
          if (text.charAt(j) === "`") {
            var r = 1;
            while (text.charAt(j + r) === "`") r += 1;
            if (r === run) {
              found = j;
              break;
            }
            j += r;
          } else {
            j += 1;
          }
        }
        if (found !== -1) {
          result += addToken(text.slice(k, found + run));
          k = found + run;
          continue;
        }
        result += text.slice(k, k + run);
        k += run;
        continue;
      }
      result += text.charAt(k);
      k += 1;
    }
    return { text: result, tokens: tokens };
  }

  function restoreTokens(text, tokens) {
    if (!tokens || !tokens.length) return text;
    var out = text;
    for (var i = 0; i < tokens.length; i++) {
      out = out.split(tokens[i].token).join(tokens[i].raw);
    }
    return out;
  }

  // -------------------------------------------------------------------------
  // 简单宏定义：\newcommand{\R}{\mathbb R} / \def\R{...}（单行、无参数）
  // -------------------------------------------------------------------------
  function findMatchingBrace(src, openIndex) {
    var depth = 0;
    for (var i = openIndex; i < src.length; i++) {
      var ch = src.charAt(i);
      if (ch === "\\") {
        i += 1;
        continue;
      }
      if (ch === "{") depth += 1;
      else if (ch === "}") {
        depth -= 1;
        if (depth === 0) return i;
      }
    }
    return -1;
  }

  function extractMacros(src) {
    var macros = {};
    var ranges = [];
    var i = 0;
    while (i < src.length) {
      if (src.charAt(i) !== "\\") {
        i += 1;
        continue;
      }
      var rest = src.slice(i);
      var m = /^\\(?:re)?newcommand\s*\{\\([A-Za-z@]+)\}\s*/.exec(rest);
      var name = "";
      var pos = 0;
      var isDef = false;
      if (m) {
        name = m[1];
        pos = i + m[0].length;
      } else {
        var d = /^\\def\s*\\([A-Za-z@]+)\s*/.exec(rest);
        if (d) {
          name = d[1];
          pos = i + d[0].length;
          isDef = true;
        }
      }
      if (!name) {
        i += 1;
        continue;
      }
      // 带参数定义的宏（\newcommand{\foo}[1]{...}）不抽取，交给 KaTeX 在公式内自行处理
      if (textIsArgStart(src.charAt(pos))) {
        i += 1;
        continue;
      }
      if (src.charAt(pos) === "{") {
        var end = findMatchingBrace(src, pos);
        if (end !== -1) {
          var body = src.slice(pos + 1, end);
          if (!/#\d/.test(body)) {
            macros["\\" + name] = body;
            ranges.push([i, end + 1]);
            i = end + 1;
            continue;
          }
        }
      }
      if (isDef) {
        // \def\foo#1{...}：跳过参数部分
      }
      i += 1;
    }
    if (ranges.length) {
      var out = src;
      for (var r = ranges.length - 1; r >= 0; r--) {
        out = out.slice(0, ranges[r][0]) + out.slice(ranges[r][1]);
      }
      return { text: out, macros: macros };
    }
    return { text: src, macros: macros };
  }

  function textIsArgStart(ch) {
    return ch === "[";
  }

  // -------------------------------------------------------------------------
  // 数学抽取
  // -------------------------------------------------------------------------
  function findBackslashClose(src, from, closeChar) {
    var i = from;
    while (i < src.length) {
      if (src.charAt(i) === "\\") {
        var run = 1;
        while (src.charAt(i + run) === "\\") run += 1;
        var next = src.charAt(i + run);
        if (next === closeChar && run % 2 === 1) return i + run - 1;
        i += run + 1;
        continue;
      }
      i += 1;
    }
    return -1;
  }

  function findDollarDollarClose(src, from) {
    var i = from;
    while (i < src.length - 1) {
      if (src.charAt(i) === "\\") {
        var run = 1;
        while (src.charAt(i + run) === "\\") run += 1;
        if (run % 2 === 1 && src.charAt(i + run) === "$") {
          i += run + 1;
          continue;
        }
        i += run;
        continue;
      }
      if (src.charAt(i) === "$" && src.charAt(i + 1) === "$") return i;
      i += 1;
    }
    return -1;
  }

  function tryInlineDollar(src, i) {
    if (i + 1 >= src.length) return -1;
    var next = src.charAt(i + 1);
    if (/\s/.test(next) || next === "$") return -1;
    var j = i + 1;
    while (j < src.length) {
      var ch = src.charAt(j);
      if (ch === "\\") {
        j += 2;
        continue;
      }
      if (ch === "$") {
        if (j > i + 1 && !/\s/.test(src.charAt(j - 1)) && !/[0-9]/.test(src.charAt(j + 1) || "")) return j;
        return -1;
      }
      if (ch === "\n" && src.charAt(j + 1) === "\n") return -1;
      j += 1;
    }
    return -1;
  }

  function looksLikeMath(content) {
    return /[\\^_=0-9A-Za-z]/.test(content);
  }

  function extractMath(src, nonce) {
    var math = [];
    var out = "";
    var i = 0;
    function pushMath(tex, display) {
      var token = "DSH" + nonce + "M" + math.length + "DSH";
      math.push({ token: token, tex: tex, display: !!display });
      return token;
    }
    while (i < src.length) {
      var ch = src.charAt(i);
      if (ch === "\\") {
        var next = src.charAt(i + 1);
        if (next === "[" || next === "(") {
          var closeChar = next === "[" ? "]" : ")";
          var closeBackslash = findBackslashClose(src, i + 2, closeChar);
          if (closeBackslash !== -1) {
            var content = src.slice(i + 2, closeBackslash);
            if (looksLikeMath(content)) {
              out += pushMath(content, next === "[");
              i = closeBackslash + 2;
              continue;
            }
          }
        }
        // 普通转义（\$、\*、\\ 等）原样保留
        out += ch + (i + 1 < src.length ? src.charAt(i + 1) : "");
        i += 2;
        continue;
      }
      if (ch === "$") {
        if (src.charAt(i + 1) === "$") {
          var endDD = findDollarDollarClose(src, i + 2);
          if (endDD !== -1 && endDD > i + 2) {
            out += pushMath(src.slice(i + 2, endDD), true);
            i = endDD + 2;
            continue;
          }
          out += "$$";
          i += 2;
          continue;
        }
        var endD = tryInlineDollar(src, i);
        if (endD !== -1) {
          out += pushMath(src.slice(i + 1, endD), false);
          i = endD + 1;
          continue;
        }
        out += "$";
        i += 1;
        continue;
      }
      out += ch;
      i += 1;
    }
    return { text: out, math: math };
  }

  // -------------------------------------------------------------------------
  // 公式渲染与替换
  // -------------------------------------------------------------------------
  function fallbackMath(tex, display, reason) {
    return (
      '<code class="math-fallback" title="' +
      escapeHtml(reason || "公式渲染失败") +
      '">' +
      escapeHtml(display ? "$$" + tex + "$$" : tex) +
      "</code>"
    );
  }

  function renderMath(tex, display, macros) {
    if (!window.katex || typeof window.katex.renderToString !== "function") {
      return { html: fallbackMath(tex, display, "KaTeX 未加载：请确认 app/vendor/katex/ 被复制到 site/vendor/katex/"), error: true };
    }
    try {
      var html = window.katex.renderToString(tex, {
        displayMode: !!display,
        throwOnError: false,
        strict: "ignore",
        trust: false,
        output: "htmlAndMathml",
        macros: Object.assign({}, macros || {}),
      });
      var isError = /class="[^"]*katex-error/.test(html);
      if (isError && !katexWarned) {
        katexWarned = true;
        if (window.console && console.warn) console.warn("[markdown] 检测到无法解析的公式，已按 KaTeX 错误样式显示（不影响页面其他内容）。");
      }
      return { html: html, error: isError };
    } catch (err) {
      return { html: fallbackMath(tex, display, err && err.message ? err.message : "KaTeX 异常"), error: true };
    }
  }

  function substituteMath(html, mathList, macros, cache, countError) {
    if (!mathList || !mathList.length) return html;
    var out = html;
    for (var idx = 0; idx < mathList.length; idx++) {
      var item = mathList[idx];
      if (out.indexOf(item.token) === -1) continue;
      var key = (item.display ? "D" : "I") + "\u0000" + item.tex;
      var rendered = cache.get(key);
      if (!rendered) {
        rendered = renderMath(item.tex, item.display, macros);
        cache.set(key, rendered);
        if (rendered.error && countError) countError();
      }
      if (item.display) {
        var replaced = false;
        var wrapped = out.replace(new RegExp("<p>\\s*" + item.token + "\\s*</p>", "g"), function () {
          replaced = true;
          return '<div class="math-block">' + rendered.html + "</div>";
        });
        if (replaced) {
          out = wrapped;
        } else {
          out = out.split(item.token).join('<span class="math-block math-block-inline">' + rendered.html + "</span>");
        }
      } else {
        out = out.split(item.token).join(rendered.html);
      }
    }
    return out;
  }

  // -------------------------------------------------------------------------
  // 标题 id 与目录
  // -------------------------------------------------------------------------
  function addHeadingIds(html) {
    var toc = [];
    var n = 0;
    var out = html.replace(/<h([23])(?:\s[^>]*)?>([\s\S]*?)<\/h\1>/g, function (match, level, inner) {
      n += 1;
      var id = "sec-" + n;
      toc.push({ id: id, level: Number(level), raw: inner });
      return "<h" + level + ' id="' + id + '">' + inner + "</h" + level + ">";
    });
    return { html: out, toc: toc };
  }

  // -------------------------------------------------------------------------
  // 对外 API
  // -------------------------------------------------------------------------
  function prepare(markdown) {
    var src = String(markdown == null ? "" : markdown).replace(/\r\n?/g, "\n");
    var nonce = randomNonce();
    var code = protectCode(src, nonce);
    var macroRes = extractMacros(code.text);
    var mathRes = extractMath(macroRes.text, nonce);
    var mdText = restoreTokens(mathRes.text, code.tokens);
    return { mdText: mdText, math: mathRes.math, macros: macroRes.macros };
  }

  function render(markdown, opts) {
    opts = opts || {};
    if (!window.marked || typeof window.marked.parse !== "function") {
      return {
        html: '<pre class="markdown-fallback">' + escapeHtml(markdown || "") + "</pre>",
        toc: [],
        mathCount: 0,
        errors: 1,
        fallback: true,
      };
    }
    ensureMarked();
    var prep = prepare(markdown);
    var rawHtml;
    try {
      rawHtml = window.marked.parse(prep.mdText, { gfm: true, breaks: false, async: false });
    } catch (err) {
      return {
        html: '<pre class="markdown-fallback">' + escapeHtml(markdown || "") + "</pre>",
        toc: [],
        mathCount: prep.math.length,
        errors: 1,
        fallback: true,
      };
    }
    if (typeof rawHtml !== "string") rawHtml = String(rawHtml);
    var headingRes = addHeadingIds(rawHtml);
    var cache = new Map();
    var errors = 0;
    var html = substituteMath(headingRes.html, prep.math, prep.macros, cache, function () {
      errors += 1;
    });
    var toc = headingRes.toc.map(function (entry) {
      return {
        id: entry.id,
        level: entry.level,
        html: substituteMath(entry.raw, prep.math, prep.macros, cache, function () {
          errors += 1;
        }),
      };
    });
    return { html: html, toc: toc, mathCount: prep.math.length, errors: errors };
  }

  function renderInline(text) {
    var src = String(text == null ? "" : text);
    if (!window.marked || typeof window.marked.parseInline !== "function") return escapeHtml(src);
    ensureMarked();
    var prep = prepare(src);
    var raw;
    try {
      raw = window.marked.parseInline(prep.mdText);
    } catch (err) {
      return escapeHtml(src);
    }
    var cache = new Map();
    return substituteMath(String(raw), prep.math, prep.macros, cache, function () {});
  }

  function renderTitle(text) {
    var src = String(text == null ? "" : text);
    if (!src.trim()) return "";
    return renderInline(src);
  }

  function plainPreview(markdown, max) {
    var s = String(markdown == null ? "" : markdown).replace(/\r\n?/g, "\n");
    s = s.replace(/```[\s\S]*?```/g, " ").replace(/~~~[\s\S]*?~~~/g, " ");
    s = s.replace(/\$\$[\s\S]*?\$\$/g, " ").replace(/\\\[[\s\S]*?\\\]/g, " ");
    s = s.replace(/\\\([\s\S]*?\\\)/g, " ").replace(/(^|[^\\$])\$(?!\s)((?:\\.|[^$\\])+?)(?<!\s)\$/g, "$1 ");
    s = s.replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
    s = s.replace(/`([^`]+)`/g, "$1");
    s = s.replace(/^\s{0,3}(#{1,6}|[-*+]|\d+[.)]|>)\s+/gm, " ");
    s = s.replace(/[*_~|]/g, " ").replace(/<[^>]+>/g, " ");
    s = s.replace(/\s+/g, " ").trim();
    var chars = Array.from(s);
    if (chars.length > (max || 110)) return chars.slice(0, max || 110).join("") + "…";
    return s;
  }

  /**
   * 渲染后处理：把相对链接映射到站内笔记/题解；站外链接新窗口打开；无法映射的源文档链接退化为带提示的文字。
   * 也处理残留图片（离线不加载）。
   */
  function enhance(container, opts) {
    if (!container || !container.querySelectorAll) return;
    opts = opts || {};
    var basePath = opts.basePath || "";
    var noteMap = (MD.data && MD.data.noteBySourcePath) || new Map();

    var links = container.querySelectorAll("a[href]");
    Array.prototype.forEach.call(links, function (a) {
      var href = a.getAttribute("href") || "";
      if (!href) return;
      if (/^https?:\/\//i.test(href)) {
        a.setAttribute("target", "_blank");
        a.setAttribute("rel", "noopener noreferrer");
        a.classList.add("ext-link");
        return;
      }
      if (/^mailto:/i.test(href)) return;
      if (href.indexOf("#/") === 0) {
        a.classList.add("internal-link");
        return;
      }
      if (href.charAt(0) === "#") {
        replaceWithRef(a, "页内锚点（离线阅读器不跳转）：" + href);
        return;
      }
      var resolved = U.resolveRelative(basePath, href);
      var noteId = resolved ? noteMap.get(resolved) : "";
      if (noteId) {
        a.setAttribute("href", "#/note/" + encodeURIComponent(noteId));
        a.removeAttribute("target");
        a.classList.add("internal-link");
        return;
      }
      replaceWithRef(a, "源文档未随平台分发：" + (resolved || href));
    });

    var images = container.querySelectorAll("img");
    Array.prototype.forEach.call(images, function (img) {
      var alt = img.getAttribute("alt") || "";
      var span = document.createElement("span");
      span.className = "md-image-placeholder";
      span.title = "离线平台不加载外链图片";
      span.textContent = "图片：" + (alt || "未命名");
      img.replaceWith(span);
    });

    fitWideMath(container);
  }

  /**
   * 长行内公式的移动端保护：KaTeX 行内公式默认不换行，一个很长的行内公式（例如张宇题库里
   * `$\lim_{n\to\infty}...$` 整行题面）会在 390px 视口把页面撑宽。这里只对“实际超出所在块”
   * 的行内公式套一层可横向滚动的 `.math-scroll`（inline-block + max-width:100%），短公式不受影响。
   * 独立公式（`.katex-display` / `.math-block`）本身已有横向滚动，不处理。
   */
  function fitWideMath(container) {
    if (!container || !container.querySelectorAll) return;
    var kates = container.querySelectorAll(".katex");
    if (!kates.length) return;
    var cache = new Map();
    var candidates = [];
    Array.prototype.forEach.call(kates, function (el) {
      if (el.closest && el.closest(".katex-display")) return;
      if (el.closest && el.closest(".math-scroll")) return;
      var block = el.closest ? el.closest("p, li, td, th, blockquote, h1, h2, h3, h4, h5, dd, dt, figcaption") : null;
      if (!block) return;
      var info = cache.get(block);
      if (!info) {
        var cs = window.getComputedStyle(block);
        var br = block.getBoundingClientRect();
        var pl = parseFloat(cs.paddingLeft) || 0;
        var pr = parseFloat(cs.paddingRight) || 0;
        info = {
          contentWidth: br.width - pl - pr,
          contentRight: br.right - pr,
        };
        cache.set(block, info);
      }
      if (!(info.contentWidth > 0)) return; // 容器隐藏/宽度为 0：等显示后再次 enhance
      var r = el.getBoundingClientRect();
      if (r.width > info.contentWidth + 1 || r.right > info.contentRight + 1) {
        candidates.push({ el: el, info: info });
      }
    });
    candidates.forEach(function (c) {
      var el = c.el;
      if (!el.parentNode) return;
      var wrap = document.createElement("span");
      wrap.className = "math-scroll";
      wrap.title = "公式较宽，可左右滑动查看";
      el.parentNode.insertBefore(wrap, el);
      wrap.appendChild(el);
    });
  }

  function replaceWithRef(anchor, title) {
    var span = document.createElement("span");
    span.className = "ref-link";
    span.title = title;
    span.innerHTML = anchor.innerHTML + ' <span class="ref-mark" aria-hidden="true">↗</span>';
    anchor.replaceWith(span);
  }

  MD.markdown = {
    render: render,
    renderInline: renderInline,
    renderTitle: renderTitle,
    plainPreview: plainPreview,
    enhance: enhance,
    fitMath: fitWideMath,
    escapeHtml: escapeHtml,
  };
})();
