/* إهداء — النواة: الحالة، التخزين، التوجيه، الهيكل */
(function () {
  "use strict";

  var W = (window.WAQF = window.WAQF || {});

  /* ---------------- helpers ---------------- */
  var AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
  W.arNum = function (n) {
    return String(n).replace(/\d/g, function (d) { return AR_DIGITS[+d]; });
  };
  W.$ = function (sel, root) { return (root || document).querySelector(sel); };
  W.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  W.el = function (tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  /* "٣٠٥" or "305" -> 305 */
  W.parseDigits = function (v) {
    var map = "٠١٢٣٤٥٦٧٨٩";
    var str = String(v == null ? "" : v)
      .replace(/[٠-٩]/g, function (d) { return String(map.indexOf(d)); })
      .replace(/[^0-9]/g, "");
    return str ? parseInt(str, 10) : NaN;
  };
  W.esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  W.normAr = function (s) {
    return String(s)
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/\s+/g, " ")
      .trim();
  };

  /* ---------------- storage: IndexedDB + localStorage fallback ---------------- */
  var DB_NAME = "waqf-db";
  var LS_KEY = "waqf.state.v1";
  var dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (!("indexedDB" in window)) return reject(new Error("no-indexeddb"));
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
    return dbPromise;
  }
  function idbGet(key) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction("kv", "readonly");
        var r = tx.objectStore("kv").get(key);
        r.onsuccess = function () { resolve(r.result); };
        r.onerror = function () { reject(r.error); };
      });
    });
  }
  function idbSet(key, val) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction("kv", "readwrite");
        tx.objectStore("kv").put(val, key);
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  }
  function lsGet() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function lsSet(val) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(val)); } catch (e) {}
  }

  function withTimeout(p, ms, fallback) {
    return Promise.race([
      p.catch(function () { return fallback; }),
      new Promise(function (resolve) { setTimeout(function () { resolve(fallback); }, ms); })
    ]);
  }

  W.loadState = function () {
    return withTimeout(idbGet("state"), 1500, null).then(function (s) {
      return s || lsGet();
    });
  };
  var saveTimer = null;
  W.saveState = function () {
    var snapshot = JSON.parse(JSON.stringify(W.state));
    idbSet("state", snapshot).catch(function () {});
    lsSet(snapshot);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { idbSet("state", snapshot).catch(function () {}); }, 400);
  };

  /* ---------------- state ---------------- */
  W.DEFAULT_STATE = {
    onboarded: false,
    intentions: [],
    activeIntention: 0,
    pos: null,
    readMode: "page",
    bookmarks: [],
    theme: "light",
    fontSize: 27,
    reminder: { enabled: false, time: "20:00", last: "" },
    tasbih: { count: 0, phrase: 0, target: 33 },
    khatmaCount: 0,
    waqf: { name: "", phrase: "صدقة جارية عن روح", surah: 2, ayah: 255 }
  };

  W.state = null;
  W.data = null;
  W.tafsir = null;

  /* ---------------- data ---------------- */
  W.loadQuran = function () {
    if (window.__QURAN__) return Promise.resolve(window.__QURAN__);
    return fetch("data/quran.json", { cache: "force-cache" }).then(function (r) {
      if (!r.ok) throw new Error("quran-data " + r.status);
      return r.json();
    });
  };
  W.loadFawaid = function () {
    if (W.fawaid) return Promise.resolve(W.fawaid);
    if (window.__FAWAID__) {
      W.fawaid = window.__FAWAID__;
      return Promise.resolve(W.fawaid);
    }
    return fetch("data/fawaid.json", { cache: "force-cache" })
      .then(function (r) {
        if (!r.ok) throw new Error("fawaid-data " + r.status);
        return r.json();
      })
      .then(function (d) { W.fawaid = d; return d; });
  };

  W.loadTafsir = function () {
    if (W.tafsir) return Promise.resolve(W.tafsir);
    if (window.__TAFSIR__) {
      W.tafsir = window.__TAFSIR__;
      return Promise.resolve(W.tafsir);
    }
    return fetch("data/tafsir.json", { cache: "force-cache" })
      .then(function (r) {
        if (!r.ok) throw new Error("tafsir-data " + r.status);
        return r.json();
      })
      .then(function (t) { W.tafsir = t; return t; });
  };

  /* ---------------- mushaf lines (15 per page) ---------------- */
  W.mushaf = null;
  W.loadMushaf = function () {
    if (W.mushaf) return Promise.resolve(W.mushaf);
    if (window.__MUSHAF__) { W.mushaf = window.__MUSHAF__; return Promise.resolve(W.mushaf); }
    return fetch("data/mushaf.json", { cache: "force-cache" })
      .then(function (r) {
        if (!r.ok) throw new Error("mushaf-data " + r.status);
        return r.json();
      })
      .then(function (d) { W.mushaf = d; return d; });
  };

  /* ---------------- pages (604) ---------------- */
  W.pages = null;
  W._pageIdx = null;
  function setPages(d) {
    W.pages = d.pages;
    W._pageIdx = null; /* built lazily, once the Quran data is in memory */
    return W.pages;
  }
  W.loadPages = function () {
    if (W.pages) return Promise.resolve(W.pages);
    if (window.__PAGES__) return Promise.resolve(setPages(window.__PAGES__));
    return fetch("data/pages.json", { cache: "force-cache" })
      .then(function (r) {
        if (!r.ok) throw new Error("pages-data " + r.status);
        return r.json();
      })
      .then(setPages);
  };

  /* ---------------- indexes ---------------- */
  W.surah = function (n) { return W.data.surahs[n - 1]; };

  W.globalIndex = function (s, a) {
    var off = 0;
    for (var i = 0; i < s - 1; i++) off += W.data.surahs[i].count;
    return off + a - 1;
  };

  /* words of an ayah, ready for the mushaf lines:
     standalone pause marks dropped, basmala taken off the first ayah */
  var MARK_RE = /^[\u0610-\u061A\u06D6-\u06ED\u0640\u08D3-\u08FF]+$/;
  var wordsCache = {};
  W.ayahWords = function (s, a) {
    var key = s + ":" + a;
    if (wordsCache[key]) return wordsCache[key];
    var text = W.data.surahs[s - 1].ayahs[a - 1];
    var ws = String(text).split(" ").filter(function (w) { return w && !MARK_RE.test(w); });
    if (a === 1 && s !== 1) {
      var b = W.ayahWords(1, 1);
      if (ws.length > b.length && ws.slice(0, b.length).join(" ") === b.join(" ")) ws = ws.slice(b.length);
    }
    wordsCache[key] = ws;
    return ws;
  };

  /* which mushaf page holds this ayah */
  W.pageOf = function (s, a) {
    if (!W.pages) return null;
    if (!W._pageIdx) {
      W._pageIdx = W.pages.map(function (p) { return W.globalIndex(p.s, p.a); });
    }
    var g = W.globalIndex(s, a);
    var lo = 0, hi = W._pageIdx.length - 1, ans = 0;
    while (lo <= hi) {
      var m = (lo + hi) >> 1;
      if (W._pageIdx[m] <= g) { ans = m; lo = m + 1; } else { hi = m - 1; }
    }
    return W.pages[ans];
  };
  W.pageAt = function (n) { return (W.pages && W.pages[n - 1]) || null; };

  W.juzOf = function (s, a) {
    var idx = 1;
    for (var i = 0; i < W.data.juzs.length; i++) {
      var st = W.data.juzs[i].start;
      if (s > st[0] || (s === st[0] && a >= st[1])) idx = i + 1;
    }
    return idx;
  };

  W.JUZ_NAMES = ["الأول","الثاني","الثالث","الرابع","الخامس","السادس","السابع","الثامن","التاسع","العاشر",
    "الحادي عشر","الثاني عشر","الثالث عشر","الرابع عشر","الخامس عشر","السادس عشر","السابع عشر","الثامن عشر","التاسع عشر","العشرون",
    "الحادي والعشرون","الثاني والعشرون","الثالث والعشرون","الرابع والعشرون","الخامس والعشرون","السادس والعشرون","السابع والعشرون","الثامن والعشرون","التاسع والعشرون","الثلاثون"];

  W.juzLabel = function (n) { return "الجزء " + W.JUZ_NAMES[n - 1]; };

  W.PRESETS = [
    { key: "parents", label: "عن والديّ" },
    { key: "kids", label: "عن ذريتي" },
    { key: "wronged", label: "عن من أخطأت في حقه" },
    { key: "healing", label: "بنية الشفاء" }
  ];

  /* ---------------- theme / font ---------------- */
  W.THEMES = [
    { key: "light", label: "أبيض" },
    { key: "paper", label: "بيج ورقي" },
    { key: "night", label: "ليلي" }
  ];
  W.applyTheme = function () {
    document.documentElement.setAttribute("data-theme", W.state.theme || "light");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content",
        W.state.theme === "night" ? "#0e1311" : W.state.theme === "paper" ? "#efe2c8" : "#1f6f5c");
    }
  };
  W.applyFont = function () {
    document.documentElement.style.setProperty("--mushaf-size", (W.state.fontSize || 27) + "px");
  };
  W.setTheme = function (key) {
    W.state.theme = key;
    W.applyTheme();
    W.saveState();
  };

  /* ---------------- toast ---------------- */
  var toastTimer = null;
  W.toast = function (msg) {
    var t = document.getElementById("toast");
    if (!t) {
      t = W.el("div", "toast");
      t.id = "toast";
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2600);
  };

  /* ---------------- sheet ---------------- */
  W.closeSheet = function () {
    var bd = document.getElementById("sheet-backdrop");
    var pn = document.getElementById("sheet-panel");
    if (bd) bd.remove();
    if (pn) pn.remove();
  };
  W.openSheet = function (nodes, opts) {
    W.closeSheet();
    opts = opts || {};
    var bd = W.el("div", "sheet-backdrop");
    bd.id = "sheet-backdrop";
    bd.addEventListener("click", W.closeSheet);
    var pn = W.el("div", "sheet-panel");
    pn.id = "sheet-panel";
    pn.appendChild(W.el("div", "sheet-grip"));
    if (Array.isArray(nodes)) nodes.forEach(function (n) { pn.appendChild(n); });
    else pn.appendChild(nodes);
    document.body.appendChild(bd);
    document.body.appendChild(pn);
    return pn;
  };

  /* ---------------- tabbar ---------------- */
  var ICONS = {
    home: '<svg viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M9.5 20v-6h5v6"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M4 4.5h6a3 3 0 0 1 3 3V20a2.5 2.5 0 0 0-2.5-2.5H4z"/><path d="M20 4.5h-6a3 3 0 0 0-3 3V20a2.5 2.5 0 0 1 2.5-2.5H20z"/></svg>',
    gift: '<svg viewBox="0 0 24 24"><path d="M12 8v13"/><path d="M4 8h16v4H4z"/><path d="M5.5 12v9h13v-9"/><path d="M12 8S10.5 3.5 8 3.5A2.5 2.5 0 0 0 8 8.5"/><path d="M12 8s1.5-4.5 4-4.5a2.5 2.5 0 0 1 0 5"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M4.6 12H2M22 12h-2.6M5.9 5.9 7.7 7.7M16.3 16.3l1.8 1.8M18.1 5.9l-1.8 1.8M7.7 16.3l-1.8 1.8"/></svg>'
  };

  W.TABS = [
    { key: "home", label: "الرئيسية", href: "#/home", icon: "home" },
    { key: "read", label: "القراءة", href: "#/read", icon: "book" },
    { key: "waqf", label: "أهدِ ثواباً", href: "#/hadya", icon: "gift" },
    { key: "settings", label: "الإعدادات", href: "#/settings", icon: "gear" }
  ];

  W.renderTabs = function (active) {
    var nav = document.getElementById("tabbar");
    if (!nav) return;
    if (!active) { nav.hidden = true; document.getElementById("view").classList.add("no-tabs"); return; }
    nav.hidden = false;
    document.getElementById("view").classList.remove("no-tabs");
    nav.innerHTML = "";
    var inner = W.el("div", "tabbar-inner");
    W.TABS.forEach(function (t) {
      var b = W.el("button", "tab");
      b.type = "button";
      b.innerHTML = ICONS[t.icon] + "<span>" + t.label + "</span>";
      if (t.key === active) b.setAttribute("aria-current", "page");
      b.addEventListener("click", function () {
        var href = t.key === "read" ? W.lastReadHash() : t.href;
        if (location.hash === href) W.render();
        else location.hash = href;
      });
      inner.appendChild(b);
    });
    nav.appendChild(inner);
  };

  W.lastReadHash = function () {
    var p = W.state.pos;
    if (!p) return "#/read/1/1";
    return "#/read/" + p.s + "/" + p.a;
  };

  /* ---------------- router ---------------- */
  W.parseHash = function () {
    var h = location.hash.replace(/^#\/?/, "");
    if (!h) return [];
    return h.split("/").filter(Boolean);
  };

  W.go = function (hash) {
    if (location.hash === hash) W.render();
    else location.hash = hash;
  };

  W.render = function () {
    if (W._cleanup) { try { W._cleanup(); } catch (e) {} W._cleanup = null; }
    var parts = W.parseHash();
    var route = parts[0] || (W.state.onboarded ? "home" : "onboarding");
    window.scrollTo(0, 0);
    W.closeSheet();
    if (route === "onboarding") return W.screenOnboarding();
    if (route === "home") return W.screenHome();
    if (route === "read") return W.screenRead(parseInt(parts[1], 10), parseInt(parts[2], 10));
    if (route === "waqf" || route === "hadya") return W.screenWaqf();
    if (route === "settings") return W.screenSettings();
    if (route === "tasbih") return W.screenTasbih();
    if (route === "fawaid") return parts[1] ? W.screenFawaidSection(parts[1]) : W.screenFawaidHub();
    if (route === "khatma") return W.screenKhatma();
    W.go("#/home");
  };

  /* ---------------- service worker ---------------- */
  W.registerSW = function () {
    if (!("serviceWorker" in navigator)) return;
    if (location.protocol === "file:") return;
    navigator.serviceWorker.register("sw.js").then(function (reg) {
      if (reg.active) reg.active.postMessage({ type: "warm" });
    }).catch(function () {});
  };

  /* ---------------- reminder ---------------- */
  var reminderTimer = null;
  W.setupReminder = function () {
    clearInterval(reminderTimer);
    if (!W.state.reminder.enabled) return;
    reminderTimer = setInterval(W.checkReminder, 30000);
    W.checkReminder();
  };
  W.checkReminder = function () {
    var r = W.state.reminder;
    if (!r || !r.enabled) return;
    var now = new Date();
    var hh = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
    var today = now.toDateString();
    if (hh !== r.time || r.last === today) return;
    r.last = today;
    W.saveState();
    var title = "وردك اليومي";
    var body = "صفحة واحدة تجدد بها نيتك.";
    if (window.Notification && Notification.permission === "granted") {
      if (navigator.serviceWorker && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready
          .then(function (reg) { return reg.showNotification(title, { body: body, icon: "icons/icon-192.png", badge: "icons/icon-192.png", dir: "rtl", lang: "ar" }); })
          .catch(function () {});
      } else {
        try { new Notification(title, { body: body, dir: "rtl", lang: "ar" }); } catch (e) {}
      }
    }
  };

  /* ---------------- init ---------------- */
  W.init = function () {
    var view = document.getElementById("view");
    view.innerHTML = '<div class="loading"><div class="spinner"></div><div>جاري تجهيز المصحف…</div></div>';

    W.loadState().then(function (saved) {
      W.state = Object.assign({}, W.DEFAULT_STATE, saved || {});
      if (!W.state.reminder) W.state.reminder = Object.assign({}, W.DEFAULT_STATE.reminder);
      if (!W.state.waqf) W.state.waqf = Object.assign({}, W.DEFAULT_STATE.waqf);
      if (W.state.readMode !== "surah") W.state.readMode = "page";

      var params = new URLSearchParams(location.search);
      if (params.get("demo") === "1" && !W.state.onboarded) {
        W.state.onboarded = true;
        W.state.intentions = [{ label: "عن والديّ" }, { label: "بنية الشفاء" }];
        W.state.activeIntention = 0;
        W.state.pos = { s: 2, a: 255 };
        W.state.bookmarks = [{ s: 36, a: 1, ts: Date.now() }];
        W.state.waqf = { name: "والديّ", phrase: "صدقة جارية عن روح", surah: 2, ayah: 255 };
      }
      if (params.get("theme")) W.state.theme = params.get("theme");
      W.applyTheme();
      W.applyFont();

      return Promise.all([
        W.loadQuran(), W.loadFawaid(),
        W.loadPages().catch(function () { return null; }),
        W.loadMushaf().catch(function () { return null; })
      ]);
    }).then(function (res) {
      W.data = res[0];
      W.fawaid = res[1];
      if (!location.hash) {
        location.replace(W.state.onboarded ? "#/home" : "#/onboarding");
      }
      window.addEventListener("hashchange", W.render);
      W.render();
      W.registerSW();
      W.setupReminder();
    }).catch(function (err) {
      view.innerHTML = '<div class="card"><h2>مش قادر أفتح بيانات المصحف</h2><p class="small muted">' +
        W.esc(String(err && err.message || err)) +
        '</p><p class="small muted">لو بتفتحي الملف من غير سيرفر، استخدمي نسخة الملف الواحد.</p></div>';
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", W.init);
  } else {
    W.init();
  }
})();
