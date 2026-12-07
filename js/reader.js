/* وقف — شاشة القراءة */
(function () {
  "use strict";
  var W = window.WAQF;
  var $ = W.$, $$ = W.$$, el = W.el, arNum = W.arNum;

  W.screenRead = function (s, a) {
    W.renderTabs("read");
    if (!s || !W.data.surahs[s - 1]) s = (W.state.pos && W.state.pos.s) || 1;
    var surah = W.surah(s);
    var view = $("#view");
    view.innerHTML = "";

    /* bar */
    var bar = el("div", "reader-bar");
    var back = el("button", "icon-btn", "›");
    back.type = "button";
    back.setAttribute("aria-label", "رجوع");
    back.addEventListener("click", function () { W.go("#/home"); });
    bar.appendChild(back);

    var titles = el("div", "titles");
    titles.appendChild(el("div", "sname", "سورة " + surah.name));
    titles.appendChild(el("div", "smeta", surah.type + " • " + arNum(surah.count) + " آية • " + W.juzLabel(W.juzOf(s, 1))));
    bar.appendChild(titles);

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
    view.appendChild(bar);

    /* mushaf */
    var wrap = el("div", "mushaf-wrap");

    var basmala = W.data.surahs[0].ayahs[0];
    var body = surah.ayahs.slice();
    var bWords = W.normAr(basmala).split(" ");
    var firstWords = body[0].split(" ");
    var hasBasmala = s !== 1 && s !== 9 && firstWords.length > bWords.length &&
      W.normAr(firstWords.slice(0, bWords.length).join(" ")) === bWords.join(" ");
    if (hasBasmala) body[0] = firstWords.slice(bWords.length).join(" ");
    if (s !== 9) wrap.appendChild(el("div", "basmala", basmala));

    var mushaf = el("div", "mushaf");
    mushaf.id = "mushaf";
    body.forEach(function (text, i) {
      var n = i + 1;
      var span = el("span", "ayah");
      span.dataset.a = n;
      span.appendChild(document.createTextNode(text + " "));
      var num = el("span", "ayah-num", arNum(n));
      span.appendChild(num);
      span.appendChild(document.createTextNode(" "));
      mushaf.appendChild(span);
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

    /* nav */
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

    /* long press handling */
    var pressTimer = null;
    var pressed = null;

    function startPress(e) {
      var span = e.target.closest ? e.target.closest(".ayah") : null;
      if (!span) return;
      pressed = span;
      clearTimeout(pressTimer);
      pressTimer = setTimeout(function () {
        if (navigator.vibrate) { try { navigator.vibrate(12); } catch (err) {} }
        openAyahSheet(s, +span.dataset.a);
        pressed = null;
      }, 480);
    }
    function cancelPress() {
      clearTimeout(pressTimer);
      pressTimer = null;
    }
    mushaf.addEventListener("pointerdown", startPress);
    mushaf.addEventListener("pointerup", cancelPress);
    mushaf.addEventListener("pointercancel", cancelPress);
    mushaf.addEventListener("pointermove", function (e) {
      if (pressTimer && (e.movementX || e.movementY)) cancelPress();
    });
    mushaf.addEventListener("contextmenu", function (e) {
      var span = e.target.closest ? e.target.closest(".ayah") : null;
      if (!span) return;
      e.preventDefault();
      cancelPress();
      openAyahSheet(s, +span.dataset.a);
    });
    /* tap on the ayah number = same menu (desktop + accessibility) */
    mushaf.addEventListener("click", function (e) {
      if (e.target.classList && e.target.classList.contains("ayah-num")) {
        var span = e.target.closest(".ayah");
        if (span) openAyahSheet(s, +span.dataset.a);
      }
    });

    /* scroll position tracking */
    var ayahEls = $$(".ayah", mushaf);
    var saveTimer = null;
    function onScroll() {
      var cur = 1;
      for (var i = 0; i < ayahEls.length; i++) {
        var r = ayahEls[i].getBoundingClientRect();
        if (r.top <= 140) cur = +ayahEls[i].dataset.a;
        else break;
      }
      W.state.pos = { s: s, a: cur };
      clearTimeout(saveTimer);
      saveTimer = setTimeout(W.saveState, 700);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    W._cleanup = function () {
      window.removeEventListener("scroll", onScroll);
      clearTimeout(saveTimer);
      W.saveState();
    };

    /* jump to requested ayah */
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
    W.state.pos = { s: s, a: target };
    W.saveState();
  };

  /* ---------------- ayah sheet ---------------- */
  function openAyahSheet(s, a) {
    var surah = W.surah(s);
    var text = surah.ayahs[a - 1];
    var panel = [];

    var ay = el("div", "sheet-ayah", text);
    panel.push(ay);
    panel.push(el("div", "sheet-ref", "سورة " + surah.name + " • الآية " + arNum(a)));

    var actions = el("div", "sheet-actions");

    var bm = el("button", "btn", "حفظ علامة القراءة");
    bm.type = "button";
    bm.addEventListener("click", function () {
      var exists = (W.state.bookmarks || []).some(function (b) { return b.s === s && b.a === a; });
      if (exists) { W.toast("العلامة موجودة أصلاً"); return; }
      W.state.bookmarks = (W.state.bookmarks || []).concat([{ s: s, a: a, ts: Date.now() }]);
      W.state.pos = { s: s, a: a };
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
