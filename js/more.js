/* إهداء — المسبحة، الفوائد، دعاء الختمة */
(function () {
  "use strict";
  var W = window.WAQF;
  var $ = W.$, el = W.el, arNum = W.arNum;

  /* ================= المسبحة ================= */
  W.screenTasbih = function () {
    W.renderTabs("home");
    var view = $("#view");
    view.innerHTML = "";
    var st = W.state.tasbih || (W.state.tasbih = { count: 0, phrase: 0, target: 33 });
    if (st.target == null) st.target = 33;
    if (!st.count) st.count = 0;

    view.appendChild(el("h1", null, "المسبحة"));
    view.appendChild(el("p", "muted small", "اضغطي على الدائرة لكل تسبيحة. العدد بيتحفظ على جهازك."));

    var phraseBox = el("div", "chips");
    W.fawaid.tasbih.phrases.forEach(function (p, i) {
      var b = el("button", "chip mini", p.label);
      b.type = "button";
      b.setAttribute("aria-pressed", i === st.phrase ? "true" : "false");
      b.addEventListener("click", function () {
        st.phrase = i;
        W.saveState();
        W.$$(".chip", phraseBox).forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
        b.setAttribute("aria-pressed", "true");
        label.textContent = p.label;
        src.textContent = p.source ? "ورد في " + arNum(p.source) : "";
      });
      phraseBox.appendChild(b);
    });
    view.appendChild(phraseBox);

    var zone = el("div", "tasbih-zone");
    var btn = el("button", "tasbih-btn");
    btn.type = "button";
    btn.setAttribute("aria-label", "عدّ تسبيحة");
    var count = el("div", "tasbih-count", arNum(st.count));
    var label = el("div", "tasbih-label", W.fawaid.tasbih.phrases[st.phrase].label);
    btn.appendChild(count);
    btn.appendChild(label);
    zone.appendChild(btn);
    view.appendChild(zone);

    var src = el("p", "tiny muted center", W.fawaid.tasbih.phrases[st.phrase].source
      ? "ورد في " + arNum(W.fawaid.tasbih.phrases[st.phrase].source) : "");
    view.appendChild(src);

    var prog = el("p", "center small muted", "");
    view.appendChild(prog);

    function renderProg() {
      if (st.target) {
        prog.textContent = "الهدف: " + arNum(st.target) + " • باقي " + arNum(Math.max(0, st.target - st.count));
      } else {
        prog.textContent = "بلا عدد محدد";
      }
      count.textContent = arNum(st.count);
    }
    renderProg();

    btn.addEventListener("click", function () {
      st.count += 1;
      count.textContent = arNum(st.count);
      if (navigator.vibrate) { try { navigator.vibrate(8); } catch (e) {} }
      btn.classList.add("tap");
      setTimeout(function () { btn.classList.remove("tap"); }, 90);
      if (st.target && st.count === st.target) {
        if (navigator.vibrate) { try { navigator.vibrate([12, 60, 12]); } catch (e) {} }
        W.toast("تمّ الورد، تقبّل الله");
      }
      clearTimeout(btn._t);
      btn._t = setTimeout(W.saveState, 500);
      renderProg();
    });

    /* ---- target: presets + any custom number ---- */
    var PRESET_TARGETS = [{ v: 33, t: "٣٣" }, { v: 100, t: "١٠٠" }, { v: 1000, t: "١٠٠٠" }, { v: 0, t: "بلا حد" }];
    var tg = el("div", "chips center-chips");
    view.appendChild(tg);

    var customRow = el("div", "btn-row");
    customRow.style.marginTop = "10px";
    var num = el("input");
    num.type = "text";
    num.inputMode = "numeric";
    num.autocomplete = "off";
    num.placeholder = "هدف مخصص (مثال: ٧٠ أو ٣١٣)";
    num.style.flex = "1 1 140px";
    num.style.width = "auto";
    num.style.minWidth = "0";
    num.setAttribute("aria-label", "هدف مخصص للعدّاد");
    var setBtn = el("button", "btn ghost", "تعيين");
    setBtn.type = "button";
    setBtn.style.flex = "0 0 auto";
    setBtn.style.width = "auto";
    setBtn.style.paddingInline = "22px";
    customRow.appendChild(num);
    customRow.appendChild(setBtn);
    view.appendChild(customRow);

    function isCustomTarget() {
      if (!st.target) return false;
      return !PRESET_TARGETS.some(function (o) { return o.v === st.target; });
    }
    function renderTargets() {
      tg.innerHTML = "";
      PRESET_TARGETS.forEach(function (o) {
        var b = el("button", "chip mini", o.t);
        b.type = "button";
        b.setAttribute("aria-pressed", st.target === o.v ? "true" : "false");
        b.addEventListener("click", function () {
          st.target = o.v;
          num.value = "";
          W.saveState();
          renderTargets();
          renderProg();
        });
        tg.appendChild(b);
      });
      if (isCustomTarget()) {
        var c = el("button", "chip mini", "مخصص: " + arNum(st.target));
        c.type = "button";
        c.setAttribute("aria-pressed", "true");
        c.addEventListener("click", function () { num.focus(); num.select(); });
        tg.appendChild(c);
        num.value = arNum(st.target);
      }
    }
    function applyCustom() {
      var v = W.parseDigits(num.value);
      if (!v || v < 1) { W.toast("اكتبي عدد صحيح أكبر من صفر"); num.focus(); return; }
      if (v > 100000) { W.toast("أقصى هدف ١٠٠٠٠٠"); return; }
      st.target = v;
      W.saveState();
      renderTargets();
      renderProg();
      W.toast("الهدف: " + arNum(v));
    }
    setBtn.addEventListener("click", applyCustom);
    num.addEventListener("keydown", function (e) { if (e.key === "Enter") applyCustom(); });
    renderTargets();

    var reset = el("button", "btn ghost", "تصفير العدّاد");
    reset.type = "button";
    reset.style.marginTop = "14px";
    reset.addEventListener("click", function () {
      st.count = 0;
      W.saveState();
      renderProg();
      W.toast("اتصفّر العدّاد");
    });
    view.appendChild(reset);
  };

  /* ================= hub ================= */
  W.screenFawaidHub = function () {
    W.renderTabs("home");
    var view = $("#view");
    view.innerHTML = "";
    view.appendChild(el("h1", null, "فوائد وأذكار"));
    view.appendChild(el("p", "muted small", "محتوى من الكتاب والسنة، والمصدر مكتوب تحت كل فائدة."));

    W.fawaid.sections.forEach(function (sec) {
      var card = el("div", "card fawaid-card");
      card.appendChild(el("div", "section-title", sec.sub || ""));
      card.appendChild(el("h2", null, sec.title));
      card.appendChild(el("div", "small muted", arNum(sec.items.length) + " فائدة"));
      card.addEventListener("click", function () { W.go("#/fawaid/" + sec.key); });
      view.appendChild(card);
    });

    var kc = el("div", "card fawaid-card");
    kc.appendChild(el("div", "section-title", "عند إتمام المصحف"));
    kc.appendChild(el("h2", null, "دعاء ختم القرآن"));
    kc.addEventListener("click", function () { W.go("#/khatma"); });
    view.appendChild(kc);
  };

  /* ================= section ================= */
  W.screenFawaidSection = function (key) {
    W.renderTabs("home");
    var sec = W.fawaid.sections.filter(function (s) { return s.key === key; })[0];
    var view = $("#view");
    view.innerHTML = "";
    if (!sec) { W.go("#/fawaid"); return; }

    var bar = el("div", "reader-bar");
    var back = el("button", "icon-btn", "›");
    back.type = "button";
    back.addEventListener("click", function () { W.go("#/fawaid"); });
    bar.appendChild(back);
    var t = el("div", "titles");
    t.appendChild(el("div", "sname", sec.title));
    t.appendChild(el("div", "smeta", sec.sub || ""));
    bar.appendChild(t);
    view.appendChild(bar);

    view.appendChild(el("p", "note", "المصادر تحت كل فائدة"));

    sec.items.forEach(function (it) {
      var card = el("div", "card fawaid-item");
      if (it.type === "ayah") {
        var surah = W.surah(it.ref[0]);
        var text = el("div", "fawaid-ayah", surah.ayahs[it.ref[1] - 1]);
        card.appendChild(text);
        var meta = el("div", "fawaid-src");
        meta.appendChild(el("span", "tag", "سورة " + surah.name + " • الآية " + arNum(it.ref[1])));
        card.appendChild(meta);
        var go = el("button", "chip mini", "اقرأها في المصحف");
        go.type = "button";
        go.addEventListener("click", function () { W.go("#/read/" + it.ref[0] + "/" + it.ref[1]); });
        card.appendChild(go);
      } else {
        var htxt = el("div", "fawaid-hadith", "«" + it.text + "»");
        card.appendChild(htxt);
        var m2 = el("div", "fawaid-src");
        m2.appendChild(el("span", "tag", it.source + " • " + arNum(parseInt(it.number, 10) || it.number)));
        m2.appendChild(el("span", "tag", it.grade));
        card.appendChild(m2);
        card.appendChild(el("div", "tiny muted", it.book || ""));
      }
      view.appendChild(card);
    });
    view.appendChild(el("p", "tiny muted center", "المصادر: صحيح البخاري، صحيح مسلم، جامع الترمذي — sunnah.com"));
  };

  /* ================= khatma ================= */
  W.screenKhatma = function () {
    W.renderTabs("home");
    var view = $("#view");
    view.innerHTML = "";
    var k = W.fawaid.khatma;

    var bar = el("div", "reader-bar");
    var back = el("button", "icon-btn", "›");
    back.type = "button";
    back.addEventListener("click", function () { W.go("#/home"); });
    bar.appendChild(back);
    var t = el("div", "titles");
    t.appendChild(el("div", "sname", k.title));
    t.appendChild(el("div", "smeta", "عند إتمام قراءة المصحف"));
    bar.appendChild(t);
    view.appendChild(bar);

    var intro = el("div", "card");
    intro.appendChild(el("div", "khatma-mark", "۞"));
    intro.appendChild(el("h2", null, "تقبّل الله ختمتك"));
    intro.appendChild(el("p", "small muted", k.intro));
    view.appendChild(intro);

    k.items.forEach(function (it) {
      var surah = W.surah(it.ref[0]);
      var card = el("div", "card");
      card.appendChild(el("div", "fawaid-ayah", surah.ayahs[it.ref[1] - 1]));
      var meta = el("div", "fawaid-src");
      meta.appendChild(el("span", "tag", "سورة " + surah.name + " • الآية " + arNum(it.ref[1])));
      card.appendChild(meta);
      view.appendChild(card);
    });

    var done = el("button", "btn primary", "اللهم تقبّل");
    done.type = "button";
    done.style.marginTop = "16px";
    done.addEventListener("click", function () {
      W.state.khatmaCount = (W.state.khatmaCount || 0) + 1;
      W.saveState();
      W.toast("تقبّل الله، وبارك في ختمتك");
    });
    view.appendChild(done);
    if (W.state.khatmaCount) {
      view.appendChild(el("p", "tiny muted center", "عدد الختمات المحفوظة: " + arNum(W.state.khatmaCount)));
    }
  };
})();
