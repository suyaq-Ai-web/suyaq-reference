// حاسبة التوكنز: تلوين التوكنز ومُحسّن النص. يشتغل مع المُرمِّز اللي تحمّله الصفحة (window.SuyaqTok).
// كل شي في المتصفح، وما يطلع النص من جهازك. تختبره scripts/test-tokens-x.mjs
(function (root) {
  'use strict';

  var TASHKEEL = /[ؐ-ًؚ-ٰٟۖ-ۜ۟-۪ۨ-ۭ]/g;
  var EAST = '٠١٢٣٤٥٦٧٨٩', PERSIAN = '۰۱۲۳۴۵۶۷۸۹';

  // خطوات التحسين: كل وحدة تقدر تشغّلها لحالها.
  var STEPS = {
    tashkeel: function (s) { return s.replace(TASHKEEL, ''); },
    tatweel: function (s) { return s.replace(/ـ/g, ''); },
    spaces: function (s) {
      return s.replace(/[​-‏‪-‮⁦-⁩﻿]/g, '')
        .replace(/[ \t ]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    },
    digits: function (s) {
      return s.replace(/[٠-٩۰-۹]/g, function (d) { var i = EAST.indexOf(d); return String(i > -1 ? i : PERSIAN.indexOf(d)); })
        .replace(/٫/g, '.').replace(/٬/g, ',');
    },
    repeats: function (s) { return s.replace(/([!؟?.،])\1{2,}/g, '$1').replace(/([ء-ي])\1{3,}/g, '$1$1'); }
  };

  function optimize(text, opts) {
    var s = String(text == null ? '' : text);
    ['tashkeel', 'tatweel', 'repeats', 'digits', 'spaces'].forEach(function (k) { if (!opts || opts[k]) s = STEPS[k](s); });
    return s;
  }

  // يقسم النص لقطع، كل قطعة توكن. التوكن اللي ينتهي في نص حرف يندمج مع اللي بعده.
  function pieces(tok, text, max) {
    var ids = tok.encode(text), out = [], prev = '', start = 0;
    var n = Math.min(ids.length, max || ids.length);
    for (var k = 0; k < n; k++) {
      var s = tok.decode(ids.slice(0, k + 1)).replace(/�+$/, '');
      if (s.length > prev.length) { out.push({ t: s.slice(prev.length), from: start, to: k }); prev = s; start = k + 1; }
    }
    return { ids: ids, parts: out, cut: ids.length > n };
  }

  root.SuyaqTokX = { optimize: optimize, steps: STEPS, pieces: pieces };

  if (typeof document === 'undefined') return;
  var $ = function (i) { return document.getElementById(i); };
  var box = $('tx');
  if (!box) return;
  var COLORS = 6, MAX = 1500;

  function est() { return window.SuyaqTokEst ? window.SuyaqTokEst : function () { return 0; }; }
  function count(s) { return window.SuyaqTok ? window.SuyaqTok.o.encode(s).length : est()(s); }
  var fmt = function (n) { return n.toLocaleString('ar-SA-u-nu-latn'); };

  function paint() {
    var view = $('tview'), tok = window.SuyaqTok, s = $('t').value;
    if (!tok) return;
    $('tload').hidden = true;
    view.textContent = '';
    if (!s) return;
    var r = pieces(tok.o, s, MAX);
    r.parts.forEach(function (p, i) {
      var span = document.createElement('span');
      span.className = 'k' + (i % COLORS);
      span.textContent = p.t;
      span.title = p.from === p.to ? 'توكن ' + (p.to + 1) : 'توكنز ' + (p.from + 1) + ' إلى ' + (p.to + 1) + ' (حرف واحد مقسوم)';
      view.appendChild(span);
    });
    var words = (s.match(/[^\s]+/g) || []).length;
    $('tsum').textContent = 'التوكنز: ' + fmt(r.ids.length) + ' · الكلمات: ' + fmt(words) + (words ? ' · لكل كلمة: ' + (r.ids.length / words).toFixed(1) + ' توكن' : '') + (r.cut ? ' · نعرض أول ' + fmt(MAX) + ' توكن فقط' : '');
  }

  function opts() { var o = {}; box.querySelectorAll('input[data-step]').forEach(function (c) { o[c.getAttribute('data-step')] = c.checked; }); return o; }
  function improve() {
    var s = $('t').value, o = optimize(s, opts());
    $('topt').value = o;
    var a = count(s), b = count(o);
    var how = window.SuyaqTok ? 'عدّ دقيق' : 'تقدير، اضغط «عدّ دقيق» فوق للرقم الحقيقي';
    $('tsave').textContent = !s ? '' : a === b ? 'ما فيه توفير: نصك نظيف (' + how + ').'
      : 'قبل: ' + fmt(a) + ' توكن · بعد: ' + fmt(b) + ' توكن · وفّرت ' + fmt(a - b) + ' (' + Math.round((a - b) / a * 100) + '٪) · ' + how;
  }

  function all() { paint(); improve(); }
  $('t').addEventListener('input', all);
  box.addEventListener('change', improve);
  window.addEventListener('suyaq-tok', all);
  $('tcopy').addEventListener('click', function () {
    var v = $('topt').value, b = $('tcopy');
    if (!v || !navigator.clipboard) return;
    navigator.clipboard.writeText(v).then(function () { b.textContent = 'تم النسخ ✓'; setTimeout(function () { b.textContent = 'نسخ النص المحسّن'; }, 1500); });
  });
  $('tuse').addEventListener('click', function () { if ($('topt').value) { $('t').value = $('topt').value; $('t').dispatchEvent(new Event('input')); } });
  all();
})(typeof window !== 'undefined' ? window : globalThis);
