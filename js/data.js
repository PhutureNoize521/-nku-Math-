/* 拾级 · 数学复习台 — 数据索引、筛选与统计辅助（基于 window.STUDY_DATA） */
(function () {
  "use strict";
  window.MD = window.MD || {};
  var MD = window.MD;
  var U = MD.util;

  var raw = window.STUDY_DATA || null;
  var DIFFICULTY_ORDER = ["basic", "standard", "advanced"];
  var DIFFICULTY_META = {
    basic: { label: "基础", cls: "diff-basic" },
    standard: { label: "标准", cls: "diff-standard" },
    advanced: { label: "拔高", cls: "diff-advanced" },
  };
  var PROBLEM_MODES = ["all", "unseen", "unknown", "known"];
  var MODE_LABELS = {
    all: "全部题目",
    unseen: "未做过",
    unknown: "错题本",
    known: "已掌握",
  };
  var PROBLEM_FILTER_KEYS = ["course", "chapter", "difficulty", "type", "tag", "q"];
  var PRACTICE_FILTER_KEYS = ["mode", "course", "chapter", "difficulty", "type", "tag", "q"];
  var NONE_CHAPTER = "__none__";
  var NONE_CHAPTER_LABEL = "未分章";

  function normalizePath(p) {
    return U.normalizePath(p);
  }

  function build() {
    var courses = (raw && raw.courses) || [];
    var notes = (raw && raw.notes) || [];
    var problems = (raw && raw.problems) || [];
    var archive = (raw && raw.archive) || { available: false, entries: [] };
    var papersRaw = (raw && raw.papers) || [];
    var papersInfo = (raw && raw.papersInfo) || {
      available: papersRaw.length > 0,
      count: papersRaw.length,
      filesCopied: 0,
      indexFile: "data/papers-index.json",
    };

    var courseById = new Map();
    var courseOrder = new Map();
    courses.forEach(function (c, i) {
      courseById.set(c.id, c);
      courseOrder.set(c.id, i);
    });
    var courseIndex = function (id) {
      return courseOrder.has(id) ? courseOrder.get(id) : 999;
    };

    var sortedNotes = notes.slice().sort(function (a, b) {
      var ca = courseIndex(a.course);
      var cb = courseIndex(b.course);
      if (ca !== cb) return ca - cb;
      var ka = a.kind === "problem-doc" ? 1 : 0;
      var kb = b.kind === "problem-doc" ? 1 : 0;
      if (ka !== kb) return ka - kb;
      return (a.order || 0) - (b.order || 0);
    });
    var sortedProblems = problems.slice().sort(function (a, b) {
      var ca = courseIndex(a.course);
      var cb = courseIndex(b.course);
      if (ca !== cb) return ca - cb;
      return (a.order || 0) - (b.order || 0);
    });

    var noteById = new Map();
    var noteBySourcePath = new Map();
    sortedNotes.forEach(function (n) {
      noteById.set(n.id, n);
      if (n.sourcePath) noteBySourcePath.set(normalizePath(n.sourcePath), n.id);
    });
    var problemById = new Map();
    var problemIndex = new Map();
    sortedProblems.forEach(function (p, i) {
      problemById.set(p.id, p);
      problemIndex.set(p.id, i);
    });

    // 文本检索缓存
    var haystackCache = new Map();
    function haystack(p) {
      if (haystackCache.has(p.id)) return haystackCache.get(p.id);
      var s = [p.id, p.title, p.chapter, p.type, p.source, p.stem, p.answer, p.solution, (p.tags || []).join(" ")]
        .join("\n")
        .toLowerCase();
      haystackCache.set(p.id, s);
      return s;
    }

    function courseProblems(courseId) {
      if (!courseId) return sortedProblems;
      return sortedProblems.filter(function (p) {
        return p.course === courseId;
      });
    }

    function facets(courseId) {
      var list = courseProblems(courseId);
      var chapterMap = new Map();
      var typeMap = new Map();
      var tagMap = new Map();
      var diffMap = new Map();
      DIFFICULTY_ORDER.forEach(function (d) {
        diffMap.set(d, 0);
      });
      list.forEach(function (p) {
        var ck = p.chapter || NONE_CHAPTER;
        chapterMap.set(ck, (chapterMap.get(ck) || 0) + 1);
        if (p.type) typeMap.set(p.type, (typeMap.get(p.type) || 0) + 1);
        (p.tags || []).forEach(function (t) {
          tagMap.set(t, (tagMap.get(t) || 0) + 1);
        });
        if (diffMap.has(p.difficulty)) diffMap.set(p.difficulty, diffMap.get(p.difficulty) + 1);
      });
      var chapters = [];
      chapterMap.forEach(function (count, value) {
        chapters.push({ value: value, label: value === NONE_CHAPTER ? NONE_CHAPTER_LABEL : value, count: count });
      });
      var types = [];
      typeMap.forEach(function (count, value) {
        types.push({ value: value, label: value, count: count });
      });
      var tags = [];
      tagMap.forEach(function (count, value) {
        tags.push({ value: value, label: value, count: count });
      });
      tags.sort(function (a, b) {
        if (b.count !== a.count) return b.count - a.count;
        return a.label.localeCompare(b.label, "zh-Hans-CN");
      });
      var difficulties = DIFFICULTY_ORDER.filter(function (d) {
        return diffMap.get(d) > 0;
      }).map(function (d) {
        return { value: d, label: DIFFICULTY_META[d].label, count: diffMap.get(d) };
      });
      return { chapters: chapters, types: types, tags: tags, difficulties: difficulties, total: list.length };
    }

    // 合法值集合，用于清洗 URL 参数（防止手改 URL 后出现莫名的空结果）
    var allFacets = facets("");
    var validCourseIds = new Set(courses.map(function (c) { return c.id; }));
    var validChapters = new Set(allFacets.chapters.map(function (x) { return x.value; }));
    var validTypes = new Set(allFacets.types.map(function (x) { return x.value; }));
    var validTags = new Set(allFacets.tags.map(function (x) { return x.value; }));
    var validDiffs = new Set(allFacets.difficulties.map(function (x) { return x.value; }));

    function normalizeFilters(input) {
      var src = input || {};
      var course = src.course && validCourseIds.has(src.course) ? src.course : "";
      var chapter = src.chapter && validChapters.has(src.chapter) ? src.chapter : "";
      var difficulty = src.difficulty && validDiffs.has(src.difficulty) ? src.difficulty : "";
      var type = src.type && validTypes.has(src.type) ? src.type : "";
      var tag = src.tag && validTags.has(src.tag) ? src.tag : "";
      var q = typeof src.q === "string" ? src.q.trim() : "";
      var mode = src.mode && PROBLEM_MODES.indexOf(src.mode) >= 0 ? src.mode : "all";
      return { course: course, chapter: chapter, difficulty: difficulty, type: type, tag: tag, q: q, mode: mode };
    }

    function queryTokens(q) {
      return String(q || "")
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean);
    }

    function filterProblems(filters) {
      var f = normalizeFilters(filters);
      var tokens = queryTokens(f.q);
      return sortedProblems.filter(function (p) {
        if (f.course && p.course !== f.course) return false;
        if (f.chapter && (p.chapter || NONE_CHAPTER) !== f.chapter) return false;
        if (f.difficulty && p.difficulty !== f.difficulty) return false;
        if (f.type && p.type !== f.type) return false;
        if (f.tag && (p.tags || []).indexOf(f.tag) === -1) return false;
        if (tokens.length) {
          var h = haystack(p);
          for (var i = 0; i < tokens.length; i++) {
            if (h.indexOf(tokens[i]) === -1) return false;
          }
        }
        if (f.mode && f.mode !== "all") {
          var rec = MD.store ? MD.store.getProblemRecord(p.id) : null;
          if (f.mode === "unseen" && rec) return false;
          if (f.mode === "unknown" && !(rec && rec.status === "unknown")) return false;
          if (f.mode === "known" && !(rec && rec.status === "known")) return false;
        }
        return true;
      });
    }

    function filterNotes(filters) {
      var src = filters || {};
      var course = src.course && validCourseIds.has(src.course) ? src.course : "";
      var q = typeof src.q === "string" ? src.q.trim() : "";
      var tokens = queryTokens(q);
      var out = [];
      sortedNotes.forEach(function (n) {
        if (course && n.course !== course) return;
        if (!tokens.length) {
          out.push({ note: n, bodyMatch: false });
          return;
        }
        var meta = [n.title, n.docTitle, n.summary, (n.headings || []).map(function (h) { return h.text; }).join(" ")]
          .join("\n")
          .toLowerCase();
        var allInMeta = tokens.every(function (t) {
          return meta.indexOf(t) !== -1;
        });
        if (allInMeta) {
          out.push({ note: n, bodyMatch: false });
          return;
        }
        var body = String(n.markdown || "").toLowerCase();
        var allInBody = tokens.every(function (t) {
          return body.indexOf(t) !== -1;
        });
        if (allInBody) out.push({ note: n, bodyMatch: true });
      });
      return out;
    }

    function filtersFromParams(params, includeMode) {
      var p = params || new URLSearchParams("");
      var obj = {
        course: p.get("course") || "",
        chapter: p.get("chapter") || "",
        difficulty: p.get("difficulty") || "",
        type: p.get("type") || "",
        tag: p.get("tag") || "",
        q: p.get("q") || "",
      };
      if (includeMode) obj.mode = p.get("mode") || "all";
      return normalizeFilters(obj);
    }

    function problemParams(filters) {
      var f = normalizeFilters(filters);
      var sp = new URLSearchParams();
      PROBLEM_FILTER_KEYS.forEach(function (k) {
        if (f[k]) sp.set(k, f[k]);
      });
      return sp;
    }

    function practiceParams(filters) {
      var f = normalizeFilters(filters);
      var sp = new URLSearchParams();
      PRACTICE_FILTER_KEYS.forEach(function (k) {
        if (k === "mode") {
          if (f.mode && f.mode !== "all") sp.set("mode", f.mode);
        } else if (f[k]) sp.set(k, f[k]);
      });
      return sp;
    }

    function notesForCourse(courseId, kind) {
      return sortedNotes.filter(function (n) {
        if (courseId && n.course !== courseId) return false;
        if (kind && n.kind !== kind) return false;
        return true;
      });
    }

    function notesByCourse(courseId) {
      var list = notesForCourse(courseId);
      return {
        notes: list.filter(function (n) { return n.kind !== "problem-doc"; }),
        problemDocs: list.filter(function (n) { return n.kind === "problem-doc"; }),
      };
    }

    function courseShort(id) {
      var c = courseById.get(id);
      return c ? c.shortTitle || c.title : id;
    }

    function courseTitle(id) {
      var c = courseById.get(id);
      return c ? c.title : id;
    }

    function courseColor(id) {
      var c = courseById.get(id);
      return c ? c.color || "#2563eb" : "#2563eb";
    }

    function archiveEntries() {
      return (archive && archive.entries) || [];
    }

    // ---- 资料库（真题 / 讲义 / 作业） ----
    var PAPER_FILTER_KEYS = ["course", "school", "year", "type", "answers", "q"];
    var sortedPapers = papersRaw.slice().sort(function (a, b) {
      return (a.order || 0) - (b.order || 0);
    });
    var papersHayCache = new Map();
    function papersHaystack(p) {
      if (papersHayCache.has(p.id)) return papersHayCache.get(p.id);
      var s = [p.id, p.sourceId, p.title, p.school, p.course, p.courseLabel, p.year, p.type, p.source, p.tags || ""]
        .join("\n")
        .toLowerCase();
      papersHayCache.set(p.id, s);
      return s;
    }
    function buildPaperFacets() {
      var courseMap = new Map();
      var schoolMap = new Map();
      var yearMap = new Map();
      var typeMap = new Map();
      var answersCount = { yes: 0, no: 0, unknown: 0 };
      courses.forEach(function (c) {
        courseMap.set(c.id, 0);
      });
      var otherCount = 0;
      sortedPapers.forEach(function (p) {
        if (p.courseId) courseMap.set(p.courseId, (courseMap.get(p.courseId) || 0) + 1);
        else otherCount += 1;
        if (p.school) schoolMap.set(p.school, (schoolMap.get(p.school) || 0) + 1);
        if (p.year) yearMap.set(p.year, (yearMap.get(p.year) || 0) + 1);
        if (p.type) typeMap.set(p.type, (typeMap.get(p.type) || 0) + 1);
        if (p.answers === true) answersCount.yes += 1;
        else if (p.answers === false) answersCount.no += 1;
        else answersCount.unknown += 1;
      });
      var paperCourses = [];
      courses.forEach(function (c) {
        var cnt = courseMap.get(c.id) || 0;
        if (cnt > 0) paperCourses.push({ value: c.id, label: c.shortTitle || c.title, count: cnt, color: c.color });
      });
      if (otherCount > 0) paperCourses.push({ value: "__other__", label: "其他", count: otherCount, color: "#6b7280" });
      var schools = [];
      schoolMap.forEach(function (count, value) {
        schools.push({ value: value, label: value, count: count });
      });
      schools.sort(function (a, b) {
        if (b.count !== a.count) return b.count - a.count;
        return a.label.localeCompare(b.label, "zh-Hans-CN");
      });
      var years = [];
      yearMap.forEach(function (count, value) {
        years.push({ value: value, label: value, count: count });
      });
      var yearStart = function (v) {
        var m = /(\d{4})/.exec(v);
        return m ? Number(m[1]) : 0;
      };
      years.sort(function (a, b) {
        var d = yearStart(b.value) - yearStart(a.value);
        if (d !== 0) return d;
        return b.value.localeCompare(a.value, "zh-Hans-CN");
      });
      var types = [];
      typeMap.forEach(function (count, value) {
        types.push({ value: value, label: value, count: count });
      });
      types.sort(function (a, b) {
        if (b.count !== a.count) return b.count - a.count;
        return a.label.localeCompare(b.label, "zh-Hans-CN");
      });
      return {
        total: sortedPapers.length,
        courses: paperCourses,
        schools: schools,
        years: years,
        types: types,
        answers: answersCount,
      };
    }
    var paperFacets = buildPaperFacets();
    var paperValid = {
      courses: new Set(paperFacets.courses.map(function (x) { return x.value; })),
      schools: new Set(paperFacets.schools.map(function (x) { return x.value; })),
      years: new Set(paperFacets.years.map(function (x) { return x.value; })),
      types: new Set(paperFacets.types.map(function (x) { return x.value; })),
      answers: new Set(["yes", "no", "unknown"]),
    };
    var PAPER_ANSWER_LABELS = { yes: "含答案", no: "无答案", unknown: "答案未注明" };
    function normalizePaperFilters(input) {
      var src = input || {};
      return {
        course: src.course && paperValid.courses.has(src.course) ? src.course : "",
        school: src.school && paperValid.schools.has(src.school) ? src.school : "",
        year: src.year && paperValid.years.has(src.year) ? src.year : "",
        type: src.type && paperValid.types.has(src.type) ? src.type : "",
        answers: src.answers && paperValid.answers.has(src.answers) ? src.answers : "",
        q: typeof src.q === "string" ? src.q.trim() : "",
      };
    }
    function filterPapers(filters) {
      var f = normalizePaperFilters(filters);
      var tokens = queryTokens(f.q);
      return sortedPapers.filter(function (p) {
        if (f.course) {
          if (f.course === "__other__") {
            if (p.courseId) return false;
          } else if (p.courseId !== f.course) return false;
        }
        if (f.school && p.school !== f.school) return false;
        if (f.year && p.year !== f.year) return false;
        if (f.type && p.type !== f.type) return false;
        if (f.answers === "yes" && p.answers !== true) return false;
        if (f.answers === "no" && p.answers !== false) return false;
        if (f.answers === "unknown" && p.answers !== null && p.answers !== undefined) return false;
        if (tokens.length) {
          var hay = papersHaystack(p);
          for (var i = 0; i < tokens.length; i++) {
            if (hay.indexOf(tokens[i]) === -1) return false;
          }
        }
        return true;
      });
    }
    function papersFromParams(params) {
      var p = params || new URLSearchParams("");
      return normalizePaperFilters({
        course: p.get("course") || "",
        school: p.get("school") || "",
        year: p.get("year") || "",
        type: p.get("type") || "",
        answers: p.get("answers") || "",
        q: p.get("q") || "",
      });
    }
    function papersParams(filters) {
      var f = normalizePaperFilters(filters);
      var sp = new URLSearchParams();
      PAPER_FILTER_KEYS.forEach(function (k) {
        if (f[k]) sp.set(k, f[k]);
      });
      return sp;
    }
    function papersForCourse(courseId) {
      return sortedPapers.filter(function (p) {
        return p.courseId === courseId;
      });
    }

    return {
      available: true,
      raw: raw,
      generatedAt: raw.generatedAt || "",
      appVersion: raw.appVersion || "",
      meta: raw.meta || {},
      courses: courses,
      notes: sortedNotes,
      problems: sortedProblems,
      archive: archive,
      archiveEntries: archiveEntries,
      papers: sortedPapers,
      papersInfo: papersInfo,
      paperFacets: paperFacets,
      filterPapers: filterPapers,
      papersFromParams: papersFromParams,
      papersParams: papersParams,
      normalizePaperFilters: normalizePaperFilters,
      papersForCourse: papersForCourse,
      PAPER_ANSWER_LABELS: PAPER_ANSWER_LABELS,
      courseById: courseById,
      noteById: noteById,
      problemById: problemById,
      problemIndex: problemIndex,
      noteBySourcePath: noteBySourcePath,
      courseIndex: courseIndex,
      courseShort: courseShort,
      courseTitle: courseTitle,
      courseColor: courseColor,
      notesForCourse: notesForCourse,
      notesByCourse: notesByCourse,
      facets: facets,
      filterProblems: filterProblems,
      filterNotes: filterNotes,
      filtersFromParams: filtersFromParams,
      problemParams: problemParams,
      practiceParams: practiceParams,
      normalizeFilters: normalizeFilters,
      DIFFICULTY_META: DIFFICULTY_META,
      DIFFICULTY_ORDER: DIFFICULTY_ORDER,
      PROBLEM_MODES: PROBLEM_MODES,
      MODE_LABELS: MODE_LABELS,
      NONE_CHAPTER: NONE_CHAPTER,
      NONE_CHAPTER_LABEL: NONE_CHAPTER_LABEL,
      validCourseIds: validCourseIds,
    };
  }

  MD.data = raw ? build() : { available: false };
})();
