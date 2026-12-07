/* إهداء — شاشة «أهدِ ثواباً» والإعدادات */
(function () {
  "use strict";
  var W = window.WAQF;
  var $ = W.$, el = W.el, arNum = W.arNum;

  W.PHRASES = ["صدقة جارية عن روح", "إهداء ثواب عن", "صدقة جارية عن"];

  W.SUGGESTED = [
    { s: 2, a: 255, label: "آية الكرسي" },
    { s: 17, a: 24, label: "دعاء للوالدين" },
    { s: 14, a: 41, label: "دعاء بالمغفرة" },
    { s: 71, a: 28, label: "دعاء للمؤمنين" },
    { s: 59, a: 10, label: "دعاء لمن سبقونا" },
    { s: 39, a: 53, label: "سعة الرحمة" },
    { s: 2, a: 286, label: "دعاء العفو" },
    { s: 46, a: 15, label: "شكر النعمة" }
  ];

  /* ================= أهدِ ثواباً ================= */
  W.screenWaqf = function () {
    W.renderTabs("waqf");
    var view = $("#view");
    view.innerHTML = "";

    view.appendChild(el("h1", null, "أهدِ ثواباً"));
    view.appendChild(el("p", "muted small", "اكتب الاسم، اختار آية، والتطبيق يجهّز بطاقة جاهزة للمشاركة على واتساب."));

    var card = el("div", "card");
    var st = W.state.waqf || { name: "", phrase: W.PHRASES[0], surah: 2, ayah: 255 };
    /* a phrase saved by an older version falls back to the current wording */
    if (W.PHRASES.indexOf(st.phrase) === -1) st.phrase = W.PHRASES[0];

    /* phrase */
    var f1 = el("div", "field");
    f1.appendChild(el("label", null, "الصيغة"));
    var sel = el("select");
    W.PHRASES.forEach(function (p) {
      var o = el("option", null, p);
      o.value = p;
      if (p === st.phrase) o.selected = true;
      sel.appendChild(o);
    });
    f1.appendChild(sel);
    card.appendChild(f1);

    /* name */
    var f2 = el("div", "field");
    f2.appendChild(el("label", null, "الاسم"));
    var name = el("input");
    name.type = "text";
    name.placeholder = "مثال: والديّ — أو اسم شخص";
    name.value = st.name || "";
    f2.appendChild(name);
    card.appendChild(f2);
    view.appendChild(card);

    /* ayah picker */
    var pick = el("div", "card");
    pick.appendChild(el("div", "section-title", "الآية"));
    var chips = el("div", "chips");
    var current = { s: st.surah, a: st.ayah };
    W.SUGGESTED.forEach(function (sg) {
      var b = el("button", "chip mini", sg.label);
      b.type = "button";
      if (sg.s === current.s && sg.a === current.a) b.setAttribute("aria-pressed", "true");
      b.addEventListener("click", function () {
        current = { s: sg.s, a: sg.a };
        sSel.value = String(sg.s);
        fillAyahs(sg.s, sg.a);
        W.$$(".chip", chips).forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
        b.setAttribute("aria-pressed", "true");
        refresh();
      });
      chips.appendChild(b);
    });
    pick.appendChild(chips);

    var custom = el("div", "custom-ayah");
    var sSel = el("select");
    W.data.surahs.forEach(function (s) {
      var o = el("option", null, arNum(s.n) + " — " + s.name);
      o.value = s.n;
      if (s.n === current.s) o.selected = true;
      sSel.appendChild(o);
    });
    var aSel = el("select");
    function fillAyahs(n, selected) {
      aSel.innerHTML = "";
      for (var i = 1; i <= W.surah(n).count; i++) {
        var o = el("option", null, "آية " + arNum(i));
        o.value = i;
        if (i === selected) o.selected = true;
        aSel.appendChild(o);
      }
    }
    fillAyahs(current.s, current.a);
    sSel.addEventListener("change", function () {
      var n = parseInt(sSel.value, 10);
      fillAyahs(n, 1);
      current = { s: n, a: 1 };
      W.$$(".chip", chips).forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
      refresh();
    });
    aSel.addEventListener("change", function () {
      current = { s: parseInt(sSel.value, 10), a: parseInt(aSel.value, 10) };
      W.$$(".chip", chips).forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
      refresh();
    });
    custom.appendChild(sSel);
    custom.appendChild(aSel);
    pick.appendChild(custom);
    view.appendChild(pick);

    /* preview */
    var prevWrap = el("div");
    prevWrap.style.marginTop = "16px";
    view.appendChild(prevWrap);

    var actions = el("div", "btn-row");
    actions.style.marginTop = "14px";
    var shareBtn = el("button", "btn primary", "مشاركة");
    shareBtn.type = "button";
    var copyBtn = el("button", "btn ghost", "نسخ النص");
    copyBtn.type = "button";
    actions.appendChild(shareBtn);
    actions.appendChild(copyBtn);
    view.appendChild(actions);
    view.appendChild(el("p", "tiny muted center", "البطاقة بتتولد على جهازك، ومش بتترفع لأي مكان."));

    var canvas = null;
    var raf = null;

    function refresh() {
      clearTimeout(raf);
      raf = setTimeout(function () {
        var nm = (name.value || "").trim() || "…";
        W.state.waqf = { name: name.value || "", phrase: sel.value, surah: current.s, ayah: current.a };
        W.saveState();
        prevWrap.innerHTML = "";
        prevWrap.appendChild(el("p", "small muted center", "جاري تجهيز البطاقة…"));
        W.cardForWaqf({ phrase: sel.value, name: nm, surah: current.s, ayah: current.a }).then(function (c) {
          canvas = c;
          c.className = "card-preview";
          c.style.width = "100%";
          c.style.height = "auto";
          prevWrap.innerHTML = "";
          prevWrap.appendChild(c);
        });
      }, 250);
    }

    shareBtn.addEventListener("click", function () {
      if (!canvas) { W.toast("استني البطاقة تجهز"); return; }
      var surah = W.surah(current.s);
      var text = sel.value + " " + ((name.value || "").trim() || "…") + "\n﴿ " +
        surah.ayahs[current.a - 1] + " ﴾\nسورة " + surah.name + " • الآية " + arNum(current.a);
      W.shareCanvas(canvas, text);
    });
    copyBtn.addEventListener("click", function () {
      var surah = W.surah(current.s);
      var text = sel.value + " " + ((name.value || "").trim() || "…") + "\n﴿ " +
        surah.ayahs[current.a - 1] + " ﴾\nسورة " + surah.name + " • الآية " + arNum(current.a);
      W.copyText(text);
    });

    name.addEventListener("input", refresh);
    sel.addEventListener("change", refresh);
    refresh();
  };

  /* ================= settings ================= */
  W.screenSettings = function () {
    W.renderTabs("settings");
    var view = $("#view");
    view.innerHTML = "";
    view.appendChild(el("h1", null, "الإعدادات"));

    /* intentions */
    var s1 = el("div", "section");
    s1.appendChild(el("div", "section-title", "نواياي"));
    var box = el("div", "card");

    function renderIntentions() {
      box.innerHTML = "";
      if (!W.state.intentions.length) {
        box.appendChild(el("p", "small muted", "مفيش نوايا محفوظة."));
      }
      W.state.intentions.forEach(function (it, i) {
        var row = el("div", "intention-item");
        var left = el("div");
        var t = el("div", null, it.label);
        left.appendChild(t);
        if (i === (W.state.activeIntention || 0)) {
          var badge = el("span", "tag", "النشطة");
          left.appendChild(badge);
        }
        row.appendChild(left);

        var btns = el("div");
        btns.style.display = "flex";
        btns.style.gap = "4px";
        if (i !== (W.state.activeIntention || 0)) {
          var use = el("button", "chip mini", "اختاريها");
          use.type = "button";
          use.addEventListener("click", function () {
            W.state.activeIntention = i;
            W.saveState();
            renderIntentions();
            W.toast("اتغيرت النية");
          });
          btns.appendChild(use);
        }
        var del = el("button", "del-btn", "×");
        del.type = "button";
        del.setAttribute("aria-label", "حذف النية");
        del.addEventListener("click", function () {
          W.state.intentions.splice(i, 1);
          if (W.state.activeIntention >= W.state.intentions.length) W.state.activeIntention = 0;
          W.saveState();
          renderIntentions();
        });
        btns.appendChild(del);
        row.appendChild(btns);
        box.appendChild(row);
      });

      var addChips = el("div", "chips");
      W.PRESETS.forEach(function (p) {
        var b = el("button", "chip mini", "+ " + p.label);
        b.type = "button";
        b.addEventListener("click", function () {
          var exists = W.state.intentions.some(function (x) { return x.label === p.label; });
          if (exists) { W.toast("النية دي موجودة"); return; }
          W.state.intentions.push({ label: p.label });
          W.saveState();
          renderIntentions();
        });
        addChips.appendChild(b);
      });
      box.appendChild(addChips);

      var addRow = el("div", "btn-row");
      addRow.style.marginTop = "10px";
      var inp = el("input");
      inp.type = "text";
      inp.placeholder = "نية مخصصة…";
      inp.style.flex = "1 1 auto";
      var add = el("button", "btn ghost", "إضافة");
      add.type = "button";
      add.style.flex = "0 0 auto";
      add.style.width = "auto";
      add.style.paddingInline = "22px";
      add.addEventListener("click", function () {
        var v = inp.value.trim();
        if (!v) return;
        W.state.intentions.push({ label: v });
        inp.value = "";
        W.saveState();
        renderIntentions();
      });
      addRow.appendChild(inp);
      addRow.appendChild(add);
      box.appendChild(addRow);
    }
    renderIntentions();
    s1.appendChild(box);
    view.appendChild(s1);

    /* appearance */
    var s2 = el("div", "section");
    s2.appendChild(el("div", "section-title", "المظهر"));
    var app = el("div", "card");
    var seg = el("div", "segmented");
    W.THEMES.forEach(function (t) {
      var b = el("button", null, t.label);
      b.type = "button";
      b.setAttribute("aria-selected", W.state.theme === t.key ? "true" : "false");
      b.addEventListener("click", function () {
        W.setTheme(t.key);
        W.$$("button", seg).forEach(function (x) { x.setAttribute("aria-selected", "false"); });
        b.setAttribute("aria-selected", "true");
      });
      seg.appendChild(b);
    });
    app.appendChild(seg);

    /* reading mode */
    var modeRow = el("div", "setting-row");
    var modeL = el("div");
    modeL.appendChild(el("div", "label", "طريقة العرض في القراءة"));
    modeL.appendChild(el("div", "hint", "صفحة واحدة زي المصحف، أو سورة كاملة ورا بعضها"));
    modeRow.appendChild(modeL);
    app.appendChild(modeRow);

    var mseg = el("div", "segmented");
    [{ k: "page", t: "صفحة" }, { k: "surah", t: "سورة كاملة" }].forEach(function (o) {
      var b = el("button", null, o.t);
      b.type = "button";
      b.setAttribute("aria-selected", (W.state.readMode || "page") === o.k ? "true" : "false");
      b.addEventListener("click", function () {
        W.state.readMode = o.k;
        W.saveState();
        W.$$("button", mseg).forEach(function (x) { x.setAttribute("aria-selected", "false"); });
        b.setAttribute("aria-selected", "true");
        W.toast(o.k === "page" ? "العرض بالصفحات" : "العرض بسورة كاملة");
      });
      mseg.appendChild(b);
    });
    app.appendChild(mseg);

    var sizeRow = el("div", "setting-row");
    var sizeLbl = el("div");
    sizeLbl.appendChild(el("div", "label", "حجم خط المصحف"));
    sizeLbl.appendChild(el("div", "hint", "ينفع تكبري وتصغري من شاشة القراءة كمان"));
    sizeRow.appendChild(sizeLbl);
    app.appendChild(sizeRow);
    var range = el("input", "range");
    range.type = "range";
    range.min = "20";
    range.max = "42";
    range.step = "1";
    range.value = String(W.state.fontSize || 27);
    range.addEventListener("input", function () {
      W.state.fontSize = parseInt(range.value, 10);
      W.applyFont();
    });
    range.addEventListener("change", function () { W.saveState(); });
    app.appendChild(range);
    s2.appendChild(app);
    view.appendChild(s2);

    /* reminder */
    var s3 = el("div", "section");
    s3.appendChild(el("div", "section-title", "التذكير اليومي"));
    var rem = el("div", "card");
    var r = W.state.reminder;
    var row = el("div", "setting-row");
    var rl = el("div");
    rl.appendChild(el("div", "label", "إشعار هادئ كل يوم"));
    rl.appendChild(el("div", "hint", "«وردك اليومي: صفحة واحدة تجدد بها نيتك»"));
    row.appendChild(rl);
    var sw = el("button", "switch");
    sw.type = "button";
    sw.setAttribute("role", "switch");
    sw.setAttribute("aria-checked", r.enabled ? "true" : "false");
    row.appendChild(sw);
    rem.appendChild(row);

    var timeRow = el("div", "setting-row");
    timeRow.appendChild(el("div", "label", "الوقت"));
    var time = el("input");
    time.type = "time";
    time.value = r.time || "20:00";
    time.style.maxWidth = "140px";
    timeRow.appendChild(time);
    rem.appendChild(timeRow);

    rem.appendChild(el("p", "note", "الإشعار بيشتغل والتطبيق مفتوح، أو وهو متثبت على الشاشة (PWA) ومسموح له بالإشعارات. من غير سيرفر، مش مضمون 100% لو التطبيق مقفول تمامًا."));
    s3.appendChild(rem);
    view.appendChild(s3);

    sw.addEventListener("click", function () {
      var on = sw.getAttribute("aria-checked") === "true";
      if (on) {
        W.state.reminder.enabled = false;
        sw.setAttribute("aria-checked", "false");
        W.saveState();
        W.setupReminder();
        return;
      }
      if (!window.Notification) { W.toast("المتصفح ده مش بيدعم الإشعارات"); return; }
      Notification.requestPermission().then(function (p) {
        if (p === "granted") {
          W.state.reminder.enabled = true;
          sw.setAttribute("aria-checked", "true");
          W.saveState();
          W.setupReminder();
          W.toast("اتفعّل التذكير");
        } else {
          W.toast("لازم تسمحي بالإشعارات من إعدادات المتصفح");
        }
      });
    });
    time.addEventListener("change", function () {
      W.state.reminder.time = time.value || "20:00";
      W.state.reminder.last = "";
      W.saveState();
      W.setupReminder();
    });

    /* about + data */
    var s4 = el("div", "section");
    var about = el("div", "card");
    var aRow = el("div", "setting-row");
    var aL = el("div");
    aL.appendChild(el("div", "label", "عن التطبيق وسياسة الخصوصية"));
    aL.appendChild(el("div", "hint", "المصادر، الرخص، وإيه اللي بيتخزن فين"));
    aRow.appendChild(aL);
    var aGo = el("a", "chip mini", "افتحي");
    aGo.href = "about.html";
    aRow.appendChild(aGo);
    about.appendChild(aRow);

    var dRow = el("div", "setting-row");
    var dL = el("div");
    dL.appendChild(el("div", "label", "مسح كل البيانات"));
    dL.appendChild(el("div", "hint", "النوايا، العلامات، موضع القراءة"));
    dRow.appendChild(dL);
    var dBtn = el("button", "chip mini", "مسح");
    dBtn.type = "button";
    dBtn.addEventListener("click", function () {
      if (!confirm("متأكدة إنك عايزة تمسحي كل حاجة؟")) return;
      W.state = JSON.parse(JSON.stringify(W.DEFAULT_STATE));
      W.saveState();
      W.applyTheme();
      W.applyFont();
      W.go("#/onboarding");
      W.render();
    });
    dRow.appendChild(dBtn);
    about.appendChild(dRow);
    s4.appendChild(about);
    view.appendChild(s4);

    view.appendChild(el("p", "tiny muted center", "المصحف: نص Tanzil العثماني • التفسير: التفسير الميسر — مجمع الملك فهد"));
  };
})();
