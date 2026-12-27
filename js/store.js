/* 拾级 · 数学复习台 — 学习进度存储（localStorage，可导入导出） */
(function () {
  "use strict";
  window.MD = window.MD || {};
  var MD = window.MD;
  var U = MD.util;

  var KEY = "math-study-platform:progress:v1";
  var APP_ID = "math-study-platform";
  var VERSION = 1;
  var THEMES = ["light", "dark", "system"];
  var FONT_SIZES = ["sm", "md", "lg"];
  var DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

  var state = null;
  var available = false;
  var notices = [];
  var lastError = null;

  function nowIso() {
    return new Date().toISOString();
  }

  function isPlainObject(v) {
    return v && typeof v === "object" && !Array.isArray(v);
  }

  function toInt(v, fallback) {
    var n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback || 0;
  }

  function cleanDate(value) {
    if (typeof value !== "string") return "";
    var s = value.trim();
    if (!s) return "";
    var d = new Date(s);
    return isNaN(d.getTime()) ? "" : s;
  }

  function validYmd(value) {
    if (typeof value !== "string" || !DATE_RE.test(value.trim())) return "";
    var p = value.trim().split("-");
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    if (d.getFullYear() !== Number(p[0]) || d.getMonth() !== Number(p[1]) - 1 || d.getDate() !== Number(p[2])) return "";
    return value.trim();
  }

  function defaultSettings() {
    return { theme: "system", fontSize: "md", examOverrides: {} };
  }

  function defaultPractice() {
    return { answered: 0, known: 0, wrong: 0, rounds: 0, lastAt: "" };
  }

  function defaultProgress() {
    var now = nowIso();
    return {
      app: APP_ID,
      version: VERSION,
      createdAt: now,
      updatedAt: now,
      settings: defaultSettings(),
      problems: {},
      notes: {},
      practice: defaultPractice(),
    };
  }

  function sanitizeSettings(raw) {
    var src = isPlainObject(raw) ? raw : {};
    var theme = THEMES.indexOf(src.theme) >= 0 ? src.theme : "system";
    var fontSize = FONT_SIZES.indexOf(src.fontSize) >= 0 ? src.fontSize : "md";
    var overrides = {};
    if (isPlainObject(src.examOverrides)) {
      Object.keys(src.examOverrides).forEach(function (courseId) {
        var d = validYmd(src.examOverrides[courseId]);
        if (d) overrides[String(courseId)] = d;
      });
    }
    return { theme: theme, fontSize: fontSize, examOverrides: overrides };
  }

  function sanitizeProblemRecord(raw) {
    if (!isPlainObject(raw)) return null;
    var status = raw.status === "known" || raw.status === "unknown" ? raw.status : "";
    if (!status) return null;
    return {
      status: status,
      knownCount: toInt(raw.knownCount, 0),
      wrongCount: toInt(raw.wrongCount, 0),
      lastAt: cleanDate(raw.lastAt),
      lastMode: typeof raw.lastMode === "string" ? raw.lastMode : "",
    };
  }

  function sanitizeProblemRecords(raw) {
    var out = {};
    if (!isPlainObject(raw)) return out;
    Object.keys(raw).forEach(function (id) {
      var rec = sanitizeProblemRecord(raw[id]);
      if (rec) out[String(id)] = rec;
    });
    return out;
  }

  function sanitizeNoteRecord(raw) {
    if (!isPlainObject(raw)) return null;
    return {
      read: raw.read === true,
      readAt: cleanDate(raw.readAt),
      lastOpenedAt: cleanDate(raw.lastOpenedAt),
    };
  }

  function sanitizeNoteRecords(raw) {
    var out = {};
    if (!isPlainObject(raw)) return out;
    Object.keys(raw).forEach(function (id) {
      var rec = sanitizeNoteRecord(raw[id]);
      if (rec) out[String(id)] = rec;
    });
    return out;
  }

  function sanitizePractice(raw) {
    var src = isPlainObject(raw) ? raw : {};
    return {
      answered: toInt(src.answered, 0),
      known: toInt(src.known, 0),
      wrong: toInt(src.wrong, 0),
      rounds: toInt(src.rounds, 0),
      lastAt: cleanDate(src.lastAt),
    };
  }

  function sanitizeProgress(raw) {
    var src = isPlainObject(raw) ? raw : {};
    var base = defaultProgress();
    return {
      app: APP_ID,
      version: VERSION,
      createdAt: cleanDate(src.createdAt) || base.createdAt,
      updatedAt: cleanDate(src.updatedAt) || base.updatedAt,
      settings: sanitizeSettings(src.settings),
      problems: sanitizeProblemRecords(src.problems),
      notes: sanitizeNoteRecords(src.notes),
      practice: sanitizePractice(src.practice),
    };
  }

  function storageAvailable() {
    try {
      var probe = KEY + ":probe";
      localStorage.setItem(probe, "1");
      var ok = localStorage.getItem(probe) === "1";
      localStorage.removeItem(probe);
      return ok;
    } catch (e) {
      return false;
    }
  }

  function persist() {
    state.updatedAt = nowIso();
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      lastError = null;
      return true;
    } catch (err) {
      lastError = err;
      available = false;
      if (MD.ui && MD.ui.showStorageBanner) {
        MD.ui.showStorageBanner("保存学习记录失败：浏览器本地存储不可用或已满。本次修改只在当前页面有效，请尽快导出备份。");
      }
      if (MD.ui && MD.ui.toast) MD.ui.toast("保存失败：本地存储不可用，修改仅在本次打开有效", "error");
      return false;
    }
  }

  function getData() {
    return MD.data || window.STUDY_DATA || { courses: [], notes: [], problems: [], archive: { entries: [] } };
  }

  function init() {
    state = defaultProgress();
    notices = [];
    available = storageAvailable();
    if (!available) {
      notices.push("浏览器禁用了本地存储（localStorage），学习记录仅在本次打开有效；可在“设置”中导出备份。");
      return state;
    }
    var raw = null;
    try {
      raw = localStorage.getItem(KEY);
    } catch (e) {
      available = false;
      notices.push("无法读取本地存储，学习记录仅在本次打开有效。");
      return state;
    }
    if (!raw) return state;
    try {
      var parsed = JSON.parse(raw);
      state = sanitizeProgress(parsed);
    } catch (err) {
      // 损坏数据先备份，避免直接覆盖丢失
      try {
        localStorage.setItem(KEY + ":corrupt", raw);
      } catch (e) {
        /* ignore */
      }
      state = defaultProgress();
      notices.push("检测到本地学习记录损坏，已备份旧数据并重置（设置 → 学习进度可重新导入备份）。");
    }
    return state;
  }

  function getState() {
    if (!state) state = defaultProgress();
    return state;
  }

  function getSettings() {
    return getState().settings;
  }

  function updateSettings(patch) {
    var st = getState();
    var merged = {};
    Object.keys(st.settings).forEach(function (k) {
      merged[k] = st.settings[k];
    });
    Object.keys(patch || {}).forEach(function (k) {
      merged[k] = patch[k];
    });
    st.settings = sanitizeSettings(merged);
    persist();
    return st.settings;
  }

  function setExamOverride(courseId, date) {
    var st = getState();
    var ymd = validYmd(date);
    var next = {};
    Object.keys(st.settings.examOverrides).forEach(function (k) {
      next[k] = st.settings.examOverrides[k];
    });
    if (ymd) next[courseId] = ymd;
    else delete next[courseId];
    return updateSettings({ examOverrides: next });
  }

  function clearExamOverride(courseId) {
    return setExamOverride(courseId, "");
  }

  function getProblemRecord(id) {
    return getState().problems[id] || null;
  }

  function setProblemStatus(id, status, opts) {
    if (status !== "known" && status !== "unknown") throw new Error("status 必须是 known 或 unknown");
    var st = getState();
    var prev = st.problems[id] || null;
    var now = nowIso();
    var rec = {
      status: status,
      knownCount: prev ? prev.knownCount : 0,
      wrongCount: prev ? prev.wrongCount : 0,
      lastAt: now,
      lastMode: (opts && opts.mode) || "manual",
    };
    if (status === "known") rec.knownCount += 1;
    else rec.wrongCount += 1;
    st.problems[id] = rec;
    persist();
    return { record: rec, previous: prev ? prev.status : null };
  }

  /** 再次点击同一标记会取消；返回 { status, removed, previous } */
  function toggleProblemStatus(id, status, opts) {
    var prev = getProblemRecord(id);
    if (prev && prev.status === status) {
      clearProblemRecord(id);
      return { status: null, removed: true, previous: status };
    }
    var res = setProblemStatus(id, status, opts);
    return { status: status, removed: false, previous: res.previous };
  }

  function clearProblemRecord(id) {
    var st = getState();
    if (st.problems[id]) {
      delete st.problems[id];
      persist();
    }
  }

  function openNote(id) {
    var st = getState();
    var now = nowIso();
    var prev = st.notes[id];
    if (!prev) {
      // 第一次打开：自动记为已读（并记录最近阅读时间）
      st.notes[id] = { read: true, readAt: now, lastOpenedAt: now };
    } else {
      // 已有记录：保留用户显式设置的已读/未读状态，只更新最近打开时间；
      // 否则“标记为未读”后刷新页面会立刻又被自动标回已读。
      st.notes[id] = {
        read: prev.read === true,
        readAt: prev.read === true ? prev.readAt || now : "",
        lastOpenedAt: now,
      };
    }
    persist();
    return st.notes[id];
  }

  function markNoteRead(id, read) {
    var st = getState();
    var prev = st.notes[id] || { read: false, readAt: "", lastOpenedAt: "" };
    var now = nowIso();
    st.notes[id] = {
      read: read !== false,
      readAt: read !== false ? prev.readAt || now : "",
      lastOpenedAt: prev.lastOpenedAt || now,
    };
    persist();
    return st.notes[id];
  }

  function isNoteRead(id) {
    var rec = getState().notes[id];
    return !!(rec && rec.read);
  }

  /**
   * 刷题时记录一次作答。
   * previous: 本轮中该题之前的作答（undefined / "known" / "unknown"），用于避免重复计数。
   */
  function recordPracticeAnswer(opts) {
    var problemId = opts.problemId;
    var status = opts.status;
    var previous = opts.previous;
    var st = getState();
    var rec = getProblemRecord(problemId);
    var prevStored = rec ? rec.status : null;
    var now = nowIso();
    // 更新题目状态（同 setProblemStatus）
    var nextRec = {
      status: status,
      knownCount: rec ? rec.knownCount : 0,
      wrongCount: rec ? rec.wrongCount : 0,
      lastAt: now,
      lastMode: "practice",
    };
    if (status === "known") nextRec.knownCount += 1;
    else nextRec.wrongCount += 1;
    st.problems[problemId] = nextRec;

    // 本轮统计：只在首次标记或改判时调整
    var practice = st.practice;
    if (previous !== status) {
      if (previous === undefined || previous === null || previous === "") {
        practice.answered += 1;
        if (status === "known") practice.known += 1;
        else practice.wrong += 1;
      } else if (previous === "known" && status === "unknown") {
        practice.known = Math.max(0, practice.known - 1);
        practice.wrong += 1;
      } else if (previous === "unknown" && status === "known") {
        practice.wrong = Math.max(0, practice.wrong - 1);
        practice.known += 1;
      }
      practice.lastAt = now;
    }
    persist();
    return { record: nextRec, previous: prevStored, practiceAdjusted: previous !== status };
  }

  function recordRoundStart() {
    var st = getState();
    st.practice.rounds += 1;
    st.practice.lastAt = nowIso();
    persist();
  }

  function stats() {
    var data = getData();
    var st = getState();
    var notes = data.notes || [];
    var problems = data.problems || [];
    var readDocs = notes.filter(function (n) {
      var rec = st.notes[n.id];
      return !!(rec && rec.read);
    }).length;
    var known = 0;
    var unknown = 0;
    var practiced = 0;
    problems.forEach(function (p) {
      var rec = st.problems[p.id];
      if (!rec) return;
      practiced += 1;
      if (rec.status === "known") known += 1;
      else if (rec.status === "unknown") unknown += 1;
    });
    var p = st.practice || defaultPractice();
    var accuracy = p.answered ? Math.round((p.known / p.answered) * 100) : 0;
    return {
      docsTotal: notes.length,
      noteDocsTotal: notes.filter(function (n) {
        return n.kind !== "problem-doc";
      }).length,
      readDocs: readDocs,
      problemsTotal: problems.length,
      known: known,
      unknown: unknown,
      practiced: practiced,
      practice: {
        answered: p.answered,
        known: p.known,
        wrong: p.wrong,
        rounds: p.rounds,
        accuracy: accuracy,
        lastAt: p.lastAt,
      },
    };
  }

  function mistakes() {
    var data = getData();
    var st = getState();
    return (data.problems || [])
      .filter(function (p) {
        var rec = st.problems[p.id];
        return !!(rec && rec.status === "unknown");
      })
      .map(function (p) {
        return { problem: p, record: st.problems[p.id] };
      })
      .sort(function (a, b) {
        return String(b.record.lastAt || "").localeCompare(String(a.record.lastAt || ""));
      });
  }

  function exportData() {
    var data = getData();
    return {
      app: APP_ID,
      version: VERSION,
      exportedAt: nowIso(),
      dataGeneratedAt: data.generatedAt || "",
      progress: getState(),
    };
  }

  function parseImport(input) {
    var raw = input;
    if (typeof raw === "string") {
      try {
        raw = JSON.parse(raw);
      } catch (err) {
        return { ok: false, error: "文件不是合法的 JSON：" + err.message };
      }
    }
    if (!isPlainObject(raw)) return { ok: false, error: "文件内容不是 JSON 对象，无法识别为学习进度。" };
    var warnings = [];
    var src = raw;
    var appId = raw.app || "";
    if (isPlainObject(raw.progress)) {
      src = raw.progress;
      if (raw.version != null && Number(raw.version) !== VERSION) {
        warnings.push("导出文件版本为 v" + raw.version + "，当前为 v" + VERSION + "，已尽量兼容导入。");
      }
    } else if (raw.app === APP_ID && raw.version != null && Number(raw.version) !== VERSION) {
      warnings.push("文件版本为 v" + raw.version + "，当前为 v" + VERSION + "，已尽量兼容导入。");
    }
    if (appId && appId !== APP_ID) warnings.push("文件来源标记为“" + String(appId) + "”，仍尝试按本平台格式导入。");
    var had = {
      settings: isPlainObject(src.settings),
      problems: isPlainObject(src.problems),
      notes: isPlainObject(src.notes),
      practice: isPlainObject(src.practice),
    };
    if (!had.problems && !had.notes && !had.practice && !had.settings) {
      return { ok: false, error: "没有找到 problems / notes / practice 数据，不是本平台导出的进度文件。" };
    }
    if (!had.problems && !had.notes && !had.practice) {
      return { ok: false, error: "文件只有设置项，没有学习记录（problems / notes / practice），无法导入。" };
    }
    var clean = sanitizeProgress(src);
    var data = getData();
    var dataProblemIds = {};
    (data.problems || []).forEach(function (p) {
      dataProblemIds[p.id] = true;
    });
    var dataNoteIds = {};
    (data.notes || []).forEach(function (n) {
      dataNoteIds[n.id] = true;
    });
    var problemCount = Object.keys(clean.problems).length;
    var matchedProblems = Object.keys(clean.problems).filter(function (id) {
      return dataProblemIds[id];
    }).length;
    var noteCount = Object.keys(clean.notes).length;
    var matchedNotes = Object.keys(clean.notes).filter(function (id) {
      return dataNoteIds[id];
    }).length;
    return {
      ok: true,
      data: clean,
      had: had,
      warnings: warnings.filter(Boolean),
      summary: {
        exportedAt: typeof raw.exportedAt === "string" ? raw.exportedAt : "",
        dataGeneratedAt: typeof raw.dataGeneratedAt === "string" ? raw.dataGeneratedAt : "",
        problems: problemCount,
        matchedProblems: matchedProblems,
        notes: noteCount,
        matchedNotes: matchedNotes,
        practice: clean.practice,
        hasSettings: had.settings,
        settings: clean.settings,
      },
    };
  }

  function mergeProgress(current, imported, had) {
    var next = sanitizeProgress(current);
    if (had.settings) next.settings = sanitizeSettings(imported.settings);
    if (had.problems) {
      Object.keys(imported.problems).forEach(function (id) {
        var incoming = imported.problems[id];
        var existing = next.problems[id];
        if (!existing || String(incoming.lastAt || "") >= String(existing.lastAt || "")) {
          next.problems[id] = incoming;
        }
      });
    }
    if (had.notes) {
      Object.keys(imported.notes).forEach(function (id) {
        var incoming = imported.notes[id];
        var existing = next.notes[id] || { read: false, readAt: "", lastOpenedAt: "" };
        var readAt = [existing.readAt || "", incoming.readAt || ""].sort().pop();
        var openedAt = [existing.lastOpenedAt || "", incoming.lastOpenedAt || ""].sort().pop();
        next.notes[id] = {
          read: !!(existing.read || incoming.read),
          readAt: existing.read || incoming.read ? readAt : "",
          lastOpenedAt: openedAt,
        };
      });
    }
    if (had.practice) {
      var curLast = next.practice.lastAt || "";
      var incLast = imported.practice.lastAt || "";
      if (!curLast || (incLast && incLast >= curLast)) next.practice = sanitizePractice(imported.practice);
    }
    return next;
  }

  function replaceProgress(current, imported, had) {
    var next = defaultProgress();
    next.createdAt = current.createdAt || next.createdAt;
    next.settings = had.settings ? sanitizeSettings(imported.settings) : sanitizeSettings(current.settings);
    next.problems = had.problems ? imported.problems : {};
    next.notes = had.notes ? imported.notes : {};
    next.practice = had.practice ? imported.practice : defaultPractice();
    return next;
  }

  function importProgress(input, mode) {
    var parsed = typeof input === "object" && input && input.ok !== undefined && input.data ? input : parseImport(input);
    if (!parsed.ok) return { ok: false, error: parsed.error || "导入失败" };
    var current = getState();
    var next = mode === "replace" ? replaceProgress(current, parsed.data, parsed.had) : mergeProgress(current, parsed.data, parsed.had);
    state = sanitizeProgress(next);
    persist();
    return {
      ok: true,
      mode: mode === "replace" ? "replace" : "merge",
      warnings: parsed.warnings || [],
      summary: parsed.summary,
    };
  }

  function resetLearning() {
    var st = getState();
    st.problems = {};
    st.notes = {};
    st.practice = defaultPractice();
    persist();
    return st;
  }

  /** 只清空“不会”的记录（错题本），保留已掌握记录与练习统计 */
  function clearAllMistakes() {
    var st = getState();
    var count = 0;
    Object.keys(st.problems).forEach(function (id) {
      if (st.problems[id] && st.problems[id].status === "unknown") {
        delete st.problems[id];
        count += 1;
      }
    });
    if (count) persist();
    return count;
  }

  function storageInfo() {
    var raw = "";
    try {
      raw = localStorage.getItem(KEY) || "";
    } catch (e) {
      raw = "";
    }
    return {
      available: available,
      key: KEY,
      bytes: raw ? new Blob([raw]).size : 0,
      records: {
        problems: Object.keys(getState().problems).length,
        notes: Object.keys(getState().notes).length,
      },
      updatedAt: getState().updatedAt,
    };
  }

  MD.store = {
    KEY: KEY,
    APP_ID: APP_ID,
    VERSION: VERSION,
    init: init,
    getState: getState,
    getSettings: getSettings,
    updateSettings: updateSettings,
    setExamOverride: setExamOverride,
    clearExamOverride: clearExamOverride,
    getProblemRecord: getProblemRecord,
    setProblemStatus: setProblemStatus,
    toggleProblemStatus: toggleProblemStatus,
    clearProblemRecord: clearProblemRecord,
    openNote: openNote,
    markNoteRead: markNoteRead,
    isNoteRead: isNoteRead,
    recordPracticeAnswer: recordPracticeAnswer,
    recordRoundStart: recordRoundStart,
    stats: stats,
    mistakes: mistakes,
    exportData: exportData,
    parseImport: parseImport,
    importProgress: importProgress,
    resetLearning: resetLearning,
    clearAllMistakes: clearAllMistakes,
    storageInfo: storageInfo,
    get available() {
      return available;
    },
    get notices() {
      return notices.slice();
    },
    get lastError() {
      return lastError;
    },
  };
})();
