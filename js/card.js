/* وقف — توليد بطاقة الصورة (canvas) والمشاركة */
(function () {
  "use strict";
  var W = window.WAQF;
  var el = W.el, arNum = W.arNum;

  var CW = 1080, CH = 1350;

  function wrapLines(ctx, text, maxWidth) {
    var words = text.split(/\s+/).filter(Boolean);
    var lines = [], line = "";
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(test).width <= maxWidth || !line) {
        line = test;
      } else {
        lines.push(line);
        line = words[i];
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function roundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function corner(ctx, x, y, sx, sy) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);
    ctx.beginPath();
    ctx.moveTo(0, 46);
    ctx.lineTo(0, 14);
    ctx.quadraticCurveTo(0, 0, 14, 0);
    ctx.lineTo(46, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI / 2);
    ctx.stroke();
    ctx.restore();
  }

  /* Builds the share card. opts: {title, ayahText, ref, footer, kicker} */
  W.buildCard = function (opts) {
    var canvas = document.createElement("canvas");
    canvas.width = CW;
    canvas.height = CH;
    var ctx = canvas.getContext("2d");

    /* background */
    var g = ctx.createLinearGradient(0, 0, CW, CH);
    g.addColorStop(0, "#fdf8ee");
    g.addColorStop(0.55, "#f9f1e0");
    g.addColorStop(1, "#f3e8d2");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CW, CH);

    /* subtle corner glow */
    var rg = ctx.createRadialGradient(CW * 0.82, CH * 0.1, 20, CW * 0.82, CH * 0.1, 620);
    rg.addColorStop(0, "rgba(31,111,92,0.07)");
    rg.addColorStop(1, "rgba(31,111,92,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, CW, CH);

    /* frames */
    ctx.strokeStyle = "rgba(169,124,51,0.55)";
    ctx.lineWidth = 3;
    roundedRect(ctx, 44, 44, CW - 88, CH - 88, 26);
    ctx.stroke();
    ctx.strokeStyle = "rgba(169,124,51,0.28)";
    ctx.lineWidth = 1.4;
    roundedRect(ctx, 66, 66, CW - 132, CH - 132, 18);
    ctx.stroke();

    /* corner ornaments */
    ctx.strokeStyle = "rgba(169,124,51,0.5)";
    ctx.lineWidth = 2.4;
    corner(ctx, 108, 108, 1, 1);
    corner(ctx, CW - 108, 108, -1, 1);
    corner(ctx, 108, CH - 108, 1, -1);
    corner(ctx, CW - 108, CH - 108, -1, -1);

    ctx.direction = "rtl";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";

    /* kicker */
    var kicker = opts.kicker || "وَقْف";
    ctx.fillStyle = "#a97c33";
    ctx.font = "600 30px NotoNaskhArabic, serif";
    ctx.fillText(kicker, CW / 2, 158);

    /* divider */
    ctx.strokeStyle = "rgba(169,124,51,0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(CW / 2 - 58, 186);
    ctx.lineTo(CW / 2 + 58, 186);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CW / 2, 186, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#a97c33";
    ctx.fill();

    /* title */
    var title = opts.title || "";
    ctx.fillStyle = "#2a2620";
    ctx.font = "700 44px NotoNaskhArabic, serif";
    var titleLines = wrapLines(ctx, title, 800);
    var ty = 262;
    titleLines.forEach(function (l) {
      ctx.fillText(l, CW / 2, ty);
      ty += 66;
    });

    /* ayah */
    var ayahFont = 46;
    ctx.font = ayahFont + "px AmiriQuran, serif";
    var lines = wrapLines(ctx, opts.ayahText || "", 800);
    var lineH = 92;
    var blockH = lines.length * lineH;

    /* vertical centring of the whole middle block */
    var availTop = ty + 30;
    var availBottom = CH - 300;
    var startY = availTop + Math.max(20, (availBottom - availTop - blockH) / 2) + ayahFont;

    ctx.fillStyle = "#241f19";
    ctx.font = ayahFont + "px AmiriQuran, serif";
    lines.forEach(function (l, i) {
      ctx.fillText(l, CW / 2, startY + i * lineH);
    });

    /* ornate brackets around the verse block */
    var bx = 128, byTop = startY - ayahFont - 24, byBottom = startY + (lines.length - 1) * lineH + 46;
    ctx.strokeStyle = "rgba(169,124,51,0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx, byTop);
    ctx.lineTo(bx, byBottom);
    ctx.moveTo(CW - bx, byTop);
    ctx.lineTo(CW - bx, byBottom);
    ctx.stroke();

    /* reference */
    ctx.fillStyle = "#7b6a4d";
    ctx.font = "500 30px NotoNaskhArabic, serif";
    ctx.fillText(opts.ref || "", CW / 2, byBottom + 74);

    /* footer */
    ctx.fillStyle = "#a97c33";
    ctx.font = "500 27px NotoNaskhArabic, serif";
    ctx.fillText(opts.footer || "اللهم اجعله صدقة جارية في ميزان حسناته", CW / 2, CH - 150);

    ctx.fillStyle = "rgba(42,38,32,0.4)";
    ctx.font = "500 22px NotoNaskhArabic, serif";
    ctx.fillText("وقف • مصحف وإهداء ثواب", CW / 2, CH - 100);

    return canvas;
  };

  function fontsReady() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([
      document.fonts.load("46px AmiriQuran"),
      document.fonts.load("700 44px NotoNaskhArabic"),
      document.fonts.load("500 30px NotoNaskhArabic")
    ]).catch(function () {});
  }

  W.cardForAyah = function (s, a) {
    var surah = W.surah(s);
    var intention = W.state.intentions[W.state.activeIntention || 0];
    var kicker = intention ? "وقفٌ وإهداء ثواب" : "وقف";
    return fontsReady().then(function () {
      return W.buildCard({
        kicker: kicker,
        title: intention ? intention.label : "قراءةٌ أُهدي ثوابها",
        ayahText: surah.ayahs[a - 1],
        ref: "سورة " + surah.name + " • الآية " + arNum(a),
        footer: "اللهم اجعله صدقة جارية في ميزان حسناته"
      });
    });
  };

  W.cardForWaqf = function (opts) {
    var surah = W.surah(opts.surah);
    return fontsReady().then(function () {
      return W.buildCard({
        kicker: "وقف",
        title: opts.phrase + " " + opts.name,
        ayahText: surah.ayahs[opts.ayah - 1],
        ref: "سورة " + surah.name + " • الآية " + arNum(opts.ayah),
        footer: "اللهم اجعله صدقة جارية في ميزان حسناته"
      });
    });
  };

  W.copyText = function (text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { W.toast("اتنسخ النص"); })
        .catch(function () { W.toast("مش قادر أنسخ، جرّبي تحديد النص يدويًا"); });
    }
    W.toast("النسخ مش مدعوم في المتصفح ده");
    return Promise.resolve();
  };

  W.shareCanvas = function (canvas, text) {
    return new Promise(function (resolve) {
      canvas.toBlob(function (blob) {
        if (!blob) return resolve(false);
        var file;
        try { file = new File([blob], "waqf.png", { type: "image/png" }); } catch (e) { file = null; }
        if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
          navigator.share({ files: [file], text: text }).then(function () { resolve(true); })
            .catch(function () { resolve(false); });
        } else {
          var url = URL.createObjectURL(blob);
          var a = document.createElement("a");
          a.href = url;
          a.download = "waqf.png";
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
          W.toast("اتنزلت الصورة");
          resolve(true);
        }
      }, "image/png");
    });
  };

  /* share sheet for a single ayah */
  W.openShareCard = function (s, a) {
    var surah = W.surah(s);
    var panel = [];
    panel.push(el("h2", null, "بطاقة الآية"));
    var holder = el("div");
    holder.appendChild(el("p", "small muted center", "جاري تجهيز البطاقة…"));
    panel.push(holder);
    W.openSheet(panel);

    W.cardForAyah(s, a).then(function (canvas) {
      holder.innerHTML = "";
      canvas.className = "card-preview";
      canvas.style.width = "100%";
      canvas.style.height = "auto";
      holder.appendChild(canvas);

      var text = "﴿ " + surah.ayahs[a - 1] + " ﴾\n" +
        "سورة " + surah.name + " • الآية " + arNum(a) + "\n" +
        (W.state.intentions[W.state.activeIntention || 0]
          ? "وقفٌ وإهداء ثواب — " + W.state.intentions[W.state.activeIntention || 0].label
          : "وقفٌ وإهداء ثواب");

      var row = el("div", "btn-row");
      row.style.marginTop = "14px";
      var share = el("button", "btn primary", "مشاركة");
      share.type = "button";
      share.addEventListener("click", function () { W.shareCanvas(canvas, text); });
      var copy = el("button", "btn ghost", "نسخ النص");
      copy.type = "button";
      copy.addEventListener("click", function () { W.copyText(text); });
      row.appendChild(share);
      row.appendChild(copy);
      panel[0].parentNode.appendChild(row);
    });
  };
})();
