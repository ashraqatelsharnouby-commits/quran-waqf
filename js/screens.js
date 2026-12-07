/* إهداء — شاشة الأونبوردينج والرئيسية */
(function () {
  "use strict";
  var W = window.WAQF;
  var $ = W.$, $$ = W.$$, el = W.el, arNum = W.arNum;

  /* ================= onboarding ================= */
  W.screenOnboarding = function () {
    W.renderTabs(null);
    var view = $("#view");
    view.innerHTML = "";
    var wrap = el("div", "onboarding");

    var halo = el("div", "halo", "إهداء");
    wrap.appendChild(halo);

    var h1 = el("h1", null, "اجعل قراءتك إهداءً للثواب");
    wrap.appendChild(h1);
    wrap.appendChild(el("p", "lead", "اختر نيتك مرة واحدة، وكل آية تقرأها هنا تكون صدقة جارية بإذن الله."));

    var chips = el("div", "chips");
    var selected = {};
    W.PRESETS.forEach(function (p) {
      var b = el("button", "chip", p.label);
      b.type = "button";
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () {
        selected[p.key] = !selected[p.key];
        b.setAttribute("aria-pressed", selected[p.key] ? "true" : "false");
      });
      chips.appendChild(b);
    });
    wrap.appendChild(chips);

    var field = el("div", "field");
    field.appendChild(el("label", null, "أو اكتب نيتك بنفسك"));
    var input = el("input");
    input.type = "text";
    input.placeholder = "مثال: عن روح جدتي فاطمة";
    input.id = "custom-intention";
    field.appendChild(input);
    wrap.appendChild(field);

    var save = el("button", "btn primary", "حفظ النية وبدء القراءة");
    save.type = "button";
    save.style.marginTop = "6px";
    save.addEventListener("click", function () {
      var list = [];
      W.PRESETS.forEach(function (p) { if (selected[p.key]) list.push({ label: p.label }); });
      var custom = input.value.trim();
      if (custom) list.push({ label: custom });
      if (!list.length) {
        W.toast("اختاري نية أو اكتبي واحدة");
        input.focus();
        return;
      }
      W.state.intentions = list;
      W.state.activeIntention = 0;
      W.state.onboarded = true;
      if (!W.state.pos) W.state.pos = { s: 1, a: 1 };
      W.saveState();
      W.go("#/home");
    });
    wrap.appendChild(save);

    var skip = el("button", "btn ghost", "تخطّي الآن");
    skip.type = "button";
    skip.style.marginTop = "10px";
    skip.addEventListener("click", function () {
      W.state.onboarded = true;
      if (!W.state.pos) W.state.pos = { s: 1, a: 1 };
      W.saveState();
      W.go("#/home");
    });
    wrap.appendChild(skip);

    wrap.appendChild(el("p", "tiny muted center", "يعمل بدون إنترنت • بدون حساب • بدون إعلانات"));
    view.appendChild(wrap);
  };

  /* ================= home ================= */
  W.screenHome = function () {
    W.renderTabs("home");
    var view = $("#view");
    view.innerHTML = "";

    var brand = el("div", "brand");
    brand.innerHTML =
      '<div class="brand-mark">إهداء</div>' +
      '<div><div class="brand-name">إهداء</div><div class="brand-sub">صدقة جارية</div></div>';
    view.appendChild(brand);

    /* intention card */
    var card = el("div", "card");
    var head = el("div", "card-head");
    head.appendChild(el("span", "tag", "نيتك الآن"));
    var edit = el("a", "small", "تعديل");
    edit.href = "#/settings";
    head.appendChild(edit);
    card.appendChild(head);

    var active = W.state.intentions[W.state.activeIntention || 0];
    card.appendChild(el("div", "intention-line", active ? active.label : "لم تحدد نية بعد"));
    card.appendChild(el("div", "small muted", "كل ما تقرأه هنا يُهدى ثوابه بإذن الله."));
    view.appendChild(card);

    /* continue */
    var pos = W.state.pos || { s: 1, a: 1 };
    if (!W.data.surahs[pos.s - 1]) pos = { s: 1, a: 1 };
    var surah = W.surah(pos.s);
    var subLine = "سورة " + surah.name + " • آية " + arNum(pos.a) + " • " + W.juzLabel(W.juzOf(pos.s, pos.a));
    if (W.pages && W.state.readMode !== "surah") {
      var pg = W.pageOf(pos.s, pos.a);
      if (pg) subLine = "سورة " + surah.name + " • صفحة " + arNum(pg.n) + " • " + W.juzLabel(pg.juz);
    }
    var cont = el("button", "btn primary big");
    cont.type = "button";
    cont.style.marginTop = "12px";
    cont.innerHTML =
      '<span>تابع القراءة من حيث توقفت</span>' +
      '<span class="sub">' + W.esc(subLine) + "</span>";
    cont.addEventListener("click", function () { W.go("#/read/" + pos.s + "/" + pos.a); });
    view.appendChild(cont);

    /* tools */
    var toolsTitle = el("h2", null, "أدوات");
    toolsTitle.style.margin = "22px 0 4px";
    view.appendChild(toolsTitle);
    var tools = el("div", "tools-grid");
    [
      { t: "المسبحة", s: "عدّاد بلمسة", h: "#/tasbih" },
      { t: "فوائد الصيام", s: "من الكتاب والسنة", h: "#/fawaid/siyam" },
      { t: "أسرار التلاوة", s: "فضائل القرآن", h: "#/fawaid/quran" },
      { t: "فوائد الذكر", s: "أذكار وأجور", h: "#/fawaid/dhikr" },
      { t: "دعاء الختمة", s: "عند إتمام المصحف", h: "#/khatma" }
    ].forEach(function (o) {
      var c = el("div", "tool-card");
      c.appendChild(el("div", "tt", o.t));
      c.appendChild(el("div", "ts", o.s));
      c.addEventListener("click", function () { W.go(o.h); });
      tools.appendChild(c);
    });
    view.appendChild(tools);

    /* bookmarks */
    if (W.state.bookmarks && W.state.bookmarks.length) {
      var bhead = el("h2", null, "علاماتي");
      bhead.style.margin = "22px 0 10px";
      view.appendChild(bhead);
      var blist = el("div", "list");
      W.state.bookmarks.slice().reverse().forEach(function (bm) {
        var s = W.surah(bm.s);
        var row = W.rowItem(arNum(bm.s), "سورة " + s.name, "آية " + arNum(bm.a) + " • " + W.juzLabel(W.juzOf(bm.s, bm.a)));
        row.addEventListener("click", function () { W.go("#/read/" + bm.s + "/" + bm.a); });
        blist.appendChild(row);
      });
      view.appendChild(blist);
    }

    /* search */
    var sw = el("div", "search-wrap");
    var search = el("input");
    search.type = "text";
    search.placeholder = "ابحث عن سورة أو جزء";
    search.id = "search-input";
    sw.appendChild(search);
    view.appendChild(sw);

    var seg = el("div", "segmented");
    var tabSurah = el("button", null, "السور");
    var tabJuz = el("button", null, "الأجزاء");
    tabSurah.type = tabJuz.type = "button";
    seg.appendChild(tabSurah);
    seg.appendChild(tabJuz);
    view.appendChild(seg);

    var listBox = el("div", "list");
    view.appendChild(listBox);

    var mode = "surah";
    function renderList() {
      var q = W.normAr(search.value || "");
      listBox.innerHTML = "";
      tabSurah.setAttribute("aria-selected", mode === "surah" ? "true" : "false");
      tabJuz.setAttribute("aria-selected", mode === "juz" ? "true" : "false");

      if (mode === "surah") {
        var items = W.data.surahs.filter(function (s) {
          if (!q) return true;
          return W.normAr(s.name).indexOf(q) !== -1 || String(s.n) === q || arNum(s.n) === q;
        });
        if (!items.length) {
          listBox.appendChild(el("p", "small muted center", "مفيش سورة بالاسم ده"));
          return;
        }
        items.forEach(function (s) {
          var row = W.rowItem(arNum(s.n), "سورة " + s.name, s.type + " • " + arNum(s.count) + " آية");
          row.addEventListener("click", function () { W.go("#/read/" + s.n + "/1"); });
          listBox.appendChild(row);
        });
      } else {
        var jitems = W.data.juzs.filter(function (j) {
          if (!q) return true;
          return W.normAr(W.JUZ_NAMES[j.n - 1]).indexOf(q) !== -1 || String(j.n) === q || arNum(j.n) === q;
        });
        if (!jitems.length) {
          listBox.appendChild(el("p", "small muted center", "مفيش جزء بالرقم ده"));
          return;
        }
        jitems.forEach(function (j) {
          var s = W.surah(j.start[0]);
          var row = W.rowItem(arNum(j.n), W.juzLabel(j.n), "يبدأ من سورة " + s.name + " • آية " + arNum(j.start[1]));
          row.addEventListener("click", function () { W.go("#/read/" + j.start[0] + "/" + j.start[1]); });
          listBox.appendChild(row);
        });
      }
    }
    tabSurah.addEventListener("click", function () { mode = "surah"; renderList(); });
    tabJuz.addEventListener("click", function () { mode = "juz"; renderList(); });
    search.addEventListener("input", renderList);
    renderList();
  };

  /* reusable row */
  W.rowItem = function (num, title, sub) {
    var row = el("div", "row-item");
    row.appendChild(el("div", "row-num", num));
    var main = el("div", "row-main");
    main.appendChild(el("div", "row-title", title));
    if (sub) main.appendChild(el("div", "row-sub", sub));
    row.appendChild(main);
    row.appendChild(el("div", "row-go", "‹"));
    return row;
  };
})();
