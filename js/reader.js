/* إهداء — شاشة القراءة (وضع الصفحات + وضع السورة الكاملة) */
(function () {
  "use strict";
  var W = window.WAQF;
  var $ = W.$, $$ = W.$$, el = W.el, arNum = W.arNum;

  function basmalaText() { return W.data.surahs[0].ayahs[0]; }

  /* surahs 2..114 (except 9) start their first ayah with the basmala */
  function stripBasmala(s, text) {
    if (s === 1 || s === 9) return text;
    var bWords = W.normAr(basmalaText()).split(" ");
    var words = String(text).split(" ");
    if (words.length > bWords.length &&
        W.normAr(words.slice(0, bWords.length).join(" ")) === bWords.join(" ")) {
      return words.slice(bWords.length).join(" ");
    }
    return text;
  }

  function ayahSpan(s, a, text) {
    var span = el("span", "ayah");
    span.dataset.s = s;
    span.dataset.a = a;
    /* non-breaking space keeps the last word and the ayah number on one line */
    span.appendChild(document.createTextNode(String(text).replace(/\s+$/, "") + "\u00A0"));
    span.appendChild(el("span", "ayah-num", arNum(a)));
    span.appendChild(document.createTextNode(" "));
    return span;
  }

  function surahHead(s) {
    var sh = W.surah(s);
    var box = el("div", "page-surah");
    box.appendChild(el("div", "page-surah-orn", "۞"));
    box.appendChild(el("div", "page-surah-name", "سورة " + sh.name));
    box.appendChild(el("div", "page-surah-meta", sh.type + " • " + arNum(sh.count) + " آية"));
    return box;
  }

  function juzText(p) {
    if (p.juz2 && p.juz2 !== p.juz) return "الجزء " + arNum(p.juz) + "-" + arNum(p.juz2);
    return "الجزء " + arNum(p.juz);
  }
  function hizbText(p) {
    if (p.hizb2 && p.hizb2 !== p.hizb) return "الحزب " + arNum(p.hizb) + "–" + arNum(p.hizb2);
    return "الحزب " + arNum(p.hizb);
  }

  /* ================= reading screen ================= */
  W.screenRead = function (s, a) {
    W.renderTabs("read");
    var usePages = W.state.readMode !== "surah" && !!W.pages;
    if (!s || !W.data.surahs[s - 1]) {
      var last = W.state.pos || { s: 1, a: 1 };
      s = last.s || 1;
      a = last.a || 1;
    }
    var view = $("#view");
    view.innerHTML = "";

    if (usePages) return renderPageMode(view, s, a);
    return renderSurahMode(view, s, a);
  };

  /* ---------- shared bar pieces ---------- */
  function fontButtons(bar) {
    var dec = el("button", "icon-btn", "أ−");
    dec.type = "button";
    dec.setAttribute("aria-label", "تصغير الخط");
    dec.addEventListener("click", function () {
      W.state.fontSize = Math.max(20, (W.state.fontSize || 27) - 2);
      W.applyFont(); W.saveState();
    });
    bar.appendChild(dec);

    var inc = el("button", "icon-btn", "أ+");
    inc.type = "button";
    inc.setAttribute("aria-label", "تكبير الخط");
    inc.addEventListener("click", function () {
      W.state.fontSize = Math.min(42, (W.state.fontSize || 27) + 2);
      W.applyFont(); W.saveState();
    });
    bar.appendChild(inc);

    var th = el("button", "icon-btn", "◐");
    th.type = "button";
    th.setAttribute("aria-label", "تغيير الثيم");
    th.addEventListener("click", function () {
      var order = ["light", "paper", "night"];
      var i = order.indexOf(W.state.theme);
      var next = order[(i + 1) % order.length];
      W.setTheme(next);
      var label = W.THEMES.filter(function (t) { return t.key === next; })[0];
      W.toast("الثيم: " + (label ? label.label : next));
    });
    bar.appendChild(th);
  }

  function backButton(bar) {
    var back = el("button", "icon-btn", "›");
    back.type = "button";
    back.setAttribute("aria-label", "رجوع");
    back.addEventListener("click", function () { W.go("#/home"); });
    bar.appendChild(back);
  }

  /* long press / right click / tap on the number = ayah sheet */
  function wireAyahSheet(mushaf) {
    var pressTimer = null;
    var startX = 0, startY = 0;

    function spanOf(e) {
      return e.target && e.target.closest ? e.target.closest(".ayah") : null;
    }
    function open(span) {
      openAyahSheet(+span.dataset.s, +span.dataset.a);
    }
    function cancelPress() {
      clearTimeout(pressTimer);
      pressTimer = null;
    }

    mushaf.addEventListener("pointerdown", function (e) {
      var span = spanOf(e);
      if (!span) return;
      startX = e.clientX; startY = e.clientY;
      clearTimeout(pressTimer);
      pressTimer = setTimeout(function () {
        if (navigator.vibrate) { try { navigator.vibrate(12); } catch (err) {} }
        open(span);
        pressTimer = null;
      }, 480);
    });
    mushaf.addEventListener("pointerup", cancelPress);
    mushaf.addEventListener("pointercancel", cancelPress);
    mushaf.addEventListener("pointermove", function (e) {
      if (!pressTimer) return;
      if (Math.abs(e.clientX - startX) > 8 || Math.abs(e.clientY - startY) > 8) cancelPress();
    });
    mushaf.addEventListener("contextmenu", function (e) {
      var span = spanOf(e);
      if (!span) return;
      e.preventDefault();
      cancelPress();
      open(span);
    });
    mushaf.addEventListener("click", function (e) {
      if (e.target.classList && e.target.classList.contains("ayah-num")) {
        var span = spanOf(e);
        if (span) open(span);
      }
    });
  }

  /* ---------- page mode: 15 lines like the printed Madani mushaf ---------- */
  var TOTAL_LINES = 15;

  function pageAyahs(page) {
    var out = [], s = page.s, a = page.a;
    for (var i = 0; i < page.cnt; i++) {
      out.push([s, a]);
      a += 1;
      if (a > W.surah(s).count) { s += 1; a = 1; }
    }
    return out;
  }

  function surahBand(num, small) {
    var band = el("div", "surah-band" + (small ? " small" : ""));
    band.appendChild(el("span", "band-orn", "۞"));
    band.appendChild(el("span", "band-name", "سُورَةُ " + W.surah(num).name));
    band.appendChild(el("span", "band-orn", "۞"));
    return band;
  }

  function basmalaLine(small) {
    return el("div", "basmala-line" + (small ? " small" : ""), basmalaText());
  }

  function buildRow(toks, ayahs, ptr) {
    var row = el("div", "mline");
    var endsSurah = false, special = false;
    toks.forEach(function (t) {
      if (t[0] === 0) {
        var pair = ayahs[t[1]];
        var words = W.ayahWords(pair[0], pair[1]);
        var from = ptr[t[1]] || 0;
        var to = Math.min(from + t[2], words.length);
        for (var i = from; i < to; i++) row.appendChild(el("span", "w", words[i]));
        ptr[t[1]] = to;
      } else if (t[0] === 1) {
        var pa = ayahs[t[1]];
        var mark = el("span", "ayah-mark");
        mark.appendChild(el("i", null, arNum(pa[1])));
        row.appendChild(mark);
        if (pa[1] === W.surah(pa[0]).count) endsSurah = true;
      } else if (t[0] === 2) {
        special = true;
        row.appendChild(surahBand(t[1], false));
      } else if (t[0] === 3) {
        special = true;
        row.appendChild(basmalaLine(false));
      } else if (t[0] === 4) {
        special = true;
        var box = el("div", "band-combo");
        box.appendChild(surahBand(t[1], true));
        box.appendChild(basmalaLine(true));
        row.appendChild(box);
      }
    });
    if (endsSurah) row.className += " surah-last";
    else if (special) row.className += " center-row";
    return row;
  }

  function renderPageMode(view, s, a) {
    var page = W.pageOf(s, a);
    if (!page || !W.mushaf) return renderSurahMode(view, s, a);
    var lines = W.mushaf.pages[page.n - 1] || [];
    var ayahs = pageAyahs(page);

    /* header */
    var bar = el("div", "reader-bar page-bar");
    backButton(bar);
    var titles = el("div", "titles");
    var first = W.surah(page.s);
    var last = W.surah(ayahs[ayahs.length - 1][0]);
    titles.appendChild(el("div", "sname",
      last.n === first.n ? "سورة " + first.name : "سورة " + first.name + " إلى " + last.name));
    titles.appendChild(el("div", "smeta",
      "صفحة " + arNum(page.n) + " • " + juzText(page) + " • " + hizbText(page)));
    bar.appendChild(titles);
    fontButtons(bar);
    view.appendChild(bar);

    /* the page */
    var shell = el("div", "mushaf-page");
    shell.id = "mushaf";
    var block = el("div", "mushaf-block");

    /* all 15 rows are drawn, so every line keeps its place on the page */
    var rows = [];
    var ptr = {};
    for (var i = 0; i < TOTAL_LINES; i++) {
      var row = buildRow(lines[i] || [], ayahs, ptr);
      block.appendChild(row);
      rows.push(row);
    }
    /* pages 1 and 2 start part-way down the printed page: the illuminated
       header fills the leading lines there, so keep the block near the middle
       of the page instead of dropping it to the bottom */
    var lead = 0, trail = 0, k;
    for (k = 0; k < rows.length && !rows[k].children.length; k++) lead++;
    for (k = rows.length - 1; k >= 0 && !rows[k].children.length; k--) trail++;
    if (lead > 0 && trail === 0) {
      var blanks = rows.filter(function (r) { return !r.children.length; });
      var full = rows.filter(function (r) { return r.children.length; });
      var top = Math.floor(blanks.length / 2);
      rows = blanks.slice(0, top).concat(full, blanks.slice(top));
      rows.forEach(function (r) { block.appendChild(r); });
    }

    shell.appendChild(block);
    view.appendChild(shell);

    /* page navigation */
    var nav = el("div", "page-nav");
    var prev = el("button", "btn ghost", "› السابقة");
    prev.type = "button";
    prev.disabled = page.n <= 1;
    prev.addEventListener("click", function () { goPage(page.n - 1); });
    nav.appendChild(prev);

    var jump = el("div", "page-jump");
    var num = el("input");
    num.type = "text";
    num.inputMode = "numeric";
    num.autocomplete = "off";
    num.value = arNum(page.n);
    num.setAttribute("aria-label", "رقم الصفحة");
    num.addEventListener("change", function () {
      var v = W.parseDigits(num.value);
      if (!v || v < 1 || v > W.pages.length) {
        num.value = arNum(page.n);
        W.toast("رقم صفحة من ١ إلى " + arNum(W.pages.length));
        return;
      }
      goPage(v);
    });
    jump.appendChild(num);
    jump.appendChild(el("span", "tiny muted", "/ " + arNum(W.pages.length)));
    nav.appendChild(jump);

    var next = el("button", "btn ghost", "التالية ‹");
    next.type = "button";
    next.disabled = page.n >= W.pages.length;
    next.addEventListener("click", function () { goPage(page.n + 1); });
    nav.appendChild(next);
    view.appendChild(nav);

    if (page.n === W.pages.length) {
      var kBtn = el("button", "btn primary", "أتممت الختمة — دعاء الختمة");
      kBtn.type = "button";
      kBtn.style.margin = "10px 0 0";
      kBtn.addEventListener("click", function () { W.go("#/khatma"); });
      view.appendChild(kBtn);
    }

    wireAyahSheet(shell);
    layoutPage(shell, block, rows, page);
    /* the Arabic font arrives late on first load: fit again once it is in */
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        if (document.body.contains(shell)) layoutPage(shell, block, rows, page);
      });
    }

    /* swipe: finger to the left = next page, to the right = previous */
    var tx = 0, ty = 0, tracking = false;
    function onTouchStart(e) {
      if (e.touches.length !== 1) { tracking = false; return; }
      tracking = true; tx = e.touches[0].clientX; ty = e.touches[0].clientY;
    }
    function onTouchEnd(e) {
      if (!tracking) return;
      tracking = false;
      var t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      var dx = t.clientX - tx, dy = t.clientY - ty;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
      if (dx < 0) { if (page.n < W.pages.length) goPage(page.n + 1); }
      else if (page.n > 1) goPage(page.n - 1);
    }
    function onKey(e) {
      if (e.key === "ArrowLeft") { if (page.n < W.pages.length) goPage(page.n + 1); }
      else if (e.key === "ArrowRight") { if (page.n > 1) goPage(page.n - 1); }
    }
    var relayout = function () { layoutPage(shell, block, rows, page); };
    shell.addEventListener("touchstart", onTouchStart, { passive: true });
    shell.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", relayout);
    window.addEventListener("orientationchange", relayout);
    W._cleanup = function () {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", relayout);
      window.removeEventListener("orientationchange", relayout);
      W.saveState();
    };

    W.state.pos = { p: page.n, s: page.s, a: page.a };
    W.saveState();
  }

  /* size the page to the screen and find the largest font that fits the 15 rows */
  function layoutPage(shell, block, rows, page) {
    if (!rows.length) return;
    var tabbar = document.getElementById("tabbar");
    var tabH = tabbar && !tabbar.hidden ? tabbar.offsetHeight : 0;
    var nav = shell.nextElementSibling;
    var navH = nav ? nav.offsetHeight + 8 : 0;
    var top = shell.getBoundingClientRect().top;
    var h = Math.max(200, window.innerHeight - top - tabH - navH - 10);
    shell.style.height = h + "px";
    var cs = getComputedStyle(shell);
    var padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + 2;
    var rowH = Math.max(20, (h - padY) / TOTAL_LINES);
    shell.style.setProperty("--row-h", rowH + "px");

    var avail = block.clientWidth;
    var lo = 8, hi = 44, best = 8;
    for (var it = 0; it < 12; it++) {
      var mid = (lo + hi) / 2;
      shell.style.setProperty("--fit", mid + "px");
      var ok = true;
      for (var i = 0; i < rows.length; i++) {
        if (rows[i].scrollWidth > avail || rows[i].scrollHeight > rowH + 1) { ok = false; break; }
      }
      if (ok) { best = mid; lo = mid; } else { hi = mid; }
    }
    var zoom = Math.max(0.7, Math.min(1.5, (W.state.fontSize || 27) / 27));
    shell.style.setProperty("--fit", best + "px");
    shell.style.setProperty("--zoom", zoom);

    /* a short last line of the page is centred in the print, not stretched */
    var filledRows = rows.filter(function (r) { return r.children.length; });
    var lastRow = filledRows.length ? filledRows[filledRows.length - 1] : null;
    if (!lastRow) return;
    lastRow.classList.remove("center-row");
    if (!lastRow.classList.contains("surah-last")) {
      var kids = lastRow.children, w = 0;
      for (var k = 0; k < kids.length; k++) w += kids[k].getBoundingClientRect().width;
      var gap = parseFloat(getComputedStyle(lastRow).columnGap) || 0;
      w += gap * Math.max(0, kids.length - 1);
      if (kids.length && w < avail * 0.62) lastRow.classList.add("center-row");
    }
  }

  function goPage(n) {
    if (!W.pages) return;
    n = Math.max(1, Math.min(W.pages.length, n));
    var p = W.pageAt(n);
    if (!p) return;
    W.go("#/read/" + p.s + "/" + p.a);
  }

  /* ---------- whole-surah mode ---------- */
  function renderSurahMode(view, s, a) {
    var surah = W.surah(s);

    var bar = el("div", "reader-bar");
    backButton(bar);
    var titles = el("div", "titles");
    titles.appendChild(el("div", "sname", "سورة " + surah.name));
    titles.appendChild(el("div", "smeta", surah.type + " • " + arNum(surah.count) + " آية • " + W.juzLabel(W.juzOf(s, 1))));
    bar.appendChild(titles);
    fontButtons(bar);
    view.appendChild(bar);

    var wrap = el("div", "mushaf-wrap");
    if (s !== 9) wrap.appendChild(el("div", "basmala", basmalaText()));

    var mushaf = el("div", "mushaf");
    mushaf.id = "mushaf";
    surah.ayahs.forEach(function (text, i) {
      var n = i + 1;
      mushaf.appendChild(ayahSpan(s, n, n === 1 ? stripBasmala(s, text) : text));
    });
    wrap.appendChild(mushaf);
    wrap.appendChild(el("div", "surah-end", "تمّت سورة " + surah.name));
    if (s === 114) {
      var kBtn = el("button", "btn primary", "أتممت الختمة — دعاء الختمة");
      kBtn.type = "button";
      kBtn.style.marginTop = "18px";
      kBtn.addEventListener("click", function () { W.go("#/khatma"); });
      wrap.appendChild(kBtn);
    }
    view.appendChild(wrap);

    var nav = el("div", "reader-nav");
    var prev = el("button", "btn ghost", s > 1 ? "السورة السابقة" : "بداية المصحف");
    prev.type = "button";
    prev.addEventListener("click", function () {
      if (s > 1) W.go("#/read/" + (s - 1) + "/1");
      else W.toast("دي أول سورة");
    });
    var next = el("button", "btn ghost", s < 114 ? "السورة التالية" : "آخر المصحف");
    next.type = "button";
    next.addEventListener("click", function () {
      if (s < 114) W.go("#/read/" + (s + 1) + "/1");
      else W.toast("دي آخر سورة");
    });
    nav.appendChild(prev);
    nav.appendChild(next);
    view.appendChild(nav);

    wireAyahSheet(mushaf);

    var ayahEls = $$(".ayah", mushaf);
    var saveTimer = null;
    function onScroll() {
      var cur = 1;
      for (var i = 0; i < ayahEls.length; i++) {
        var r = ayahEls[i].getBoundingClientRect();
        if (r.top <= 140) cur = +ayahEls[i].dataset.a;
        else break;
      }
      W.state.pos = { p: null, s: s, a: cur };
      clearTimeout(saveTimer);
      saveTimer = setTimeout(W.saveState, 700);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    W._cleanup = function () {
      window.removeEventListener("scroll", onScroll);
      clearTimeout(saveTimer);
      W.saveState();
    };

    var target = a || (W.state.pos && W.state.pos.s === s ? W.state.pos.a : 1);
    if (target > 1) {
      var tEl = mushaf.querySelector('.ayah[data-a="' + target + '"]');
      if (tEl) {
        setTimeout(function () {
          var y = tEl.getBoundingClientRect().top + window.scrollY - 110;
          window.scrollTo({ top: y, behavior: "auto" });
          tEl.classList.add("mark");
          setTimeout(function () { tEl.classList.remove("mark"); }, 2200);
        }, 60);
      }
    }
    W.state.pos = { p: null, s: s, a: target };
    W.saveState();
  }

  /* ---------------- ayah sheet ---------------- */
  function openAyahSheet(s, a) {
    var surah = W.surah(s);
    var text = surah.ayahs[a - 1];
    var panel = [];

    panel.push(el("div", "sheet-ayah", text));
    var refLine = "سورة " + surah.name + " • الآية " + arNum(a);
    if (W.pages && W.state.readMode !== "surah") {
      var pg = W.pageOf(s, a);
      if (pg) refLine += " • صفحة " + arNum(pg.n);
    }
    panel.push(el("div", "sheet-ref", refLine));

    var actions = el("div", "sheet-actions");

    var bm = el("button", "btn", "حفظ علامة القراءة");
    bm.type = "button";
    bm.addEventListener("click", function () {
      var exists = (W.state.bookmarks || []).some(function (b) { return b.s === s && b.a === a; });
      if (exists) { W.toast("العلامة موجودة أصلاً"); return; }
      W.state.bookmarks = (W.state.bookmarks || []).concat([{ s: s, a: a, ts: Date.now() }]);
      W.state.pos = { p: W.state.pos ? W.state.pos.p : null, s: s, a: a };
      W.saveState();
      W.toast("اتحفظت العلامة");
      W.closeSheet();
    });
    actions.appendChild(bm);

    var tf = el("button", "btn", "تفسير مختصر");
    tf.type = "button";
    actions.appendChild(tf);

    var sh = el("button", "btn", "مشاركة الآية كبطاقة");
    sh.type = "button";
    sh.addEventListener("click", function () {
      W.closeSheet();
      W.openShareCard(s, a);
    });
    actions.appendChild(sh);

    panel.push(actions);

    var body = el("div", "sheet-body");
    body.hidden = true;
    panel.push(body);

    W.openSheet(panel);

    tf.addEventListener("click", function () {
      body.hidden = false;
      body.innerHTML = "";
      body.appendChild(el("h3", null, "التفسير الميسر — مجمع الملك فهد"));
      var p = el("p", null, "جاري التحميل…");
      body.appendChild(p);
      W.loadTafsir().then(function (t) {
        var idx = W.globalIndex(s, a);
        p.textContent = t.texts[idx] || "لا يوجد تفسير لهذه الآية في هذه النسخة.";
        body.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }).catch(function () {
        p.textContent = "التفسير محتاج تحميل مرة واحدة بالإنترنت، وبعدها يشتغل أوفلاين.";
      });
    });
  }
})();
